import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime, localInputToIso } from '../core/format';
import {
  BROADCAST_CATEGORIES,
  BROADCAST_STATUS_LABELS,
  Broadcast,
  BroadcastCategory,
  CHANNEL_LABELS,
  NOTIFICATION_CHANNELS,
  NotificationChannel,
} from './notifications.models';

/** Số chiến dịch mỗi trang. */
const PAGE_SIZE = 20;
/** Trạng thái còn huỷ được. */
const CANCELLABLE = ['SCHEDULED', 'EXPANDING', 'SENDING'];
const FIELDS = `id title body link category channels audienceKind audienceRole status recipients scheduledAt createdAt
  createdBy completedAt cancelledAt progress { channel sent failed pending skipped }`;
const LIST = `query Broadcasts($page: Int!, $size: Int!) { broadcasts(page: $page, size: $size) { total items { ${FIELDS} } } }`;
const CREATE = `mutation CreateBroadcast($idempotencyKey: String!, $input: CreateBroadcastInput!) {
  createBroadcast(idempotencyKey: $idempotencyKey, input: $input) { id } }`;
const CANCEL = `mutation CancelBroadcast($id: ID!) { cancelBroadcast(id: $id) { id } }`;

interface BroadcastDraft {
  title: string;
  body: string;
  link: string;
  category: BroadcastCategory;
  channels: Set<NotificationChannel>;
  audience: 'ALL_USERS' | 'ROLE';
  role: string;
  scheduledAt: string;
  /** Khoá idempotency sinh một lần cho mỗi bản nháp, bấm gửi lại không tạo trùng chiến dịch. */
  idempotencyKey: string;
}

