import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime, formatMoney } from '../core/format';
import { PromotionsApiService } from './promotions-api.service';
import {
  DISCOUNT_KINDS,
  PROMOTION_TYPES,
  Promotion,
  PromotionDraft,
  PromotionPage,
  emptyPromotionDraft,
  toPromotionDraft,
  toPromotionRequest,
  validatePromotionDraft,
} from './promotions.models';

const PAGE_SIZE = 20;

/** Mã khuyến mãi: danh sách lọc theo trạng thái/đầu mã, tra theo mã, tạo mới, sửa, ngừng. */
@Component({
  selector: 'app-promotions-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="card row" (ngSubmit)="page = 1; list()">
      <label>Trạng thái
        <select name="active" [(ngModel)]="active">
          <option [ngValue]="null">Tất cả</option>
          <option [ngValue]="true">Đang chạy</option>
          <option [ngValue]="false">Đã ngừng</option>
        </select>
      </label>
      <label>Đầu mã <input name="prefix" [(ngModel)]="prefix" maxlength="32" /></label>
      <button type="submit">Lọc</button>
      <span class="grow"></span>
      <button type="button" class="secondary" (click)="startCreate()">Tạo mã mới</button>
    </form>
    <table>
      <thead>
        <tr><th>Mã</th><th>Loại</th><th>Giảm</th><th class="right">Đã dùng</th><th>Hiệu lực</th><th>Trạng thái</th></tr>
      </thead>
      <tbody>
        @for (p of promotions()?.items ?? []; track p.id) {
          <tr [class.selected]="found()?.id === p.id">
            <td><a href="" (click)="$event.preventDefault(); select(p)">{{ p.code }}</a></td>
            <td>{{ p.type }}</td>
            <td>{{ discountText(p) }}</td>
            <td class="right">{{ p.usedCount }}/{{ p.usageLimit || '∞' }}</td>
            <td>{{ dt(p.startsAt) || '…' }} → {{ dt(p.endsAt) || '…' }}</td>
            <td [class.error]="!p.active">{{ p.active ? 'Đang chạy' : 'Đã ngừng' }}</td>
          </tr>
        } @empty {
          <tr><td colspan="6">Không có mã</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; list()">Trước</button>
      <span>Trang {{ page }} / {{ pages() }} ({{ promotions()?.total ?? 0 }} mã)</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; list()">Sau</button>
      <span class="grow"></span>
      <form class="row" (ngSubmit)="lookup()">
        <label>Mã <input name="code" [(ngModel)]="code" /></label>
        <button type="submit" [disabled]="!code.trim()">Tra cứu</button>
      </form>
    </div>

    @if (found(); as p) {
      <div class="card">
        <div class="row">
          <h3 class="grow">{{ p.code }} <span class="mono">#{{ p.id }}</span></h3>
          <strong [class.error]="!p.active">{{ p.active ? 'Đang chạy' : 'Đã ngừng' }}</strong>
        </div>
        <p>{{ p.type }} · {{ discountText(p) }} · đã dùng {{ p.usedCount }}/{{ p.usageLimit || '∞' }}, mỗi khách {{ p.perCustomerLimit || '∞' }} lần</p>
        <p class="hint">{{ dt(p.startsAt) || 'Không giới hạn' }} → {{ dt(p.endsAt) || 'không hết hạn' }}</p>
        @if (p.description) {
          <p>{{ p.description }}</p>
        }
        <div class="row">
          <button type="button" class="secondary" (click)="draft = toDraft(p)">Sửa</button>
          @if (p.active) {
            <button type="button" class="danger" (click)="deactivate(p)">Ngừng mã</button>
          }
        </div>
      </div>
    }

    @if (draft; as d) {
      <form class="card grid" (ngSubmit)="save(d)">
        <h3 class="wide">{{ d.id ? 'Sửa mã ' + d.code : 'Mã mới' }}</h3>
        <label>Mã <input name="dcode" [(ngModel)]="d.code" maxlength="32" /></label>
        <label>Loại
          <select name="type" [(ngModel)]="d.type">
            @for (t of types; track t) {
              <option [value]="t">{{ t }}</option>
            }
          </select>
        </label>
        <label>Kiểu giảm
          <select name="kind" [(ngModel)]="d.discountKind">
            @for (k of kinds; track k) {
              <option [value]="k">{{ k === 'PERCENTAGE' ? 'Phần trăm' : 'Số tiền' }}</option>
            }
          </select>
        </label>
        <label>Mức giảm <input name="value" [(ngModel)]="d.discountValue" inputmode="decimal" /></label>
        <label>Currency <input name="currency" [(ngModel)]="d.currency" maxlength="3" placeholder="VND" /></label>
        <label>Đơn tối thiểu <input name="min" [(ngModel)]="d.minSubtotal" inputmode="decimal" /></label>
        <label>Giảm tối đa <input name="max" [(ngModel)]="d.maxDiscount" inputmode="decimal" /></label>
        <label>Tổng lượt dùng (0 = không giới hạn) <input type="number" min="0" name="usage" [(ngModel)]="d.usageLimit" /></label>
        <label>Lượt mỗi khách (0 = không giới hạn) <input type="number" min="0" name="perCustomer" [(ngModel)]="d.perCustomerLimit" /></label>
        <label>Bắt đầu <input type="datetime-local" name="startsAt" [(ngModel)]="d.startsAt" /></label>
        <label>Kết thúc <input type="datetime-local" name="endsAt" [(ngModel)]="d.endsAt" /></label>
        <label class="wide">Mô tả <textarea name="description" rows="2" [(ngModel)]="d.description" maxlength="2000"></textarea></label>
        @for (e of errors(); track e) {
          <p class="error wide">{{ e }}</p>
        }
        <div class="row wide">
          <button type="submit">Lưu</button>
          <button type="button" class="secondary" (click)="draft = null">Huỷ</button>
        </div>
      </form>
    }
  `,
})
export class PromotionsPageComponent implements OnInit {
  private readonly api = inject(PromotionsApiService);
  private readonly notices = inject(NoticeService);
  readonly types = PROMOTION_TYPES;
  readonly kinds = DISCOUNT_KINDS;
  readonly promotions = signal<PromotionPage | null>(null);
  readonly found = signal<Promotion | null>(null);
  readonly errors = signal<string[]>([]);
  readonly toDraft = toPromotionDraft;
  active: boolean | null = null;
  prefix = '';
  page = 1;
  code = '';
  draft: PromotionDraft | null = null;

  ngOnInit(): void {
    this.list();
  }

  list(): void {
    this.api.list(this.active, this.prefix, this.page, PAGE_SIZE).subscribe(loaded(this.notices, (r) => this.promotions.set(r)));
  }

  pages(): number {
    const result = this.promotions();
    return result ? Math.max(1, Math.ceil(result.total / result.size)) : 1;
  }

  select(p: Promotion): void {
    this.code = p.code;
    this.found.set(p);
  }

  lookup(): void {
    this.found.set(null);
    this.api.byCode(this.code.trim()).subscribe(loaded(this.notices, (p) => this.found.set(p)));
  }

  startCreate(): void {
    this.errors.set([]);
    this.draft = emptyPromotionDraft();
  }

  save(d: PromotionDraft): void {
    const errors = validatePromotionDraft(d);
    this.errors.set(errors);
    if (errors.length > 0) return;
    this.api.save(d.id, toPromotionRequest(d)).subscribe(
      feedback(this.notices, 'Đã lưu mã khuyến mãi', (p) => {
        this.draft = null;
        this.code = p.code;
        this.found.set(p);
        this.list();
      })
    );
  }

  deactivate(p: Promotion): void {
    if (!window.confirm(`Ngừng mã ${p.code}? Khách sẽ không dùng được nữa.`)) return;
    this.api.deactivate(p.id).subscribe(
      feedback(this.notices, 'Đã ngừng mã', () => {
        this.lookup();
        this.list();
      })
    );
  }

  discountText(p: Promotion): string {
    const value = p.discountKind === 'PERCENTAGE' ? `giảm ${p.discountValue}%` : `giảm ${formatMoney(p.discountValue, p.currency)}`;
    const min = p.minSubtotal ? `, đơn từ ${formatMoney(p.minSubtotal, p.currency)}` : '';
    const max = p.maxDiscount ? `, tối đa ${formatMoney(p.maxDiscount, p.currency)}` : '';
    return value + min + max;
  }

  dt(iso: string | null): string {
    return formatDateTime(iso);
  }
}
