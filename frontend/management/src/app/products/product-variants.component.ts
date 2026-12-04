import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { NoticeService } from '../catalog/notice.service';
import { feedback, loaded } from '../core/feedback';
import { formatMoney } from '../core/format';
import { ProductsApiService } from './products-api.service';
import { ProductVariant, VariantDraft, VariantOption, emptyVariantDraft, validateVariantDraft } from './products.models';

/**
 * Biến thể của một sản phẩm cha: danh sách biến thể đang bán, tạo biến thể theo tổ hợp tuỳ chọn (màu, cỡ...), thêm
 * tuỳ chọn mới. Mỗi biến thể là một sản phẩm riêng, sửa chi tiết ở trang sản phẩm của nó.
 */
@Component({
  selector: 'app-product-variants',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="card">
      <h3>Biến thể</h3>
      <p class="hint">Chỉ hiện biến thể đang bán.</p>
      <table>
        <thead>
          <tr>
            <th>SKU</th><th>Tên</th>
            @for (o of options(); track o.id) {
              <th>{{ o.name }}</th>
            }
            <th class="right">Giá</th>
          </tr>
        </thead>
        <tbody>
          @for (v of variants(); track v.id) {
            <tr>
              <td class="mono"><a [routerLink]="['/products', v.id]">{{ v.sku }}</a></td>
              <td>{{ v.name }}</td>
              @for (o of options(); track o.id) {
                <td>{{ v.options[o.id] }}</td>
              }
              <td class="right">{{ money(v) }}</td>
            </tr>
          } @empty {
            <tr><td [attr.colspan]="options().length + 3">Chưa có biến thể</td></tr>
          }
        </tbody>
      </table>
    </div>

    <form class="card grid" (ngSubmit)="create()">
      <h3 class="wide">Thêm biến thể</h3>
      <label>SKU <input name="vsku" [(ngModel)]="draft.sku" maxlength="64" /></label>
      <label>Tên <input name="vname" [(ngModel)]="draft.name" maxlength="255" placeholder="tự sinh nếu bỏ trống" /></label>
      <label>GTIN/EAN <input name="vgtin" [(ngModel)]="draft.gtin" maxlength="14" /></label>
      <label>Giá <input name="vprice" [(ngModel)]="draft.price" inputmode="decimal" /></label>
      <label>Currency <input name="vcurrency" [(ngModel)]="draft.currency" maxlength="3" placeholder="VND, USD..." /></label>
      @for (o of options(); track o.id) {
        <label>{{ o.name }} <input [name]="'opt-' + o.id" [(ngModel)]="draft.values[o.id]" maxlength="100" /></label>
      }
      @for (e of errors(); track e) {
        <p class="error wide">{{ e }}</p>
      }
      <div class="row wide"><button type="submit">Thêm biến thể</button></div>
    </form>

    <form class="card row" (ngSubmit)="addOption()">
      <label class="grow">Tuỳ chọn mới <input name="option" [(ngModel)]="optionName" maxlength="100" placeholder="ví dụ Màu, Kích cỡ" /></label>
      <button type="submit" class="secondary" [disabled]="!optionName.trim()">Thêm tuỳ chọn</button>
    </form>
  `,
})
export class ProductVariantsComponent implements OnInit {
  readonly productId = input.required<string>();
  private readonly api = inject(ProductsApiService);
  private readonly notices = inject(NoticeService);
  readonly options = signal<VariantOption[]>([]);
  readonly variants = signal<ProductVariant[]>([]);
  readonly errors = signal<string[]>([]);
  draft: VariantDraft = emptyVariantDraft();
  optionName = '';

  ngOnInit(): void {
    forkJoin({ options: this.api.variantOptions(), variants: this.api.variants(this.productId()) }).subscribe(
      loaded(this.notices, ({ options, variants }) => {
        this.options.set(options);
        this.variants.set(variants);
      })
    );
  }

  create(): void {
    const errors = validateVariantDraft(this.draft);
    this.errors.set(errors);
    if (errors.length > 0) return;
    this.api.createVariant(this.productId(), this.draft).subscribe(
      feedback(this.notices, 'Đã thêm biến thể', (v) => {
        this.variants.set([...this.variants(), v]);
        this.draft = emptyVariantDraft();
      })
    );
  }

  addOption(): void {
    this.api.createVariantOption(this.optionName).subscribe(
      feedback(this.notices, 'Đã thêm tuỳ chọn', (o) => {
        this.options.set([...this.options(), o]);
        this.optionName = '';
      })
    );
  }

  money(v: ProductVariant): string {
    return formatMoney(v.price, v.currency);
  }
}
