import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime } from '../core/format';
import { CHANNEL_LABELS, NOTIFICATION_CHANNELS, NotificationChannel } from '../notifications/notifications.models';

interface CustomerCart {
  id: string;
  lines: { id: string; quantity: number; addedAt: string | null; product: { id: string; name: string; sku: string; price: { formatted: string } } }[];
}

/** Tài khoản khách từ Keycloak; `id` là sub, dùng làm customerId ở mọi service. */
interface CustomerAccount {
  id: string;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  enabled: boolean;
  emailVerified: boolean;
  createdAt: string | null;
}

/** Backend yêu cầu từ khoá ít nhất 2 ký tự (BAD_USER_INPUT nếu ngắn hơn). */
const MIN_SEARCH_LENGTH = 2;
const PAGE_SIZE = 20;
const SEARCH = `query AdminCustomers($search: String!, $page: Int!, $size: Int!) {
  adminCustomers(search: $search, page: $page, size: $size) {
    total page size items { id username email firstName lastName enabled emailVerified createdAt } } }`;
const CART = `query CustomerCart($customerId: ID!) {
  customerCart(customerId: $customerId) { id lines { id quantity addedAt product { id name sku price { formatted } } } } }`;
const SEND = `mutation SendNotification($input: SendNotificationInput!) { sendNotification(input: $input) { id } }`;

/**
 * Tìm khách theo username/email/tên (Keycloak qua backoffice-bff), rồi hỗ trợ một khách theo id tài khoản: xem giỏ
 * hàng, xem đơn, gửi thông báo riêng. Query `?id=` mở sẵn một khách.
 */
@Component({
  selector: 'app-customers-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <form class="card row" (ngSubmit)="page = 1; search()">
      <label class="grow">Find customer <input name="search" [(ngModel)]="query" placeholder="email, username or name" /></label>
      <button type="submit" [disabled]="query.trim().length < minSearch">Search</button>
    </form>
    @if (accounts(); as r) {
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Username</th><th>Created</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (a of r.items; track a.id) {
            <tr [class.selected]="current() === a.id">
              <td>{{ fullName(a) }}</td>
              <td>{{ a.email }}{{ a.email && !a.emailVerified ? ' (unverified)' : '' }}</td>
              <td class="mono">{{ a.username }}</td>
              <td>{{ dt(a.createdAt) }}</td>
              <td [class.error]="!a.enabled">{{ a.enabled ? 'Active' : 'Locked' }}</td>
              <td><button type="button" class="secondary" (click)="customerId = a.id; lookup()">Select</button></td>
            </tr>
          } @empty {
            <tr><td colspan="6">No customers found</td></tr>
          }
        </tbody>
      </table>
      <div class="row card">
        <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; search()">Previous</button>
        <span>Page {{ page }} / {{ pages(r.total) }} ({{ r.total }} customers)</span>
        <button type="button" class="secondary" [disabled]="page >= pages(r.total)" (click)="page = page + 1; search()">Next</button>
      </div>
    }

    <form class="card row" (ngSubmit)="lookup()">
      <label class="grow">Customer id <input name="customerId" [(ngModel)]="customerId" placeholder="Keycloak sub" /></label>
      <button type="submit" [disabled]="!customerId.trim()">Xem</button>
    </form>

    @if (current(); as id) {
      <div class="card">
        <div class="row">
          <h3 class="grow">Cart</h3>
          <a routerLink="/orders" [queryParams]="{ customerId: id }">View customer's orders</a>
        </div>
        @if (cart(); as c) {
          <table>
            <thead><tr><th>Product</th><th>SKU</th><th class="right">Price</th><th class="right">Qty</th><th>Added</th></tr></thead>
            <tbody>
              @for (l of c.lines; track l.id) {
                <tr>
                  <td>{{ l.product.name }}</td>
                  <td class="mono">{{ l.product.sku }}</td>
                  <td class="right">{{ l.product.price.formatted }}</td>
                  <td class="right">{{ l.quantity }}</td>
                  <td>{{ dt(l.addedAt) }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5">Cart is empty</td></tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="hint">This customer has no cart.</p>
        }
      </div>

      <form class="card grid" (ngSubmit)="send(id)">
        <h3 class="wide">Send a notification to the customer</h3>
        <label>Title <input name="title" [(ngModel)]="title" maxlength="200" /></label>
        <label>In-app link <input name="link" [(ngModel)]="link" placeholder="/order/ABC123" /></label>
        <label class="wide">Message <textarea name="body" rows="3" [(ngModel)]="body" maxlength="2000"></textarea></label>
        <div class="row wide">
          @for (ch of channels; track ch) {
            <label class="inline"><input type="checkbox" [checked]="selected.has(ch)" (change)="toggle(ch)" /> {{ labels[ch] }}</label>
          }
        </div>
        <div class="wide"><button type="submit" [disabled]="!canSend()">Send</button></div>
      </form>
    }
  `,
})
export class CustomersPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  private readonly route = inject(ActivatedRoute);
  readonly minSearch = MIN_SEARCH_LENGTH;
  readonly accounts = signal<{ items: CustomerAccount[]; total: number } | null>(null);
  readonly channels = NOTIFICATION_CHANNELS;
  readonly labels = CHANNEL_LABELS;
  readonly current = signal<string | null>(null);
  readonly cart = signal<CustomerCart | null>(null);
  query = '';
  page = 1;
  customerId = '';
  title = '';
  body = '';
  link = '';
  selected = new Set<NotificationChannel>(['IN_APP']);

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (!id) return;
    this.customerId = id;
    this.lookup();
  }

  search(): void {
    const search = this.query.trim();
    this.gql
      .request<{ adminCustomers: { items: CustomerAccount[]; total: number } }>(SEARCH, { search, page: this.page, size: PAGE_SIZE })
      .subscribe(loaded(this.notices, (r) => this.accounts.set(r.adminCustomers)));
  }

  pages(total: number): number {
    return Math.max(1, Math.ceil(total / PAGE_SIZE));
  }

  fullName(a: CustomerAccount): string {
    return [a.firstName, a.lastName].filter(Boolean).join(' ') || '—';
  }

  lookup(): void {
    const customerId = this.customerId.trim();
    this.current.set(customerId);
    this.cart.set(null);
    this.gql
      .request<{ customerCart: CustomerCart | null }>(CART, { customerId })
      .subscribe(loaded(this.notices, (r) => this.cart.set(r.customerCart)));
  }

  toggle(ch: NotificationChannel): void {
    if (this.selected.has(ch)) this.selected.delete(ch);
    else this.selected.add(ch);
  }

  canSend(): boolean {
    return !!this.title.trim() && !!this.body.trim() && this.selected.size > 0 && (!this.link.trim() || this.link.trim().startsWith('/'));
  }

  send(userId: string): void {
    const input = { userId, title: this.title.trim(), body: this.body.trim(), link: this.link.trim() || null, channels: [...this.selected] };
    this.gql.request(SEND, { input }).subscribe(
      feedback(this.notices, 'Notification sent', () => {
        this.title = '';
        this.body = '';
        this.link = '';
      })
    );
  }

  dt(iso: string | null): string {
    return formatDateTime(iso);
  }
}
