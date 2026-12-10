import type { CheckoutSessionDto, DiscountQuote, OrderAddress, ProductSummary, Recommendation, RecommendationKind, StockLevel } from '@ecommerce/clients';
import { DomainError, type Principal } from '@ecommerce/platform';
import { type Money, multiplyMoney, sumMoney } from '@ecommerce/shared';
import { Inject, Injectable } from '@nestjs/common';
import {
  ADDRESSES,
  type AddressPort,
  CARTS,
  type CartPort,
  CHECKOUTS,
  type CheckoutPort,
  INVENTORY,
  type InventoryPort,
  ORDERS,
  type OrderPort,
  PRODUCTS,
  PROMOTIONS,
  type ProductPort,
  type PromotionPort,
  RECOMMENDATIONS,
  type RecommendationPort,
  SEARCH,
  type SearchPort,
} from './ports.js';

export const MAX_QUANTITY = 999;
/** Ghi chú đơn hàng bị cắt bớt nếu dài hơn. */
const MAX_NOTE_LENGTH = 500;

/** Lý do một dòng giỏ không mua được. */
export type CartLineIssue = 'UNAVAILABLE' | 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK';

export interface CartLineView {
  id: number;
  productId: string;
  quantity: number;
  product: ProductSummary | undefined;
  unitPrice: Money | null;
  lineTotal: Money | null;
  purchasable: boolean;
  issue: CartLineIssue | null;
  addedAt: Date | null;
}

export interface CartSnapshot {
  id: number | null;
  lines: CartLineView[];
  subtotal: Money | null;
  itemCount: number;
  checkoutReady: boolean;
}

export type PaymentMethod = 'CARD' | 'APPLE_PAY' | 'GOOGLE_PAY' | 'PAYPAL' | 'AFFIRM' | 'KLARNA' | 'AFTERPAY';

const REDIRECT_METHODS: ReadonlySet<PaymentMethod> = new Set(['PAYPAL', 'AFFIRM', 'KLARNA', 'AFTERPAY']);

export interface CheckoutCommand {
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
  shippingAddressId?: string | null;
  promotionCode?: string | null;
  paymentToken?: string | null;
  returnUrl?: string | null;
  note?: string | null;
  expectedTotal?: number | null;
  deviceId?: string | null;
  clientIp?: string;
}

export interface OpenCheckoutCommand {
  idempotencyKey: string;
  shippingAddressId?: string | null;
  promotionCode?: string | null;
  note?: string | null;
}

/** Trường undefined là giữ nguyên; carrier và serviceCode phải đi cùng nhau. */
export interface UpdateCheckoutCommand {
  shippingAddressId?: string;
  promotionCode?: string;
  removePromotion?: boolean;
  carrier?: string;
  serviceCode?: string;
  note?: string | null;
}

export interface PlaceCheckoutCommand {
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
  paymentToken?: string | null;
  returnUrl?: string | null;
  deviceId?: string | null;
  expectedTotal?: number | null;
  storeCredit?: number | null;
  loyaltyPoints?: number | null;
  clientIp?: string;
}

export interface CheckoutOutcome {
  checkoutSessionId: string;
  status: string;
  orderId: string | null;
  orderCode: string | null;
  session: CheckoutSessionDto;
  checkoutUrl: string | null;
}

const MAX_RECOMMENDATIONS = 24;

@Injectable()
export class StorefrontService {
  constructor(
    @Inject(PRODUCTS) readonly products: ProductPort,
    @Inject(INVENTORY) readonly inventory: InventoryPort,
    @Inject(CARTS) private readonly carts: CartPort,
    @Inject(PROMOTIONS) private readonly promotions: PromotionPort,
    @Inject(ORDERS) readonly orders: OrderPort,
    @Inject(ADDRESSES) private readonly addresses: AddressPort,
    @Inject(CHECKOUTS) private readonly checkouts: CheckoutPort,
    @Inject(RECOMMENDATIONS) private readonly recommender: RecommendationPort,
    @Inject(SEARCH) readonly search: SearchPort,
  ) {}

