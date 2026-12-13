import { isoToLocalInput, localInputToIso } from '../core/format';

export const PROMOTION_TYPES = [
  'DISCOUNT',
  'VOUCHER',
  'SALE',
  'FLASH_SALE',
  'FREE_SHIPPING',
  'FIRST_PURCHASE_DISCOUNT',
  'REFERRAL_DISCOUNT',
  'SEASONAL_PROMOTION',
  'BUY_ONE_GET_ONE',
  'BUNDLE_DEAL',
  'LOYALTY_PROGRAM',
  'CASHBACK',
] as const;
export type PromotionType = (typeof PROMOTION_TYPES)[number];

export const DISCOUNT_KINDS = ['PERCENTAGE', 'FIXED_AMOUNT'] as const;
export type DiscountKind = (typeof DISCOUNT_KINDS)[number];

/** PromotionView của promotion-service; số tiền là BigDecimal (JSON number) kèm currency. */
export interface Promotion {
  id: number;
  code: string;
  type: PromotionType;
  discountKind: DiscountKind;
  discountValue: number;
  currency: string;
  minSubtotal: number | null;
  maxDiscount: number | null;
  usageLimit: number;
  perCustomerLimit: number;
  usedCount: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  description: string | null;
}

/** Một trang danh sách mã (GET /promotions không có `code`); sắp xếp mã mới trước. */
export interface PromotionPage {
  items: Promotion[];
  total: number;
  page: number;
  size: number;
}

export interface PromotionRequest {
  code: string;
  type: PromotionType;
  discountKind: DiscountKind;
  discountValue: string;
  currency: string;
  minSubtotal: string | null;
  maxDiscount: string | null;
  usageLimit: number;
  perCustomerLimit: number;
  startsAt: string | null;
  endsAt: string | null;
  description: string | null;
}

export interface PromotionDraft {
  id: number | null;
  code: string;
  type: PromotionType;
  discountKind: DiscountKind;
  discountValue: string;
  currency: string;
  minSubtotal: string;
  maxDiscount: string;
  usageLimit: number;
  perCustomerLimit: number;
  startsAt: string;
  endsAt: string;
  description: string;
}

export function emptyPromotionDraft(): PromotionDraft {
  return {
    id: null,
    code: '',
    type: 'VOUCHER',
    discountKind: 'PERCENTAGE',
    discountValue: '',
    currency: '',
    minSubtotal: '',
    maxDiscount: '',
    usageLimit: 0,
    perCustomerLimit: 1,
    startsAt: '',
    endsAt: '',
    description: '',
  };
}

export function toPromotionDraft(p: Promotion): PromotionDraft {
  const text = (n: number | null) => (n === null || n === undefined ? '' : String(n));
  return {
    id: p.id,
    code: p.code,
    type: p.type,
    discountKind: p.discountKind,
    discountValue: String(p.discountValue),
    currency: p.currency,
    minSubtotal: text(p.minSubtotal),
    maxDiscount: text(p.maxDiscount),
    usageLimit: p.usageLimit,
    perCustomerLimit: p.perCustomerLimit,
    startsAt: isoToLocalInput(p.startsAt),
    endsAt: isoToLocalInput(p.endsAt),
    description: p.description ?? '',
  };
}

const DECIMAL = /^\d+(\.\d{1,4})?$/;

/** Lỗi của form (rỗng = hợp lệ). Currency bắt buộc với mọi loại giảm giá (ADR 0029). */
export function validatePromotionDraft(d: PromotionDraft): string[] {
  const errors: string[] = [];
  if (!d.code.trim()) errors.push('Code is required.');
  if (!DECIMAL.test(d.discountValue.trim()) || Number(d.discountValue) <= 0) errors.push('Discount value must be positive.');
  if (d.discountKind === 'PERCENTAGE' && Number(d.discountValue) > 100) errors.push('Percentage discount cannot exceed 100.');
  if (!/^[A-Za-z]{3}$/.test(d.currency.trim())) errors.push('A 3-letter currency is required (e.g. VND).');
  if (d.minSubtotal.trim() && !DECIMAL.test(d.minSubtotal.trim())) errors.push('Minimum subtotal must be a non-negative number.');
  if (d.maxDiscount.trim() && !DECIMAL.test(d.maxDiscount.trim())) errors.push('Maximum discount must be a non-negative number.');
  if (d.startsAt && d.endsAt && d.startsAt >= d.endsAt) errors.push('End time must be after start time.');
  return errors;
}

export function toPromotionRequest(d: PromotionDraft): PromotionRequest {
  return {
    code: d.code.trim().toUpperCase(),
    type: d.type,
    discountKind: d.discountKind,
    discountValue: d.discountValue.trim(),
    currency: d.currency.trim().toUpperCase(),
    minSubtotal: d.minSubtotal.trim() || null,
    maxDiscount: d.maxDiscount.trim() || null,
    usageLimit: Number(d.usageLimit) || 0,
    perCustomerLimit: Number(d.perCustomerLimit) || 0,
    startsAt: localInputToIso(d.startsAt),
    endsAt: localInputToIso(d.endsAt),
    description: d.description.trim() || null,
  };
}
