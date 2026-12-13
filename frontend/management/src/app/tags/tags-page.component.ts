import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';

type TagStatus = 'ACTIVE' | 'INACTIVE';

interface Tag {
  id: number;
  name: string;
  status: TagStatus;
}

/** Số tag mỗi trang. */
const PAGE_SIZE = 50;
const LIST = `query AdminTags($page: Int!, $size: Int!, $status: TagStatus) {
  tags(page: $page, size: $size, status: $status) { total items { id name status } } }`;
const CREATE = `mutation CreateTag($name: String!) { createTag(name: $name) { id } }`;
const UPDATE = `mutation UpdateTag($id: Int!, $name: String, $status: TagStatus) { updateTag(id: $id, name: $name, status: $status) { id } }`;

/** Tag sản phẩm: tạo, đổi tên, bật/tắt; lọc theo trạng thái. */
@Component({
  selector: 'app-tags-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="card row" (ngSubmit)="create()">
      <label>New tag <input name="newName" [(ngModel)]="newName" maxlength="100" /></label>
      <button type="submit" [disabled]="!newName.trim()">Add tag</button>
      <span class="grow"></span>
      <label>Status
        <select name="status" [(ngModel)]="status" (ngModelChange)="page = 1; load()">
          <option [ngValue]="null">All</option>
          <option value="ACTIVE">Enabled</option>
          <option value="INACTIVE">Disabled</option>
        </select>
      </label>
    </form>
    <table>
      <thead><tr><th>Name</th><th>Status</th><th></th></tr></thead>
      <tbody>
        @for (t of tags(); track t.id) {
          <tr>
            <td><input [name]="'name-' + t.id" [(ngModel)]="t.name" maxlength="100" /></td>
            <td>{{ t.status === 'ACTIVE' ? 'Enabled' : 'Disabled' }}</td>
            <td class="row">
              <button type="button" [disabled]="!t.name.trim()" (click)="rename(t)">Save name</button>
              <button type="button" class="secondary" (click)="toggle(t)">{{ t.status === 'ACTIVE' ? 'Disable' : 'Enable' }}</button>
            </td>
          </tr>
        } @empty {
          <tr><td colspan="3">No tags</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Previous</button>
      <span>Page {{ page }} / {{ pages() }} ({{ total() }} tag)</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; load()">Next</button>
    </div>
  `,
})
export class TagsPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  readonly tags = signal<Tag[]>([]);
  readonly total = signal(0);
  newName = '';
  status: TagStatus | null = null;
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  pages(): number {
    return Math.max(1, Math.ceil(this.total() / PAGE_SIZE));
  }

  create(): void {
    this.gql
      .request(CREATE, { name: this.newName.trim() })
      .subscribe(
        feedback(this.notices, 'Tag added', () => {
          this.newName = '';
          this.load();
        })
      );
  }

  rename(t: Tag): void {
    this.gql.request(UPDATE, { id: t.id, name: t.name.trim() }).subscribe(feedback(this.notices, 'Tag renamed', () => this.load()));
  }

  toggle(t: Tag): void {
    const status: TagStatus = t.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.gql.request(UPDATE, { id: t.id, status }).subscribe(feedback(this.notices, 'Tag updated', () => this.load()));
  }

  load(): void {
    this.gql
      .request<{ tags: { total: number; items: Tag[] } }>(LIST, { page: this.page, size: PAGE_SIZE, status: this.status })
      .subscribe(
        loaded(this.notices, (r) => {
          this.tags.set(r.tags.items.map((t) => ({ ...t })));
          this.total.set(r.tags.total);
        })
      );
  }
}