  async cart(p: Principal): Promise<CartSnapshot> {
    const cart = await this.carts.defaultCart(p.id, p.token);
    if (!cart || cart.items.length === 0) {
      return {
        id: cart?.id ?? null,
        lines: [],
        subtotal: null,
        itemCount: 0,
        checkoutReady: false,
      };
    }
    const ids = [...new Set(cart.items.map((i) => i.productId))];
    const [products, stock] = await Promise.all([this.products.byIds(ids), this.stockOrEmpty(ids, p.token)]);
    const lines = cart.items.map((i) => toLine(i, products.get(i.productId), stock.get(i.productId)));
    const priced = lines.filter((l) => l.purchasable && l.lineTotal).map((l) => l.lineTotal as Money);
    return {
      id: cart.id,
      lines,
      subtotal: priced[0] ? sumMoney(priced, priced[0].currency) : null,
      itemCount: lines.reduce((n, l) => n + l.quantity, 0),
      checkoutReady: lines.length > 0 && lines.every((l) => l.purchasable),
    };
  }

  async addToCart(p: Principal, productId: string, quantity: number): Promise<CartSnapshot> {
    assertQuantity(quantity);
    const product = (await this.products.byIds([productId])).get(productId);
    if (!product?.active) throw DomainError.notFound(`product ${productId} not found`);
    const level = (await this.stockOrEmpty([productId], p.token)).get(productId);
    if (level && level.available < quantity) {
      throw DomainError.conflict(`only ${level.available} left in stock`, 'INSUFFICIENT_STOCK');
    }
    const cartId = await this.carts.ensureDefault(p.id, p.token);
    await this.carts.addItem(p.token, cartId, productId, quantity);
    return this.cart(p);
  }

  async updateItem(p: Principal, itemId: number, quantity: number): Promise<CartSnapshot> {
    if (quantity === 0) return this.removeItem(p, itemId);
    assertQuantity(quantity);
    const cartId = await this.requireCartId(p);
    await this.carts.updateItem(p.token, cartId, itemId, quantity);
    return this.cart(p);
  }

  async removeItem(p: Principal, itemId: number): Promise<CartSnapshot> {
    const cartId = await this.requireCartId(p);
    await this.carts.removeItem(p.token, cartId, itemId);
    return this.cart(p);
  }

  async clearCart(p: Principal): Promise<CartSnapshot> {
    const cart = await this.carts.defaultCart(p.id, p.token);
    if (cart && cart.items.length > 0) await this.carts.clear(p.token, cart.id);
    return this.cart(p);
  }

  async quotePromotion(p: Principal, code: string): Promise<DiscountQuote & { subtotal: Money; total: Money }> {
    const cart = await this.cart(p);
    if (cart.lines.length === 0) throw DomainError.invalid('cart is empty', 'CART_EMPTY');
    const subtotal = cart.subtotal;
    if (!subtotal) throw DomainError.conflict('no purchasable items in the cart', 'CART_NOT_PURCHASABLE');
    const q = await this.promotions.quote(code.trim().toUpperCase(), p.id, subtotal);
    const discount = q.valid && q.discount ? q.discount : null;
    const total = discount ? { ...subtotal, amountMinor: Math.max(0, subtotal.amountMinor - discount.amountMinor) } : subtotal;
    return { ...q, discount, subtotal, total };
  }

  /**
   * Đặt hàng một bước (mở phiên rồi đặt ngay). Giữ cho client cũ; web dùng openCheckout → updateCheckout →
   * placeCheckout để khách thấy phí ship, thuế và chọn hãng vận chuyển trước khi đặt.
   */
  async checkout(p: Principal, cmd: CheckoutCommand): Promise<CheckoutOutcome> {
    requireIdempotencyKey(cmd.idempotencyKey);
    requireReturnUrl(cmd);
    const opened = await this.openCheckout(p, {
      idempotencyKey: cmd.idempotencyKey,
      shippingAddressId: cmd.shippingAddressId ?? null,
      promotionCode: cmd.promotionCode ?? null,
      note: cmd.note ?? null,
    });
    const promotionCode = cmd.promotionCode?.trim().toUpperCase() || null;
    if (promotionCode && opened.session.status === 'OPEN' && opened.session.promotionError) {
      throw DomainError.invalid(`promotion ${promotionCode}: ${opened.session.promotionError}`, 'PROMOTION_INVALID');
    }
    return this.placeCheckout(p, opened.checkoutSessionId, cmd);
  }

