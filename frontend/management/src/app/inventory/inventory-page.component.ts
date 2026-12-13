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
      <label class="inline"><input type="checkbox" name="lowOnly" [(ngModel)]="lowOnly" /> Only show items to reorder</label>
      <span class="hint">Filters the current page.</span>
    </div>

    @if (adjusting(); as a) {
      <form class="card row" (ngSubmit)="adjust(a)">
        <strong>{{ a.product.name }}</strong>
        <label>Change <input type="number" name="change" [(ngModel)]="a.change" placeholder="+10 or -2" /></label>
        <label>Type
          <select name="kind" [(ngModel)]="a.kind">
            @for (k of kinds; track k) {
              <option [value]="k">{{ labels[k] }}</option>
            }
          </select>
        </label>
        <label class="grow">Reason <input name="reason" [(ngModel)]="a.reason" maxlength="500" /></label>
        <button type="submit" [disabled]="!a.change || !a.reason.trim()">Record</button>
        <button type="button" class="secondary" (click)="adjusting.set(null)">Cancel</button>
      </form>
    }

    <table>
      <thead>
        <tr><th>Product</th><th>SKU</th><th class="right">Available</th><th class="right">Reserved</th><th class="right">Total</th><th class="right">Reorder point</th><th>Status</th><th></th></tr>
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
            <td>{{ p.stock?.status ?? 'No stock record' }}</td>
            <td><button type="button" class="secondary" (click)="startAdjust(p)">Adjust</button></td>
          </tr>
        } @empty {
          <tr><td colspan="8">No products</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Previous</button>
      <span>Page {{ page }} / {{ result()?.totalPages || 1 }}</span>
      <button type="button" class="secondary" [disabled]="page >= (result()?.totalPages ?? 1)" (click)="page = page + 1; load()">Next</button>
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
      feedback(this.notices, 'Stock adjustment recorded', () => {
        this.adjusting.set(null);
        this.load();
      })
    );
  }

  load(): void {
    this.api.list(null, this.page, PAGE_SIZE).subscribe(loaded(this.notices, (r) => this.result.set(r)));
  }
}
