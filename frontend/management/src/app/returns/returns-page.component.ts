import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { APP_CONFIG } from '../core/config';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime, formatMoney } from '../core/format';

const RETURN_STATUSES = ['REQUESTED', 'APPROVED', 'RECEIVED', 'REFUND_PENDING', 'REFUND_FAILED', 'REFUNDED', 'REJECTED', 'CANCELLED'] as const;
type ReturnStatus = (typeof RETURN_STATUSES)[number];

const STATUS_LABELS: Record<ReturnStatus, string> = {
  REQUESTED: 'Pending approval',
  APPROVED: 'Approved, awaiting items',
  RECEIVED: 'Items received',
  REFUND_PENDING: 'Refund pending',
  REFUND_FAILED: 'Refund failed',
  REFUNDED: 'Refunded',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled by customer',
};

const CONDITIONS = ['PASSED', 'DAMAGED', 'MISSING', 'NOT_OURS'] as const;
type ItemCondition = (typeof CONDITIONS)[number];

const CONDITION_LABELS: Record<ItemCondition, string> = {
  PASSED: 'Passed',
  DAMAGED: 'Damaged',
  MISSING: 'Missing',
  NOT_OURS: 'Not our item',
};

/** Số yêu cầu tối đa mỗi lần tải. */
const LIMIT = 100;

interface ReturnRequest {
  id: string;
  rmaCode: string;
  orderId: string;
  customerId: string;
  status: ReturnStatus;
  refundMethod: string;
  currency: string;
  refundAmount: number | null;
  restockingFee: number | null;
  note: string | null;
  lines: { productId: string; quantity: number; reason: string; unitPrice: number; condition: string | null }[];
  createdAt: string;
}

/** Trả hàng (RMA): duyệt/từ chối, ghi nhận hàng nhận về kèm tình trạng, thử hoàn tiền lại khi lỗi. */
@Component({
  selector: 'app-returns-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="card row">
      <label>Status
        <select name="status" [(ngModel)]="status" (ngModelChange)="load()">
          @for (s of statuses; track s) {
            <option [value]="s">{{ labels[s] }}</option>
          }
        </select>
      </label>
      <button type="button" class="secondary" (click)="load()">Refresh</button>
    </div>

    @for (r of returns(); track r.id) {
      <div class="card">
        <div class="row">
          <strong class="grow">{{ r.rmaCode }} · order <span class="mono">#{{ r.orderId }}</span></strong>
          <span>{{ labels[r.status] }}</span>
        </div>
        <p class="hint">Customer <span class="mono">{{ r.customerId }}</span> · {{ dt(r.createdAt) }} · refund via {{ r.refundMethod }}</p>
        <table>
          <thead><tr><th>Product</th><th class="right">Qty</th><th>Reason</th><th class="right">Unit price</th><th>Condition</th></tr></thead>
          <tbody>
            @for (l of r.lines; track l.productId) {
              <tr>
                <td class="mono">{{ l.productId }}</td>
                <td class="right">{{ l.quantity }}</td>
                <td>{{ l.reason }}</td>
                <td class="right">{{ money(l.unitPrice, r.currency) }}</td>
                <td>
                  @if (r.status === 'APPROVED') {
                    <select [name]="'cond-' + r.id + l.productId" [(ngModel)]="conditions[r.id][l.productId]">
                      @for (c of conditionValues; track c) {
                        <option [value]="c">{{ conditionLabels[c] }}</option>
                      }
                    </select>
                  } @else {
                    {{ l.condition ?? '—' }}
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        @if (r.refundAmount !== null) {
          <p>Refund: {{ money(r.refundAmount, r.currency) }}{{ r.restockingFee ? ' (restocking fee ' + money(r.restockingFee, r.currency) + ')' : '' }}</p>
        }
        @if (r.note) {
          <p><em>{{ r.note }}</em></p>
        }
        <div class="row">
          @switch (r.status) {
            @case ('REQUESTED') {
              <button type="button" (click)="approve(r)">Approve</button>
              <input class="grow" [name]="'reason-' + r.id" [(ngModel)]="reasons[r.id]" placeholder="Rejection reason" maxlength="500" />
              <button type="button" class="danger" [disabled]="!reasons[r.id]?.trim()" (click)="reject(r)">Reject</button>
            }
            @case ('APPROVED') {
              <button type="button" (click)="receive(r)">Confirm items received</button>
            }
            @case ('REFUND_FAILED') {
              <button type="button" (click)="retry(r)">Retry refund</button>
            }
          }
        </div>
      </div>
    } @empty {
      <p class="card">No requests</p>
    }
  `,
})
export class ReturnsPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NoticeService);
  private readonly base = `${APP_CONFIG.apiBase}/returns`;
  readonly statuses = RETURN_STATUSES;
  readonly labels = STATUS_LABELS;
  readonly conditionValues = CONDITIONS;
  readonly conditionLabels = CONDITION_LABELS;
  readonly returns = signal<ReturnRequest[]>([]);
  status: ReturnStatus = 'REQUESTED';
  reasons: Record<string, string | undefined> = {};
  /** Tình trạng từng dòng khi kiểm hàng nhận về, theo id yêu cầu rồi theo productId. */
  conditions: Record<string, Record<string, ItemCondition>> = {};

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.http.get<ReturnRequest[]>(this.base, { params: { status: this.status, limit: LIMIT } }).subscribe(
      loaded(this.notices, (list) => {
        this.returns.set(list);
        this.reasons = {};
        this.conditions = Object.fromEntries(list.map((r) => [r.id, Object.fromEntries(r.lines.map((l) => [l.productId, 'PASSED' as ItemCondition]))]));
      })
    );
  }

  approve(r: ReturnRequest): void {
    this.http.post(`${this.base}/${r.id}/approve`, {}).subscribe(feedback(this.notices, `Approved ${r.rmaCode}`, () => this.load()));
  }

  reject(r: ReturnRequest): void {
    this.http
      .post(`${this.base}/${r.id}/reject`, { reason: (this.reasons[r.id] ?? '').trim() })
      .subscribe(feedback(this.notices, `Rejected ${r.rmaCode}`, () => this.load()));
  }

  receive(r: ReturnRequest): void {
    const lines = Object.entries(this.conditions[r.id]).map(([productId, condition]) => ({ productId, condition }));
    this.http.post(`${this.base}/${r.id}/receive`, { lines }).subscribe(feedback(this.notices, `Received ${r.rmaCode}`, () => this.load()));
  }

  retry(r: ReturnRequest): void {
    this.http.post(`${this.base}/${r.id}/retry-refund`, {}).subscribe(feedback(this.notices, 'Refund resubmitted', () => this.load()));
  }

  money(amount: number | null, currency: string): string {
    return formatMoney(amount, currency);
  }

  dt(iso: string): string {
    return formatDateTime(iso);
  }
}
