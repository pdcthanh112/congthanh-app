import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { APP_CONFIG } from '../core/config';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime, formatMoney } from '../core/format';

const DISPUTE_STATUSES = ['NEEDS_RESPONSE', 'SUBMITTED', 'ACCEPTED', 'WON', 'LOST'] as const;
type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

const STATUS_LABELS: Record<DisputeStatus, string> = {
  NEEDS_RESPONSE: 'Cần phản hồi',
  SUBMITTED: 'Đã nộp bằng chứng',
  ACCEPTED: 'Đã chấp nhận mất',
  WON: 'Thắng',
  LOST: 'Thua',
};

/** Số tranh chấp tối đa mỗi lần tải. */
const LIMIT = 100;

interface Dispute {
  id: string;
  provider: string;
  providerDisputeId: string;
  paymentId: string | null;
  orderId: string | null;
  customerId: string | null;
  amount: number;
  fee: number | null;
  currency: string;
  reason: string;
  evidenceDueBy: string | null;
  status: DisputeStatus;
  note: string | null;
  createdAt: string;
}

/** Tranh chấp thanh toán (chargeback): lọc theo trạng thái, việc sắp hết hạn, gom bằng chứng, nộp hoặc chấp nhận mất. */
@Component({
  selector: 'app-disputes-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="card row">
      <label>Trạng thái
        <select name="status" [(ngModel)]="status" (ngModelChange)="dueSoon = false; load()">
          @for (s of statuses; track s) {
            <option [value]="s">{{ labels[s] }}</option>
          }
        </select>
      </label>
      <button type="button" class="secondary" (click)="dueSoon = true; load()">Sắp hết hạn nộp bằng chứng</button>
    </div>

    <table>
      <thead><tr><th>Tranh chấp</th><th>Đơn / thanh toán</th><th class="right">Số tiền</th><th>Lý do</th><th>Hạn nộp</th><th>Trạng thái</th><th></th></tr></thead>
      <tbody>
        @for (d of disputes(); track d.id) {
          <tr>
            <td>{{ d.provider }}<div class="mono">{{ d.providerDisputeId }}</div></td>
            <td class="mono">{{ d.orderId ?? '—' }}<div>{{ d.paymentId ?? '' }}</div></td>
            <td class="right">{{ money(d.amount, d.currency) }}{{ d.fee ? ' (+phí ' + money(d.fee, d.currency) + ')' : '' }}</td>
            <td>{{ d.reason }}</td>
            <td [class.error]="d.status === 'NEEDS_RESPONSE'">{{ dt(d.evidenceDueBy) }}</td>
            <td>{{ labels[d.status] }}</td>
            <td>
              @if (d.status === 'NEEDS_RESPONSE') {
                <div class="row">
                  <button type="button" class="secondary" (click)="refresh(d)">Gom lại bằng chứng</button>
                  <button type="button" (click)="submit(d)">Nộp bằng chứng</button>
                </div>
                <div class="row">
                  <input [name]="'reason-' + d.id" [(ngModel)]="reasons[d.id]" placeholder="Lý do chấp nhận" maxlength="500" />
                  <button type="button" class="danger" [disabled]="!reasons[d.id]?.trim()" (click)="accept(d)">Chấp nhận mất</button>
                </div>
              }
            </td>
          </tr>
        } @empty {
          <tr><td colspan="7">Không có tranh chấp</td></tr>
        }
      </tbody>
    </table>
  `,
})
export class DisputesPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NoticeService);
  private readonly base = `${APP_CONFIG.apiBase}/disputes`;
  readonly statuses = DISPUTE_STATUSES;
  readonly labels = STATUS_LABELS;
  readonly disputes = signal<Dispute[]>([]);
  status: DisputeStatus = 'NEEDS_RESPONSE';
  dueSoon = false;
  reasons: Record<string, string | undefined> = {};

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const request = this.dueSoon
      ? this.http.get<Dispute[]>(`${this.base}/due-soon`)
      : this.http.get<Dispute[]>(this.base, { params: { status: this.status, limit: LIMIT } });
    request.subscribe(
      loaded(this.notices, (list) => {
        this.disputes.set(list);
        this.reasons = {};
      })
    );
  }

  refresh(d: Dispute): void {
    this.http.post(`${this.base}/${d.id}/refresh-evidence`, {}).subscribe(feedback(this.notices, 'Đã gom lại bằng chứng', () => this.load()));
  }

  submit(d: Dispute): void {
    if (!window.confirm('Nộp bằng chứng cho cổng thanh toán? Sau khi nộp không sửa được.')) return;
    this.http.post(`${this.base}/${d.id}/submit`, {}).subscribe(feedback(this.notices, 'Đã nộp bằng chứng', () => this.load()));
  }

  accept(d: Dispute): void {
    if (!window.confirm(`Chấp nhận mất ${this.money(d.amount, d.currency)}?`)) return;
    this.http
      .post(`${this.base}/${d.id}/accept`, { reason: (this.reasons[d.id] ?? '').trim() })
      .subscribe(feedback(this.notices, 'Đã chấp nhận tranh chấp', () => this.load()));
  }

  money(amount: number | null, currency: string): string {
    return formatMoney(amount, currency);
  }

  dt(iso: string | null): string {
    return formatDateTime(iso);
  }
}
