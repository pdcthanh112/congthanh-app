import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { APP_CONFIG } from '../core/config';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime } from '../core/format';

const CLAIM_STATUSES = ['OPEN', 'RESOLVED', 'REJECTED'] as const;
type ClaimStatus = (typeof CLAIM_STATUSES)[number];
type ClaimType = 'NOT_RECEIVED' | 'DAMAGED' | 'WRONG_ITEM' | 'NOT_AS_DESCRIBED' | 'OTHER';

const STATUS_LABELS: Record<ClaimStatus, string> = { OPEN: 'Đang chờ xử lý', RESOLVED: 'Đã giải quyết', REJECTED: 'Đã từ chối' };
const TYPE_LABELS: Record<ClaimType, string> = {
  NOT_RECEIVED: 'Chưa nhận được hàng',
  DAMAGED: 'Hàng bị hỏng',
  WRONG_ITEM: 'Giao sai hàng',
  NOT_AS_DESCRIBED: 'Không đúng mô tả',
  OTHER: 'Khác',
};

/** Số khiếu nại tối đa mỗi lần tải. */
const LIMIT = 100;
/** Độ dài tối đa của ghi chú trả lời khách, khớp OrderClaim.MAX_NOTE ở dispute-service. */
const MAX_NOTE = 2000;

interface Claim {
  id: string;
  orderId: string;
  type: ClaimType;
  description: string;
  status: ClaimStatus;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Khiếu nại đơn hàng của khách: hàng chờ theo trạng thái, giải quyết hoặc từ chối kèm ghi chú gửi khách. */
@Component({
  selector: 'app-claims-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="card row">
      <label>Trạng thái
        <select name="status" [(ngModel)]="status" (ngModelChange)="load()">
          @for (s of statuses; track s) {
            <option [value]="s">{{ labels[s] }}</option>
          }
        </select>
      </label>
    </div>

    @for (c of claims(); track c.id) {
      <div class="card">
        <div class="row">
          <strong class="grow">{{ types[c.type] }}</strong>
          <span>{{ labels[c.status] }}</span>
        </div>
        <p class="hint">Đơn <span class="mono">{{ c.orderId }}</span> · mở {{ dt(c.createdAt) }}{{ c.status !== 'OPEN' ? ' · đóng ' + dt(c.updatedAt) : '' }}</p>
        <p>{{ c.description }}</p>
        @if (c.resolutionNote) {
          <p><em>Trả lời khách: {{ c.resolutionNote }}</em></p>
        }
        @if (c.status === 'OPEN') {
          <div class="row">
            <textarea class="grow" [name]="'note-' + c.id" [(ngModel)]="notes[c.id]" rows="2" [maxlength]="maxNote"
              placeholder="Ghi chú gửi khách (bắt buộc)"></textarea>
          </div>
          <div class="row">
            <button type="button" [disabled]="!notes[c.id]?.trim()" (click)="close(c, 'resolve')">Giải quyết</button>
            <button type="button" class="danger" [disabled]="!notes[c.id]?.trim()" (click)="close(c, 'reject')">Từ chối</button>
          </div>
        }
      </div>
    } @empty {
      <p class="card">Không có khiếu nại</p>
    }
  `,
})
export class ClaimsPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NoticeService);
  private readonly base = `${APP_CONFIG.apiBase}/disputes/claims`;
  readonly statuses = CLAIM_STATUSES;
  readonly labels = STATUS_LABELS;
  readonly types = TYPE_LABELS;
  readonly maxNote = MAX_NOTE;
  readonly claims = signal<Claim[]>([]);
  status: ClaimStatus = 'OPEN';
  notes: Record<string, string | undefined> = {};

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.http.get<Claim[]>(this.base, { params: { status: this.status, limit: LIMIT } }).subscribe(
      loaded(this.notices, (list) => {
        this.claims.set(list);
        this.notes = {};
      })
    );
  }

  close(c: Claim, action: 'resolve' | 'reject'): void {
    const verb = action === 'resolve' ? 'giải quyết' : 'từ chối';
    if (!window.confirm(`Đánh dấu khiếu nại đơn ${c.orderId} là ${verb}? Khách sẽ thấy ghi chú này.`)) return;
    this.http
      .post(`${this.base}/${c.id}/${action}`, { note: (this.notes[c.id] ?? '').trim() })
      .subscribe(feedback(this.notices, action === 'resolve' ? 'Đã giải quyết khiếu nại' : 'Đã từ chối khiếu nại', () => this.load()));
  }

  dt(iso: string): string {
    return formatDateTime(iso);
  }
}
