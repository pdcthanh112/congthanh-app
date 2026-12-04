import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { feedback, loaded } from '../core/feedback';
import { ProductsApiService } from '../products/products-api.service';
import { ADJUSTMENT_KINDS, ADJUSTMENT_LABELS, AdjustmentKind, ProductListItem, ProductListPage } from '../products/products.models';

/** Số sản phẩm mỗi trang. */
const PAGE_SIZE = 20;

interface Adjustment {
  product: ProductListItem;
  change: number;
  kind: AdjustmentKind;
  reason: string;
}

/** Tồn kho theo sản phẩm: xem có sẵn/đang giữ/ngưỡng đặt lại, nhập thêm hoặc trừ kho kèm lý do. */
@Component({
  selector: 'app-inventory-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="card row">
      <label class="inline"><input type="checkbox" name="lowOnly" [(ngModel)]="lowOnly" /> Chỉ hiện hàng cần nhập thêm</label>
      <span class="hint">Lọc trên trang hiện tại.</span>
    </div>

    @if (adjusting(); as a) {
      <form class="card row" (ngSubmit)="adjust(a)">
        <strong>{{ a.product.name }}</strong>
        <label>Thay đổi <input type="number" name="change" [(ngModel)]="a.change" placeholder="+10 hoặc -2" /></label>
        <label>Loại
          <select name="kind" [(ngModel)]="a.kind">
            @for (k of kinds; track k) {
              <option [value]="k">{{ labels[k] }}</option>
            }
          </select>
        </label>
        <label class="grow">Lý do <input name="reason" [(ngModel)]="a.reason" maxlength="500" /></label>
        <button type="submit" [disabled]="!a.change || !a.reason.trim()">Ghi nhận</button>
        <button type="button" class="secondary" (click)="adjusting.set(null)">Huỷ</button>
      </form>
    }

    <table>
      <thead>
        <tr><th>Sản phẩm</th><th>SKU</th><th class="right">Có sẵn</th><th class="right">Đang giữ</th><th class="right">Tổng</th><th class="right">Ngưỡng</th><th>Trạng thái</th><th></th></tr>
      </thead>
      <tbody>
        @for (p of visible(); track p.id) {
          <tr [class.error]="p.stock?.needsReorder">
            <td>{{ p.name }}</td>
            <td class="mono">{{ p.sku }}</td>
            <td class="right">{{ p.stock?.available ?? '—' }}</td>
            <td class="right">{{ p.stock?.reserved ?? '—' }}</td>
            <td class="right">{{ p.stock?.total ?? '—' }}</td>
            <td class="right">{{ p.stock?.reorderPoint ?? '—' }}</td>
            <td>{{ p.stock?.status ?? 'Chưa có kho' }}</td>
            <td><button type="button" class="secondary" (click)="startAdjust(p)">Điều chỉnh</button></td>
          </tr>
        } @empty {
          <tr><td colspan="8">Không có sản phẩm</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Trước</button>
      <span>Trang {{ page }} / {{ result()?.totalPages || 1 }}</span>
      <button type="button" class="secondary" [disabled]="page >= (result()?.totalPages ?? 1)" (click)="page = page + 1; load()">Sau</button>
    </div>
  `,
})
export class InventoryPageComponent implements OnInit {
  private readonly api = inject(ProductsApiService);
  private readonly notices = inject(NoticeService);
  readonly kinds = ADJUSTMENT_KINDS;
  readonly labels = ADJUSTMENT_LABELS;
  readonly result = signal<ProductListPage | null>(null);
  readonly adjusting = signal<Adjustment | null>(null);
  lowOnly = false;
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  visible(): ProductListItem[] {
    const items = this.result()?.items ?? [];
    return this.lowOnly ? items.filter((p) => p.stock?.needsReorder) : items;
  }

  startAdjust(product: ProductListItem): void {
    this.adjusting.set({ product, change: 0, kind: 'RESTOCK', reason: '' });
  }

  adjust(a: Adjustment): void {
    this.api.adjustInventory(a.product.id, Number(a.change), a.kind, a.reason.trim()).subscribe(
      feedback(this.notices, 'Đã ghi nhận điều chỉnh kho', () => {
        this.adjusting.set(null);
        this.load();
      })
    );
  }

  load(): void {
    this.api.list(null, this.page, PAGE_SIZE).subscribe(loaded(this.notices, (r) => this.result.set(r)));
  }
}
