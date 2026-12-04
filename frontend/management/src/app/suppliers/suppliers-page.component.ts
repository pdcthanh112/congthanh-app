import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { NoticeService } from '../catalog/notice.service';
import { APP_CONFIG } from '../core/config';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime } from '../core/format';
import {
  SUPPLIER_ACTION_LABELS,
  SUPPLIER_STATUSES,
  SUPPLIER_STATUS_LABELS,
  Supplier,
  SupplierPage,
  SupplierStatus,
  nextSupplierStatuses,
} from './suppliers.models';

interface Envelope<T> {
  data: T;
}

const PAGE_SIZE = 20;

/** Gian hàng người bán (supplier-service): lọc theo trạng thái/tên, duyệt gian hàng mới, tạm khoá, mở lại, đóng. */
@Component({
  selector: 'app-suppliers-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="card row" (ngSubmit)="page = 1; load()">
      <label>Trạng thái
        <select name="status" [(ngModel)]="status">
          <option value="">Tất cả</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ statusLabels[s] }}</option>
          }
        </select>
      </label>
      <label class="grow">Tên/slug <input name="q" [(ngModel)]="query" maxlength="200" /></label>
      <button type="submit">Lọc</button>
    </form>
    <table>
      <thead><tr><th>Gian hàng</th><th>Liên hệ</th><th>Chủ</th><th>Đăng ký</th><th>Trạng thái</th><th></th></tr></thead>
      <tbody>
        @for (s of result()?.items ?? []; track s.id) {
          <tr>
            <td><strong>{{ s.name }}</strong><br /><span class="mono">{{ s.slug }}</span></td>
            <td>{{ s.email }}<br />{{ s.phone }}<br /><span class="hint">{{ s.address }}</span></td>
            <td class="mono">{{ s.ownerId }}</td>
            <td>{{ dt(s.createdAt) }}</td>
            <td>{{ label(s.status) }}</td>
            <td>
              <div class="row">
                @for (next of actions(s); track next) {
                  <button type="button" [class.danger]="next !== 'ACTIVE'" (click)="change(s, next)">{{ actionLabels[next] }}</button>
                }
              </div>
            </td>
          </tr>
        } @empty {
          <tr><td colspan="6">Không có gian hàng</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Trước</button>
      <span>Trang {{ page }} / {{ pages() }} ({{ result()?.totalItems ?? 0 }} gian hàng)</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; load()">Sau</button>
    </div>
  `,
})
export class SuppliersPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NoticeService);
  private readonly base = `${APP_CONFIG.apiBase}/suppliers`;
  readonly statuses = SUPPLIER_STATUSES;
  readonly statusLabels = SUPPLIER_STATUS_LABELS;
  readonly actionLabels = SUPPLIER_ACTION_LABELS;
  readonly result = signal<SupplierPage | null>(null);
  /** Mặc định mở hàng chờ duyệt vì đó là việc cần xử lý. */
  status: SupplierStatus | '' = 'PENDING';
  query = '';
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const params: Record<string, string> = { page: String(this.page), size: String(PAGE_SIZE) };
    if (this.status) params['status'] = this.status;
    if (this.query.trim()) params['q'] = this.query.trim();
    this.http
      .get<Envelope<SupplierPage>>(this.base, { params })
      .pipe(map((r) => r.data))
      .subscribe(loaded(this.notices, (r) => this.result.set(r)));
  }

  pages(): number {
    const r = this.result();
    return r ? Math.max(1, Math.ceil(r.totalItems / r.size)) : 1;
  }

  actions(s: Supplier): readonly SupplierStatus[] {
    return nextSupplierStatuses(s.status);
  }

  change(s: Supplier, status: SupplierStatus): void {
    if (status !== 'ACTIVE' && !window.confirm(`${SUPPLIER_ACTION_LABELS[status]} "${s.name}"?`)) return;
    this.http
      .put<Envelope<Supplier>>(`${this.base}/${encodeURIComponent(s.id)}/status`, { status })
      .subscribe(feedback(this.notices, 'Đã cập nhật trạng thái gian hàng', () => this.load()));
  }

  label(status: string): string {
    return (SUPPLIER_STATUS_LABELS as Record<string, string>)[status] ?? status;
  }

  dt(iso: string): string {
    return formatDateTime(iso);
  }
}
