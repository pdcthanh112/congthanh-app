import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { APP_CONFIG } from '../core/config';
import { errorMessage } from '../core/errors';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime, formatMoney } from '../core/format';

interface Money {
  formatted: string;
}

interface AdminOrder {
  orderId: string;
  orderCode: string;
  status: string;
  placedAt: string;
  updatedAt: string | null;
  paymentMethod: string | null;
  promotionCode: string | null;
  note: string | null;
  cancelReason: string | null;
  subtotal: Money;
  discount: Money & { amount: number };
  total: Money;
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    line2: string | null;
    ward: string | null;
    district: string | null;
    city: string;
    country: string;
  } | null;
  lines: { name: string; sku: string | null; quantity: number; unitPrice: Money; total: Money }[];
}

/** Một dòng trong danh sách đơn (GET /orders/search của order-service, chỉ nhân viên). */
interface OrderSummary {
  orderId: string;
  orderCode: string;
  customerId: string;
  status: string;
  total: { amount: number; currency: string };
  itemCount: number;
  paymentMethod: string | null;
  placedAt: string;
}

interface OrderPage {
  items: OrderSummary[];
  total: number;
  page: number;
  size: number;
}

/** Thanh toán của đơn (payment-service); refundedAmount cùng currency với amount. */
interface Payment {
  paymentId: string;
  status: string;
  method: string;
  provider: string | null;
  amount: number;
  currency: string;
  refundedAmount: number | null;
  failureReason: string | null;
  updatedAt: string | null;
}

const ORDER_STATUSES = ['PENDING', 'RESERVED', 'CONFIRMED', 'CANCELLED'] as const;
const PAGE_SIZE = 20;

/** Trạng thái còn huỷ được (khớp Order.cancel ở order-service); đơn CONFIRMED phải đi luồng trả hàng/hoàn tiền. */
const CANCELLABLE = ['PENDING', 'RESERVED'];
const ORDER_FIELDS = `orderId orderCode status placedAt updatedAt paymentMethod promotionCode note cancelReason
  subtotal { formatted } discount { amount formatted } total { formatted }
  shippingAddress { fullName phone line1 line2 ward district city country }
  lines { name sku quantity unitPrice { formatted } total { formatted } }`;
const ORDER = `query AdminOrder($orderCode: String!) { adminOrder(orderCode: $orderCode) { ${ORDER_FIELDS} } }`;
const CANCEL = `mutation AdminCancelOrder($orderCode: String!, $reason: String!) {
  adminCancelOrder(orderCode: $orderCode, reason: $reason) { ${ORDER_FIELDS} } }`;

/**
 * Danh sách đơn lọc theo trạng thái/khách (REST order-service), chi tiết đơn theo mã (GraphQL backoffice) kèm thanh
 * toán (payment-service), huỷ đơn thay khách. Query `?customerId=` để mở sẵn đơn của một khách.
 */
