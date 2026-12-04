import { Component, OnChanges, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CatalogApiService } from '../catalog/catalog-api.service';
import { CategoryOption } from '../catalog/catalog.models';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';
import { ProductImagesComponent } from './product-images.component';
import { ProductVariantsComponent } from './product-variants.component';
import { ProductsApiService } from './products-api.service';
import {
  PRODUCT_STATUSES,
  ProductDraft,
  ProductImage,
  emptyProductDraft,
  toProductDraft,
  validateProductDraft,
} from './products.models';

/** Số tag tối đa tải để chọn (tag đang bật). */
const TAG_LIMIT = 200;
const OPTIONS = `query ProductFormOptions($tagSize: Int!) {
  brands { id name }
  tags(size: $tagSize, status: ACTIVE) { items { id name } } }`;

/**
 * Tạo/sửa thông tin cơ bản của sản phẩm (route `products/new` hoặc `products/:id`). Thông số sửa ở trang riêng; tag,
 * ảnh, biến thể chỉ quản lý được sau khi sản phẩm đã có id. Sản phẩm là biến thể thì không tạo biến thể con.
 */
@Component({
  selector: 'app-product-form-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ProductImagesComponent, ProductVariantsComponent],
  template: `
    <p><a routerLink="/products">← Danh sách sản phẩm</a></p>
    <form class="card grid" (ngSubmit)="save()">
      <h3 class="wide">{{ draft.id ? 'Sửa sản phẩm' : 'Sản phẩm mới' }}</h3>
      <label class="wide">Tên <input name="name" [(ngModel)]="draft.name" required maxlength="255" /></label>
      <label>Slug <input name="slug" [(ngModel)]="draft.slug" maxlength="255" placeholder="tự sinh nếu bỏ trống" /></label>
      <label>SKU <input name="sku" [(ngModel)]="draft.sku" maxlength="64" /></label>
      <label>GTIN/EAN <input name="gtin" [(ngModel)]="draft.gtin" maxlength="14" /></label>
      <label>Nhà cung cấp <input name="supplier" [(ngModel)]="draft.supplier" maxlength="255" /></label>
      <label>Giá <input name="price" [(ngModel)]="draft.price" inputmode="decimal" placeholder="ví dụ 199000" /></label>
      <label>Currency <input name="currency" [(ngModel)]="draft.currency" maxlength="3" placeholder="VND, USD..." /></label>
      <label>Thương hiệu
        <select name="brand" [(ngModel)]="draft.brandId">
          <option [ngValue]="null">(không)</option>
          @for (b of brands(); track b.id) {
            <option [ngValue]="'' + b.id">{{ b.name }}</option>
          }
        </select>
      </label>
      @if (!draft.id) {
        <label>Trạng thái ban đầu
          <select name="status" [(ngModel)]="draft.status">
            @for (s of statuses; track s) {
              <option [value]="s">{{ s === 'ACTIVE' ? 'Đang bán' : 'Ngừng bán' }}</option>
            }
          </select>
        </label>
      }
      <label class="inline"><input type="checkbox" name="featured" [(ngModel)]="draft.featured" /> Sản phẩm nổi bật</label>
      <fieldset class="wide">
        <legend>Danh mục</legend>
        <div class="row">
          @for (c of categories(); track c.id) {
            <label class="inline">
              <input type="checkbox" [checked]="draft.categoryIds.includes(c.id)" (change)="toggleCategory(c.id)" /> {{ c.name }}
            </label>
          }
        </div>
      </fieldset>
      <label class="wide">Mô tả (HTML) <textarea name="description" rows="8" [(ngModel)]="draft.description"></textarea></label>
      @for (e of errors(); track e) {
        <p class="error wide">{{ e }}</p>
      }
      <div class="row wide">
        <button type="submit">Lưu</button>
        @if (draft.id) {
          <a [routerLink]="['/catalog/specifications']" [queryParams]="{ productId: draft.id }">Sửa thông số</a>
        }
      </div>
    </form>

    @if (draft.id) {
      <div class="card">
        <h3>Tag</h3>
        <div class="row">
          @for (t of tags(); track t.id) {
            <label class="inline">
              <input type="checkbox" [checked]="selectedTags().has(t.id)" (change)="toggleTag(t.id)" /> {{ t.name }}
            </label>
          } @empty {
            <span class="hint">Chưa có tag đang bật.</span>
          }
        </div>
        <button type="button" (click)="saveTags()">Lưu tag</button>
      </div>
    }

    @if (loadedId(); as productId) {
      <app-product-images [productId]="productId" [(images)]="images" />
      @if (parentId(); as parent) {
        <p class="card">Đây là biến thể của <a [routerLink]="['/products', parent]">sản phẩm #{{ parent }}</a>.</p>
      } @else {
        <app-product-variants [productId]="productId" />
      }
    }
  `,
})
export class ProductFormPageComponent implements OnInit, OnChanges {
  /** Id từ route; không có (route `products/new`) là tạo mới. */
  readonly id = input<string | undefined>();
  private readonly api = inject(ProductsApiService);
  private readonly catalog = inject(CatalogApiService);
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  private readonly router = inject(Router);
  readonly statuses = PRODUCT_STATUSES;
  readonly categories = signal<CategoryOption[]>([]);
  readonly brands = signal<{ id: number; name: string }[]>([]);
  readonly tags = signal<{ id: number; name: string }[]>([]);
  readonly selectedTags = signal(new Set<number>());
  readonly errors = signal<string[]>([]);
  /** Id sản phẩm đã tải xong; dùng làm khoá dựng lại phần ảnh/biến thể khi chuyển sang sản phẩm khác. */
  readonly loadedId = signal<string | null>(null);
  readonly parentId = signal<string | null>(null);
  images: ProductImage[] = [];
  draft: ProductDraft = emptyProductDraft();