/** Gửi thông báo hàng loạt (ADR 0034): tạo chiến dịch gửi ngay hoặc hẹn giờ, theo dõi tiến độ, huỷ. */
@Component({
  selector: 'app-broadcasts-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="card grid" (ngSubmit)="create()">
      <h3 class="wide">New campaign</h3>
      <label>Title <input name="title" [(ngModel)]="draft.title" maxlength="200" /></label>
      <label>In-app link <input name="link" [(ngModel)]="draft.link" placeholder="/product?category=sale" /></label>
      <label class="wide">Message <textarea name="body" rows="3" [(ngModel)]="draft.body" maxlength="2000"></textarea></label>
      <label>Group
        <select name="category" [(ngModel)]="draft.category">
          @for (c of categories; track c) {
            <option [value]="c">{{ c === 'PROMOTION' ? 'Promotion' : 'System' }}</option>
          }
        </select>
      </label>
      <label>Schedule (empty = send now) <input type="datetime-local" name="scheduledAt" [(ngModel)]="draft.scheduledAt" /></label>
      <label>Recipients
        <select name="audience" [(ngModel)]="draft.audience">
          <option value="ALL_USERS">All users</option>
          <option value="ROLE">Theo role</option>
        </select>
      </label>
      @if (draft.audience === 'ROLE') {
        <label>Role <input name="role" [(ngModel)]="draft.role" placeholder="SELLER" /></label>
      }
      <div class="row wide">
        @for (ch of channels; track ch) {
          <label class="inline"><input type="checkbox" [checked]="draft.channels.has(ch)" (change)="toggle(ch)" /> {{ channelLabels[ch] }}</label>
        }
      </div>
      <div class="wide"><button type="submit" [disabled]="!canCreate()">Create campaign</button></div>
    </form>

    <table>
      <thead><tr><th>Title</th><th>Recipients</th><th>Channel</th><th>Schedule</th><th>Status</th><th>Progress</th><th></th></tr></thead>
      <tbody>
        @for (b of broadcasts(); track b.id) {
          <tr>
            <td>{{ b.title }}<div class="hint">{{ b.createdBy }} · {{ dt(b.createdAt) }}</div></td>
            <td>{{ b.audienceKind === 'ROLE' ? 'Role ' + b.audienceRole : 'All' }} ({{ b.recipients }})</td>
            <td>{{ b.channels.join(', ') }}</td>
            <td>{{ dt(b.scheduledAt) }}</td>
            <td>{{ statusLabels[b.status] ?? b.status }}</td>
            <td>
              @for (p of b.progress; track p.channel) {
                <div class="mono">{{ p.channel }}: {{ p.sent }} sent, {{ p.failed }} failed, {{ p.pending }} pending, {{ p.skipped }} skipped</div>
              }
            </td>
            <td>
              @if (cancellable(b)) {
                <button type="button" class="danger" (click)="cancel(b)">Cancel</button>
              }
            </td>
          </tr>
        } @empty {
          <tr><td colspan="7">No campaigns yet</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Previous</button>
      <span>Page {{ page }} / {{ pages() }}</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; load()">Next</button>
      <button type="button" class="secondary" (click)="load()">Refresh</button>
    </div>
  `,
})
export class BroadcastsPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  readonly channels = NOTIFICATION_CHANNELS;
  readonly channelLabels = CHANNEL_LABELS;
  readonly categories = BROADCAST_CATEGORIES;
  readonly statusLabels = BROADCAST_STATUS_LABELS;
  readonly broadcasts = signal<Broadcast[]>([]);
  readonly total = signal(0);
  draft: BroadcastDraft = emptyDraft();
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  pages(): number {
    return Math.max(1, Math.ceil(this.total() / PAGE_SIZE));
  }

  toggle(ch: NotificationChannel): void {
    if (this.draft.channels.has(ch)) this.draft.channels.delete(ch);
    else this.draft.channels.add(ch);
  }

  canCreate(): boolean {
    const d = this.draft;
    const linkOk = !d.link.trim() || d.link.trim().startsWith('/');
    const roleOk = d.audience === 'ALL_USERS' || !!d.role.trim();
    return !!d.title.trim() && !!d.body.trim() && d.channels.size > 0 && linkOk && roleOk;
  }

  create(): void {
    const d = this.draft;
    const input = {
      title: d.title.trim(),
      body: d.body.trim(),
      link: d.link.trim() || null,
      category: d.category,
      channels: [...d.channels],
      audience: d.audience === 'ROLE' ? { kind: 'ROLE', role: d.role.trim().toUpperCase() } : { kind: 'ALL_USERS' },
      scheduledAt: localInputToIso(d.scheduledAt),
    };
    this.gql.request(CREATE, { idempotencyKey: d.idempotencyKey, input }).subscribe(
      feedback(this.notices, 'Campaign created', () => {
        this.draft = emptyDraft();
        this.page = 1;
        this.load();
      })
    );
  }

  cancellable(b: Broadcast): boolean {
    return CANCELLABLE.includes(b.status);
  }

  cancel(b: Broadcast): void {
    if (!window.confirm(`Cancel campaign "${b.title}"? Pending deliveries will be dropped.`)) return;
    this.gql.request(CANCEL, { id: b.id }).subscribe(feedback(this.notices, 'Campaign cancelled', () => this.load()));
  }

  load(): void {
    this.gql.request<{ broadcasts: { total: number; items: Broadcast[] } }>(LIST, { page: this.page, size: PAGE_SIZE }).subscribe(
      loaded(this.notices, (r) => {
        this.broadcasts.set(r.broadcasts.items);
        this.total.set(r.broadcasts.total);
      })
    );
  }

  dt(iso: string | null): string {
    return formatDateTime(iso);
  }
}

function emptyDraft(): BroadcastDraft {
  return {
    title: '',
    body: '',
    link: '',
    category: 'PROMOTION',
    channels: new Set<NotificationChannel>(['IN_APP']),
    audience: 'ALL_USERS',
    role: '',
    scheduledAt: '',
    idempotencyKey: crypto.randomUUID(),
  };
}