  /**
   * Mở phiên checkout từ giỏ mặc định và địa chỉ giao (bỏ trống = mặc định), trả báo giá có phí ship, thuế và các
   * lựa chọn vận chuyển. Gửi lại cùng idempotencyKey trả đúng phiên cũ.
   */
  async openCheckout(p: Principal, cmd: OpenCheckoutCommand): Promise<CheckoutOutcome> {
    requireIdempotencyKey(cmd.idempotencyKey);
    const cart = await this.cart(p);
    if (cart.lines.length === 0) throw DomainError.invalid('cart is empty', 'CART_EMPTY');
    const blocked = cart.lines.filter((l) => !l.purchasable);
    if (blocked.length > 0) {
      throw DomainError.conflict(`some items cannot be purchased: ${blocked.map((l) => l.productId).join(', ')}`, 'CART_NOT_PURCHASABLE');
    }

    const currency = cart.subtotal?.currency;
    if (!currency) throw DomainError.conflict('cart has no priced items', 'CART_NOT_PURCHASABLE');
    const address = toOrderAddress(await this.addresses.shippingAddress(p.id, cmd.shippingAddressId));
    const promotionCode = cmd.promotionCode?.trim().toUpperCase() || null;

    const session = await this.checkouts.open(
      p.token,
      {
        items: cart.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        currency,
        promotionCode,
        shippingAddress: address,
        note: cmd.note?.slice(0, MAX_NOTE_LENGTH) ?? null,
      },
      `${cmd.idempotencyKey}-open`,
    );
    if (session.status === 'OPEN' && (session.unpricedProductIds ?? []).length > 0) {
      throw DomainError.conflict(`some items have no price: ${(session.unpricedProductIds ?? []).join(', ')}`, 'CART_NOT_PURCHASABLE');
    }
    return toOutcome(session);
  }

  /** Đổi địa chỉ, mã giảm giá, hãng vận chuyển hoặc ghi chú của phiên rồi báo giá lại. */
  async updateCheckout(p: Principal, sessionId: string, cmd: UpdateCheckoutCommand): Promise<CheckoutOutcome> {
    const hasShipping = cmd.carrier !== undefined || cmd.serviceCode !== undefined;
    if (hasShipping && (!cmd.carrier || !cmd.serviceCode)) {
      throw DomainError.invalid('carrier and serviceCode must be given together');
    }
    const address = cmd.shippingAddressId ? toOrderAddress(await this.addresses.shippingAddress(p.id, cmd.shippingAddressId)) : undefined;
    const promotionCode = cmd.promotionCode?.trim().toUpperCase() || undefined;
    const session = await this.checkouts.update(p.token, sessionId, {
      ...(promotionCode ? { promotionCode } : {}),
      ...(cmd.removePromotion ? { removePromotion: true } : {}),
      ...(address ? { shippingAddress: address } : {}),
      ...(cmd.carrier && cmd.serviceCode ? { shipping: { carrier: cmd.carrier, serviceCode: cmd.serviceCode } } : {}),
      ...(cmd.note !== undefined ? { note: cmd.note?.slice(0, MAX_NOTE_LENGTH) ?? null } : {}),
    });
    return toOutcome(session);
  }

  /**
   * Đặt đơn cho một phiên đã mở. checkout-service báo giá lại, so với expectedTotal (lệch → PRICE_CHANGED), trừ
   * store credit/điểm thưởng nếu có rồi chạy saga. Idempotent theo idempotencyKey.
   */
  async placeCheckout(p: Principal, sessionId: string, cmd: PlaceCheckoutCommand): Promise<CheckoutOutcome> {
    requireIdempotencyKey(cmd.idempotencyKey);
    requireReturnUrl(cmd);
    if (cmd.storeCredit != null && cmd.storeCredit < 0) throw DomainError.invalid('storeCredit must not be negative');
    if (cmd.loyaltyPoints != null && (!Number.isInteger(cmd.loyaltyPoints) || cmd.loyaltyPoints < 0)) {
      throw DomainError.invalid('loyaltyPoints must be a non-negative integer');
    }
    const placed = await this.checkouts.place(
      p.token,
      sessionId,
      {
        paymentMethod: cmd.paymentMethod,
        paymentToken: cmd.paymentToken ?? null,
        returnUrl: cmd.returnUrl ?? null,
        deviceId: cmd.deviceId ?? null,
        expectedTotal: cmd.expectedTotal ?? null,
        storeCredit: cmd.storeCredit || null,
        loyaltyPoints: cmd.loyaltyPoints || null,
      },
      cmd.idempotencyKey,
      cmd.clientIp,
    );
    return toOutcome(placed);
  }

