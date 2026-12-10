export type Voucher = {
  id: string;
  code: string;
  type: 'Discount' | 'Promotion';
  value: number;
  usageLimit: number;
  description: string;
  startDate: Date;
  endDate: Date;
  status: string;
};

export type Promotion = {
  id: string;
  code: string;
  /** DISCOUNT, SALE, VOUCHER, FLASH_SALE, FREE_SHIPPING… */
  type: string;
  discountKind: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number | null;
  currency: string | null;
  minSubtotal: number | null;
  maxDiscount: number | null;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  description: string | null;
};

export type PromotionPage = { items: Promotion[]; total: number; page: number; size: number };
