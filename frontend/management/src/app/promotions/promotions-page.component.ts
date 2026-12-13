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
      <label>Status
        <select name="active" [(ngModel)]="active">
          <option [ngValue]="null">All</option>
          <option [ngValue]="true">Active</option>
          <option [ngValue]="false">Stopped</option>
        </select>
      </label>
      <label>Code prefix <input name="prefix" [(ngModel)]="prefix" maxlength="32" /></label>
      <button type="submit">Filter</button>
      <span class="grow"></span>
      <button type="button" class="secondary" (click)="startCreate()">New code</button>
    </form>
    <table>
      <thead>
        <tr><th>Code</th><th>Type</th><th>Discount</th><th class="right">Used</th><th>Valid</th><th>Status</th></tr>
      </thead>
      <tbody>
        @for (p of promotions()?.items ?? []; track p.id) {
          <tr [class.selected]="found()?.id === p.id">
            <td><a href="" (click)="$event.preventDefault(); select(p)">{{ p.code }}</a></td>
            <td>{{ p.type }}</td>
            <td>{{ discountText(p) }}</td>
            <td class="right">{{ p.usedCount }}/{{ p.usageLimit || '∞' }}</td>
            <td>{{ dt(p.startsAt) || '…' }} → {{ dt(p.endsAt) || '…' }}</td>
            <td [class.error]="!p.active">{{ p.active ? 'Active' : 'Stopped' }}</td>
          </tr>
        } @empty {
          <tr><td colspan="6">No codes</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; list()">Previous</button>
      <span>Page {{ page }} / {{ pages() }} ({{ promotions()?.total ?? 0 }} codes)</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; list()">Next</button>
      <span class="grow"></span>
      <form class="row" (ngSubmit)="lookup()">
        <label>Code <input name="code" [(ngModel)]="code" /></label>
        <button type="submit" [disabled]="!code.trim()">Look up</button>
      </form>
    </div>

    @if (found(); as p) {
      <div class="card">
        <div class="row">
          <h3 class="grow">{{ p.code }} <span class="mono">#{{ p.id }}</span></h3>
          <strong [class.error]="!p.active">{{ p.active ? 'Active' : 'Stopped' }}</strong>
        </div>
        <p>{{ p.type }} · {{ discountText(p) }} · used {{ p.usedCount }}/{{ p.usageLimit || '∞' }}, per customer {{ p.perCustomerLimit || '∞' }}</p>
        <p class="hint">{{ dt(p.startsAt) || 'Unlimited' }} → {{ dt(p.endsAt) || 'no expiry' }}</p>
        @if (p.description) {
          <p>{{ p.description }}</p>
        }
        <div class="row">
          <button type="button" class="secondary" (click)="draft = toDraft(p)">Edit</button>
          @if (p.active) {
            <button type="button" class="danger" (click)="deactivate(p)">Stop code</button>
          }
        </div>
      </div>
    }

    @if (draft; as d) {
      <form class="card grid" (ngSubmit)="save(d)">
        <h3 class="wide">{{ d.id ? 'Edit code ' + d.code : 'New code' }}</h3>
        <label>Code <input name="dcode" [(ngModel)]="d.code" maxlength="32" /></label>
        <label>Type
          <select name="type" [(ngModel)]="d.type">
            @for (t of types; track t) {
              <option [value]="t">{{ t }}</option>
            }
          </select>
        </label>
        <label>Discount kind
          <select name="kind" [(ngModel)]="d.discountKind">
            @for (k of kinds; track k) {
              <option [value]="k">{{ k === 'PERCENTAGE' ? 'Percentage' : 'Fixed amount' }}</option>
            }
          </select>
        </label>
        <label>Discount value <input name="value" [(ngModel)]="d.discountValue" inputmode="decimal" /></label>
        <label>Currency <input name="currency" [(ngModel)]="d.currency" maxlength="3" placeholder="VND" /></label>
        <label>Minimum subtotal <input name="min" [(ngModel)]="d.minSubtotal" inputmode="decimal" /></label>
        <label>Maximum discount <input name="max" [(ngModel)]="d.maxDiscount" inputmode="decimal" /></label>
        <label>Total uses (0 = unlimited) <input type="number" min="0" name="usage" [(ngModel)]="d.usageLimit" /></label>
        <label>Uses per customer (0 = unlimited) <input type="number" min="0" name="perCustomer" [(ngModel)]="d.perCustomerLimit" /></label>
        <label>Starts <input type="datetime-local" name="startsAt" [(ngModel)]="d.startsAt" /></label>
        <label>Ends <input type="datetime-local" name="endsAt" [(ngModel)]="d.endsAt" /></label>
        <label class="wide">Description <textarea name="description" rows="2" [(ngModel)]="d.description" maxlength="2000"></textarea></label>
        @for (e of errors(); track e) {
          <p class="error wide">{{ e }}</p>
        }
        <div class="row wide">
          <button type="submit">Save</button>
          <button type="button" class="secondary" (click)="draft = null">Cancel</button>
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
      feedback(this.notices, 'Promotion saved', (p) => {
        this.draft = null;
        this.code = p.code;
        this.found.set(p);
        this.list();
      })
    );
  }

  deactivate(p: Promotion): void {
    if (!window.confirm(`Stop code ${p.code}? Customers will no longer be able to use it.`)) return;
    this.api.deactivate(p.id).subscribe(
      feedback(this.notices, 'Code stopped', () => {
        this.lookup();
        this.list();
      })
    );
  }

  discountText(p: Promotion): string {
    const value = p.discountKind === 'PERCENTAGE' ? `${p.discountValue}%` : `${formatMoney(p.discountValue, p.currency)}`;
    const min = p.minSubtotal ? `, orders from ${formatMoney(p.minSubtotal, p.currency)}` : '';
    const max = p.maxDiscount ? `, up to ${formatMoney(p.maxDiscount, p.currency)}` : '';
    return value + min + max;
  }

  dt(iso: string | null): string {
    return formatDateTime(iso);
  }
}