  async checkoutSession(p: Principal, sessionId: string): Promise<CheckoutOutcome> {
    return toOutcome(await this.checkouts.get(p.token, sessionId));
  }

  async recommendationsFor(productId: string, kind: RecommendationKind, limit: number): Promise<Recommendation[]> {
    return this.recommender.forProduct(productId, kind, clampLimit(limit));
  }

  async trending(limit: number, categoryId?: string | null): Promise<Recommendation[]> {
    return this.recommender.trending(clampLimit(limit), categoryId);
  }

  async forYou(p: Principal | undefined, limit: number, sessionId?: string): Promise<Recommendation[]> {
    return this.recommender.forYou(clampLimit(limit), p?.token, p ? undefined : sessionId);
  }

  async trackView(p: Principal | undefined, productId: string, sessionId?: string): Promise<boolean> {
    if (!p && !sessionId) return false;
    await this.recommender.track('VIEW', productId, p?.token, p ? undefined : sessionId);
    return true;
  }

  private async stockOrEmpty(ids: readonly string[], token: string): Promise<Map<string, StockLevel>> {
    try {
      return await this.inventory.levels(ids, token);
    } catch {
      return new Map();
    }
  }

  private async requireCartId(p: Principal): Promise<number> {
    const cart = await this.carts.defaultCart(p.id, p.token);
    if (!cart) throw DomainError.notFound('cart not found');
    return cart.id;
  }
}

function requireIdempotencyKey(key: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(key)) throw DomainError.invalid('idempotencyKey must be 16-64 url-safe characters');
}

function requireReturnUrl(cmd: { paymentMethod: PaymentMethod; returnUrl?: string | null }) {
  if (REDIRECT_METHODS.has(cmd.paymentMethod) && !cmd.returnUrl) {
    throw DomainError.invalid(`returnUrl is required for ${cmd.paymentMethod}`);
  }
}

function clampLimit(n: number): number {
  return Math.min(Math.max(Math.trunc(n) || 1, 1), MAX_RECOMMENDATIONS);
}

function toOutcome(s: CheckoutSessionDto): CheckoutOutcome {
  const orderCode = s.orderCode ?? null;
  return {
    checkoutSessionId: s.id,
    status: s.status,
    orderId: s.orderId ?? null,
    orderCode,
    session: s,
    checkoutUrl: orderCode ? `/api/ecommerce/orders/${encodeURIComponent(orderCode)}/checkout` : null,
  };
}

function assertQuantity(q: number) {
  if (!Number.isInteger(q) || q < 1 || q > MAX_QUANTITY) {
    throw DomainError.invalid(`quantity must be an integer between 1 and ${MAX_QUANTITY}`);
  }
}

function toLine(item: { id: number; productId: string; quantity: number; addedAt: Date | null }, product: ProductSummary | undefined, stock: StockLevel | undefined): CartLineView {
  let issue: CartLineView['issue'] = null;
  if (!product?.active) issue = 'UNAVAILABLE';
  else if (stock && (stock.status === 'OUT_OF_STOCK' || stock.status === 'DISCONTINUED' || stock.available <= 0)) issue = 'OUT_OF_STOCK';
  else if (stock && stock.available < item.quantity) issue = 'INSUFFICIENT_STOCK';
  return {
    id: item.id,
    productId: item.productId,
    quantity: item.quantity,
    product,
    unitPrice: product?.price ?? null,
    lineTotal: product ? multiplyMoney(product.price, item.quantity) : null,
    purchasable: issue === null,
    issue,
    addedAt: item.addedAt,
  };
}

function toOrderAddress(a: {
  fullName: string;
  phoneNumber: string;
  addressLine: string;
  wardCode: string;
  districtCode: string;
  provinceCode: string;
  countryCode: string;
  postalCode: string;
}): OrderAddress {
  return {
    fullName: a.fullName,
    phone: a.phoneNumber,
    line1: a.addressLine,
    line2: null,
    ward: a.wardCode || null,
    district: a.districtCode || null,
    city: a.provinceCode || a.countryCode,
    country: a.countryCode,
    postalCode: a.postalCode || null,
  };
}