@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <form class="card row" (ngSubmit)="page = 1; list()">
      <label>Status
        <select name="status" [(ngModel)]="status">
          <option value="">All</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ s }}</option>
          }
        </select>
      </label>
      <label class="grow">Customer id <input name="customerId" [(ngModel)]="customerId" placeholder="Keycloak sub" /></label>
      <button type="submit">Filter</button>
    </form>
    <table>
      <thead>
        <tr><th>Order code</th><th>Placed at</th><th>Customer</th><th>Status</th><th class="right">Items</th><th class="right">Total</th><th>Payment</th></tr>
      </thead>
      <tbody>
        @for (o of orders()?.items ?? []; track o.orderId) {
          <tr [class.selected]="order()?.orderCode === o.orderCode">
            <td><a href="" (click)="$event.preventDefault(); open(o.orderCode)">{{ o.orderCode }}</a></td>
            <td>{{ dt(o.placedAt) }}</td>
            <td class="mono"><a routerLink="/customers" [queryParams]="{ id: o.customerId }">{{ o.customerId }}</a></td>
            <td>{{ o.status }}</td>
            <td class="right">{{ o.itemCount }}</td>
            <td class="right">{{ money(o.total.amount, o.total.currency) }}</td>
            <td>{{ o.paymentMethod }}</td>
          </tr>
        } @empty {
          <tr><td colspan="7">No orders</td></tr>
        }
      </tbody>
    </table>
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; list()">Previous</button>
      <span>Page {{ page }} / {{ pages() }} ({{ orders()?.total ?? 0 }} orders)</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; list()">Next</button>
      <span class="grow"></span>
      <form class="row" (ngSubmit)="open(code)">
        <label>Order code <input name="code" [(ngModel)]="code" /></label>
        <button type="submit" [disabled]="!code.trim()">Look up</button>
      </form>
    </div>

    @if (order(); as o) {
      <div class="card">
        <div class="row">
          <h3 class="grow">Order {{ o.orderCode }} <span class="mono">#{{ o.orderId }}</span></h3>
          <strong>{{ o.status }}</strong>
        </div>
        <p class="hint">
          Placed at {{ dt(o.placedAt) }}{{ o.updatedAt ? ' · updated ' + dt(o.updatedAt) : '' }}
          {{ o.paymentMethod ? ' · paid by ' + o.paymentMethod : '' }}
        </p>
        @if (o.cancelReason) {
          <p class="error">Cancellation reason: {{ o.cancelReason }}</p>
        }
        <table>
          <thead><tr><th>Product</th><th>SKU</th><th class="right">Unit price</th><th class="right">Qty</th><th class="right">Line total</th></tr></thead>
          <tbody>
            @for (l of o.lines; track $index) {
              <tr>
                <td>{{ l.name }}</td>
                <td class="mono">{{ l.sku }}</td>
                <td class="right">{{ l.unitPrice.formatted }}</td>
                <td class="right">{{ l.quantity }}</td>
                <td class="right">{{ l.total.formatted }}</td>
              </tr>
            }
          </tbody>
        </table>
        <div class="grid">
          <div>
            @if (o.shippingAddress; as a) {
              <h4>Ship to</h4>
              <p>{{ a.fullName }} · {{ a.phone }}</p>
              <p class="hint">{{ address(a) }}</p>
            }
            @if (o.note) {
              <p><em>{{ o.note }}</em></p>
            }
          </div>
          <div class="right">
            <p>Subtotal: {{ o.subtotal.formatted }}</p>
            @if (o.discount.amount > 0) {
              <p>Discount{{ o.promotionCode ? ' (' + o.promotionCode + ')' : '' }}: -{{ o.discount.formatted }}</p>
            }
            <p><strong>Total: {{ o.total.formatted }}</strong></p>
          </div>
        </div>
      </div>

      <div class="card">
        <h3>Payment</h3>
        @if (payment(); as p) {
          <p>
            <strong>{{ p.status }}</strong> · {{ p.method }}{{ p.provider ? ' qua ' + p.provider : '' }} ·
            {{ money(p.amount, p.currency) }}
            @if (p.refundedAmount) {
              · refunded {{ money(p.refundedAmount, p.currency) }}
            }
          </p>
          <p class="hint">Payment id <span class="mono">{{ p.paymentId }}</span>{{ p.updatedAt ? ' · updated ' + dt(p.updatedAt) : '' }}</p>
          @if (p.failureReason) {
            <p class="error">{{ p.failureReason }}</p>
          }
        } @else {
          <p class="hint">No payment transactions for this order.</p>
        }
      </div>

      @if (cancellable(o)) {
        <form class="card row" (ngSubmit)="cancel(o)">
          <label class="grow">Cancellation reason <input name="reason" [(ngModel)]="reason" maxlength="500" /></label>
          <button type="submit" class="danger" [disabled]="!reason.trim()">Cancel order</button>
        </form>
      }
    }
  `,
})
export class OrdersPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NoticeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly statuses = ORDER_STATUSES;
  readonly orders = signal<OrderPage | null>(null);
  readonly order = signal<AdminOrder | null>(null);
  readonly payment = signal<Payment | null>(null);
  status = '';
  customerId = '';
  page = 1;
  code = '';
  reason = '';

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.customerId = params.get('customerId') ?? '';
    this.list();
    const code = params.get('code');
    if (code) this.open(code);
  }

  list(): void {
    const params: Record<string, string> = { page: String(this.page), size: String(PAGE_SIZE) };
    if (this.status) params['status'] = this.status;
    if (this.customerId.trim()) params['customerId'] = this.customerId.trim();
    this.http
      .get<OrderPage>(`${APP_CONFIG.apiBase}/orders/search`, { params })
      .subscribe(loaded(this.notices, (r) => this.orders.set(r)));
  }

  pages(): number {
    const result = this.orders();
    return result ? Math.max(1, Math.ceil(result.total / result.size)) : 1;
  }

  open(code: string): void {
    const orderCode = code.trim();
    if (!orderCode) return;
    this.code = orderCode;
    this.router.navigate([], { queryParams: { code: orderCode }, queryParamsHandling: 'merge', replaceUrl: true });
    this.order.set(null);
    this.payment.set(null);
    this.gql.request<{ adminOrder: AdminOrder }>(ORDER, { orderCode }).subscribe(
      loaded(this.notices, (r) => {
        this.order.set(r.adminOrder);
        this.loadPayment(r.adminOrder.orderId);
      })
    );
  }

  cancellable(o: AdminOrder): boolean {
    return CANCELLABLE.includes(o.status);
  }

  cancel(o: AdminOrder): void {
    if (!window.confirm(`Cancel order ${o.orderCode}? Reserved stock will be released.`)) return;
    this.gql.request<{ adminCancelOrder: AdminOrder }>(CANCEL, { orderCode: o.orderCode, reason: this.reason.trim() }).subscribe(
      feedback(this.notices, 'Order cancelled', (r) => {
        this.reason = '';
        this.order.set(r.adminCancelOrder);
        this.list();
      })
    );
  }

  address(a: NonNullable<AdminOrder['shippingAddress']>): string {
    return [a.line1, a.line2, a.ward, a.district, a.city, a.country].filter(Boolean).join(', ');
  }

  dt(iso: string): string {
    return formatDateTime(iso);
  }

  money(amount: number, currency: string): string {
    return formatMoney(amount, currency);
  }

  /** Đơn chưa tới bước thanh toán thì payment-service trả 404: hiện "chưa có giao dịch", không báo lỗi. */
  private loadPayment(orderId: string): void {
    this.http.get<Payment>(`${APP_CONFIG.apiBase}/payment/orders/${encodeURIComponent(orderId)}`).subscribe({
      next: (p) => this.payment.set(p),
      error: (e: unknown) => {
        if (e instanceof HttpErrorResponse && e.status === 404) return;
        this.notices.error(errorMessage(e));
      },
    });
  }
}
