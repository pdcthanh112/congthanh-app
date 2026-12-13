import { Component, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { finalize } from "rxjs";
import { NoticeService } from "../catalog/notice.service";
import { AdminGraphqlService } from "../core/admin-graphql.service";
import { feedback, loaded } from "../core/feedback";
import { CATEGORY_IMAGE_MAX_BYTES, MediaUploadService, validateImageFile } from "../core/media-upload.service";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  parentId: string | null;
  sortOrder: number;
  status: "ACTIVE" | "INACTIVE";
  version: number;
}

interface CategoryNode extends CategoryRow {
  depth: number;
  expanded: boolean;
}

interface CategoryDraft {
  id: string | null;
  version: number;
  name: string;
  slug: string;
  description: string;
  image: string;
  sortOrder: number;
  parentId: string | null;
}

const FIELDS = "id name slug description image parentId sortOrder status version";
const LIST = `query AdminCategories($parentId: ID) { categories(parentId: $parentId, includeInactive: true) { ${FIELDS} } }`;
const CREATE = `mutation CreateCategory($input: CreateCategoryInput!) { createCategory(input: $input) { ${FIELDS} } }`;
const UPDATE = `mutation UpdateCategory($input: UpdateCategoryInput!) { updateCategory(input: $input) { ${FIELDS} } }`;
const MOVE = `mutation MoveCategory($input: MoveCategoryInput!) { moveCategory(input: $input) { ${FIELDS} } }`;
const SET_ACTIVE = `mutation SetCategoryActive($id: ID!, $active: Boolean!, $version: Int!) {
  setCategoryActive(id: $id, active: $active, version: $version) { ${FIELDS} } }`;