  ngOnInit(): void {
    this.catalog.categories().subscribe(loaded(this.notices, (c) => this.categories.set(c)));
    this.gql
      .request<{ brands: { id: number; name: string }[]; tags: { items: { id: number; name: string }[] } }>(OPTIONS, { tagSize: TAG_LIMIT })
      .subscribe(
        loaded(this.notices, (r) => {
          this.brands.set(r.brands);
          this.tags.set(r.tags.items);
        })
      );
  }

  /** Route input đổi (ví dụ bấm sang một biến thể) thì component được dùng lại: tải sản phẩm mới. */
  ngOnChanges(): void {
    const id = this.id();
    if (id) this.load(id);
  }

  toggleCategory(id: string): void {
    const ids = this.draft.categoryIds;
    this.draft.categoryIds = ids.includes(id) ? ids.filter((c) => c !== id) : [...ids, id];
  }

  toggleTag(id: number): void {
    const next = new Set(this.selectedTags());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.selectedTags.set(next);
  }

  save(): void {
    const errors = validateProductDraft(this.draft);
    this.errors.set(errors);
    if (errors.length > 0) return;
    const creating = this.draft.id === null;
    this.api.save(this.draft).subscribe(
      feedback(this.notices, 'Đã lưu sản phẩm', (saved) => {
        if (creating) {
          this.router.navigate(['/products', saved.id]);
          return;
        }
        this.draft = toProductDraft(saved);
      })
    );
  }

  saveTags(): void {
    const id = this.draft.id;
    if (!id) return;
    this.api.setTags(id, [...this.selectedTags()]).subscribe(feedback(this.notices, 'Đã lưu tag'));
  }

  private load(id: string): void {
    this.loadedId.set(null);
    forkJoin({ product: this.api.detail(id), tagIds: this.api.tagIds(id) }).subscribe(
      loaded(this.notices, ({ product, tagIds }) => {
        this.draft = toProductDraft(product);
        this.selectedTags.set(new Set(tagIds));
        this.images = product.image ?? [];
        this.parentId.set(product.parentId ?? null);
        this.loadedId.set(product.id);
      })
    );
  }
}
