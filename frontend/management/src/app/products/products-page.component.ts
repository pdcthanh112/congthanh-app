import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogApiService } from '../catalog/catalog-api.service';
import { CategoryOption } from '../catalog/catalog.models';
import { NoticeService } from '../catalog/notice.service';
import { feedback, loaded } from '../core/feedback';
import { ProductsApiService } from './products-api.service';
import { ProductListItem, ProductListPage } from './products.models';

/** Số sản phẩm mỗi trang. */
const PAGE_SIZE = 20;

/** Danh sách sản phẩm: lọc theo danh mục, bật/tắt bán, xoá, mở trang sửa. */
@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="card row">
      <a routerLink="/products/new"><button type="button">Thêm sản phẩm</button></a>
      <span class="grow"></span>
      <label>Danh mục
        <select name="category" [(ngModel)]="categoryId" (ngModelChange)="page = 1; load()">
          <option [ngValue]="null">Tất cả</option>
          @for (c of categories(); track c.id) {
            <option [ngValue]="c.id">{{ c.name }}</option>
          }
        </select>
      </label>
    </div>
    <table>
      <thead>
        <tr><th>Sản phẩm</th><th>SKU</th><th>Danh mục</th><th class="right">Giá</th><th class="right">Tồn</th><th>Trạng thái</th><th></th></tr>
      </thead>
      <tbody>
        @for (p of result()?.items ?? []; track p.id) {
          <tr>
            <td>
              <a [routerLink]="['/products', p.id]">{{ p.name }}</a>
              @if (p.brandName) {
                <div class="hint">{{ p.brandName }}</div>
              }
            </td>
            <td class="mono">{{ p.sku }}</td>
            <td>{{ categoryNames(p) }}</td>
            <td class="right">{{ p.price.formatted }}</td>
            <td class="right" [class.error]="p.stock?.needsReorder">{{ p.stock?.available ?? '—' }}</td>
            <td>{{ p.active ? 'Đang bán' : (p.status ?? 'Ngừng bán') }}</td>
            <td class="row">
              <button type="button" class="secondary" (click)="toggle(p)">{{ p.active ? 'Ngừng bán' : 'Mở bán' }}</button>
              <button type="button" class="danger" (click)="remove(p)">Xoá</button>
            </td>
          </tr>
        } @empty {
          <tr><td colspan="7">Không có sản phẩm</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Trước</button>
      <span>Trang {{ page }} / {{ result()?.totalPages || 1 }} ({{ result()?.totalItems ?? 0 }} sản phẩm)</span>
      <button type="button" class="secondary" [disabled]="page >= (result()?.totalPages ?? 1)" (click)="page = page + 1; load()">Sau</button>
    </div>
  `,
})
export class ProductsPageComponent implements OnInit {
  private readonly api = inject(ProductsApiService);
  private readonly catalog = inject(CatalogApiService);
  private readonly notices = inject(NoticeService);
  readonly result = signal<ProductListPage | null>(null);
  readonly categories = signal<CategoryOption[]>([]);
  categoryId: string | null = null;
  page = 1;

  ngOnInit(): void {
    this.catalog.categories().subscribe(loaded(this.notices, (c) => this.categories.set(c)));
    this.load();
  }

  load(): void {
    this.api.list(this.categoryId, this.page, PAGE_SIZE).subscribe(loaded(this.notices, (r) => this.result.set(r)));
  }

  categoryNames(p: ProductListItem): string {
    return p.categories.map((c) => c.name).join(', ');
  }

  toggle(p: ProductListItem): void {
    const status = p.active ? 'INACTIVE' : 'ACTIVE';
    this.api.changeStatus(p.id, status).subscribe(feedback(this.notices, 'Đã cập nhật trạng thái', () => this.load()));
  }

  remove(p: ProductListItem): void {
    if (!window.confirm(`Xoá sản phẩm "${p.name}"?`)) return;
    this.api.remove(p.id).subscribe(feedback(this.notices, 'Đã xoá sản phẩm', () => this.load()));
  }
}