@Component({
  selector: "app-categories-page",
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="row card">
      <button type="button" (click)="startCreate(null)">Add root category</button>
      <span class="hint">Disabling a category hides it and its products from the storefront.</span>
    </div>

    @if (draft(); as d) {
      <form class="card grid" (ngSubmit)="save(d)">
        <h3 class="wide">{{ d.id ? "Edit category" : "New category" }}{{ d.parentId ? " (child of " + nameOf(d.parentId) + ")" : "" }}</h3>
        <label>Name <input name="name" [(ngModel)]="d.name" required maxlength="255" /></label>
        <label>Slug <input name="slug" [(ngModel)]="d.slug" maxlength="255" placeholder="auto-generated if empty" /></label>
        <label>Image (URL) <input name="image" [(ngModel)]="d.image" maxlength="1024" /></label>
        <label
          >Upload image/icon (JPEG, PNG, WebP, AVIF, up to 5 MB; square recommended)
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" [disabled]="uploading()" (change)="upload($event, d)" />
        </label>
        @if (uploading()) {
          <p class="hint wide">Uploading image...</p>
        }
        @if (d.image.trim()) {
          <img class="wide icon-large" [src]="d.image" [alt]="d.name" width="96" height="96" />
        }
        <label>Order <input type="number" name="sortOrder" [(ngModel)]="d.sortOrder" /></label>
        <label class="wide">Description <textarea name="description" rows="3" [(ngModel)]="d.description"></textarea></label>
        <div class="row wide">
          <button type="submit" [disabled]="!d.name.trim() || uploading()">Save</button>
          <button type="button" class="secondary" (click)="draft.set(null)">Cancel</button>
        </div>
      </form>
    }

    @if (moving(); as m) {
      <form class="card row" (ngSubmit)="move(m)">
        <span>Move "{{ m.name }}" under</span>
        <select name="target" [(ngModel)]="moveTarget">
          <option [ngValue]="null">(root)</option>
          @for (n of nodes(); track n.id) {
            @if (n.id !== m.id) {
              <option [ngValue]="n.id">{{ indent(n) }}{{ n.name }}</option>
            }
          }
        </select>
        <button type="submit">Move</button>
        <button type="button" class="secondary" (click)="moving.set(null)">Cancel</button>
        <span class="hint">Only expanded branches are listed.</span>
      </form>
    }

    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Slug</th>
          <th class="right">Order</th>
          <th>Status</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        @for (n of nodes(); track n.id) {
          <tr [class.hint]="n.status === 'INACTIVE'">
            <td>
              <span [style.padding-left.px]="n.depth * 20"></span>
              <button type="button" class="secondary" (click)="toggle(n)" [attr.aria-label]="n.expanded ? 'Collapse' : 'Expand'">
                {{ n.expanded ? "−" : "+" }}
              </button>
              @if (n.image) {
                <img class="icon" [src]="n.image" alt="" width="24" height="24" />
              }
              {{ n.name }}
            </td>
            <td class="mono">{{ n.slug }}</td>
            <td class="right">{{ n.sortOrder }}</td>
            <td>{{ n.status === "ACTIVE" ? "Enabled" : "Disabled" }}</td>
            <td class="row">
              <button type="button" class="secondary" (click)="startCreate(n.id)">Add child</button>
              <button type="button" class="secondary" (click)="startEdit(n)">Edit</button>
              <button type="button" class="secondary" (click)="startMove(n)">Move</button>
              <button type="button" [class.danger]="n.status === 'ACTIVE'" (click)="setActive(n)">
                {{ n.status === "ACTIVE" ? "Disable" : "Enable" }}
              </button>
            </td>
          </tr>
        } @empty {
          <tr>
            <td colspan="5">No categories yet</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .icon {
      vertical-align: middle;
      object-fit: contain;
    }
    .icon-large {
      width: 96px;
      height: 96px;
      object-fit: contain;
      border-radius: 8px;
    }
  `,
})
export class CategoriesPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  private readonly media = inject(MediaUploadService);
  /** Danh sách phẳng theo thứ tự hiển thị của cây (nhánh đã mở chèn ngay sau cha). */
  readonly nodes = signal<CategoryNode[]>([]);
  readonly draft = signal<CategoryDraft | null>(null);
  readonly moving = signal<CategoryNode | null>(null);
  moveTarget: string | null = null;
  readonly uploading = signal(false);

  ngOnInit(): void {
    this.reload();
  }

  toggle(node: CategoryNode): void {
    if (node.expanded) {
      this.nodes.set(this.withoutDescendants(node));
      return;
    }
    this.children(node.id, (rows) => {
      const list = this.nodes();
      const at = list.findIndex((n) => n.id === node.id);
      const inserted = rows.map((r) => ({ ...r, depth: node.depth + 1, expanded: false }));
      this.nodes.set([...list.slice(0, at), { ...node, expanded: true }, ...inserted, ...list.slice(at + 1)]);
    });
  }

  /** Tải ảnh lên media-service (mục đích CATEGORY_IMAGE, chỉ admin) rồi điền URL công khai vào ô Ảnh. */
  upload(event: Event, d: CategoryDraft): void {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = "";
    if (!file) return;
    const invalid = validateImageFile(file, CATEGORY_IMAGE_MAX_BYTES);
    if (invalid) {
      this.notices.error(invalid);
      return;
    }
    this.uploading.set(true);
    this.media
      .upload("CATEGORY_IMAGE", file)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe(feedback(this.notices, "Image uploaded", (m) => (d.image = m.url)));
  }

  startCreate(parentId: string | null): void {
    this.moving.set(null);
    this.draft.set({ id: null, version: 0, name: "", slug: "", description: "", image: "", sortOrder: 0, parentId });
  }

  startEdit(n: CategoryNode): void {
    this.moving.set(null);
    this.draft.set({
      id: n.id,
      version: n.version,
      name: n.name,
      slug: n.slug,
      description: n.description ?? "",
      image: n.image ?? "",
      sortOrder: n.sortOrder,
      parentId: null,
    });
  }

  startMove(n: CategoryNode): void {
    this.draft.set(null);
    this.moveTarget = n.parentId;
    this.moving.set(n);
  }

  save(d: CategoryDraft): void {
    const common = {
      name: d.name.trim(),
      slug: d.slug.trim() || null,
      description: d.description.trim() || null,
      image: d.image.trim() || null,
      sortOrder: Number(d.sortOrder) || 0,
    };
    const request =
      d.id === null ? this.gql.request(CREATE, { input: { ...common, parentId: d.parentId } }) : this.gql.request(UPDATE, { input: { ...common, id: d.id, version: d.version } });
    request.subscribe(feedback(this.notices, "Category saved", () => this.afterWrite()));
  }

  move(n: CategoryNode): void {
    this.gql.request(MOVE, { input: { id: n.id, parentId: this.moveTarget, version: n.version } }).subscribe(feedback(this.notices, "Category moved", () => this.afterWrite()));
  }

  setActive(n: CategoryNode): void {
    const active = n.status !== "ACTIVE";
    if (!active && !window.confirm(`Disable category "${n.name}"?`)) return;
    this.gql
      .request(SET_ACTIVE, { id: n.id, active, version: n.version })
      .subscribe(feedback(this.notices, active ? "Category enabled" : "Category disabled", () => this.afterWrite()));
  }

  nameOf(id: string): string {
    return this.nodes().find((n) => n.id === id)?.name ?? id;
  }

  indent(n: CategoryNode): string {
    return "— ".repeat(n.depth);
  }

  private afterWrite(): void {
    this.draft.set(null);
    this.moving.set(null);
    this.reload();
  }

  /** Tải lại gốc; nhánh đang mở thì đóng lại để không hiện số liệu cũ (version đổi sau mỗi lần ghi). */
  private reload(): void {
    this.children(null, (rows) => this.nodes.set(rows.map((r) => ({ ...r, depth: 0, expanded: false }))));
  }

  private children(parentId: string | null, done: (rows: CategoryRow[]) => void): void {
    this.gql.request<{ categories: CategoryRow[] }>(LIST, { parentId }).subscribe(loaded(this.notices, (r) => done([...r.categories].sort((a, b) => a.sortOrder - b.sortOrder))));
  }

  private withoutDescendants(node: CategoryNode): CategoryNode[] {
    const list = this.nodes();
    const at = list.findIndex((n) => n.id === node.id);
    let end = at + 1;
    while (end < list.length && list[end].depth > node.depth) end++;
    return [...list.slice(0, at), { ...node, expanded: false }, ...list.slice(end)];
  }
}
