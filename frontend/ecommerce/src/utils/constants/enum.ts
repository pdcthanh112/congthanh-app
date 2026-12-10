import type { PaymentMethod, ProductSort, ReviewSort } from '@/graphql/types';

export enum StateStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum ResponseStatus {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
}

export enum StatusName {
  APPROVED = 'APPROVED',
  PENDING = 'PENDING',
  REJECTED = 'REJECTED',
  CANCELED = 'CANCELED',
}

export enum GENDER {
  MALE,
  FEMALE,
  OTHER,
}

export type CardType = 'visa' | 'mastercard' | 'amex' | 'discover' | 'jcb' | 'unionpay' | 'unknown';

export enum OrderStatus {
  PLACED = 'PLACED',
  PREPARING = 'PREPARING',
  SHIPPING = 'SHIPPING',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  RETURNED = 'RETURNED',
  FAILED = 'FAILED',
  COMPLETED = 'COMPLETED',
}

export const SHIPMENT_STATUSES = ['PENDING', 'LABEL_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED', 'CANCELLED'] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const CLAIM_TYPES = ['NOT_RECEIVED', 'DAMAGED', 'WRONG_ITEM', 'NOT_AS_DESCRIBED', 'OTHER'] as const;
export type ClaimType = (typeof CLAIM_TYPES)[number];

export const CLAIM_STATUSES = ['OPEN', 'RESOLVED', 'REJECTED'] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

export const SUBSCRIPTION_INTERVAL_DAYS = [7, 14, 30, 60] as const;

export const RETURN_REASONS = ['DAMAGED', 'WRONG_ITEM', 'NOT_AS_DESCRIBED', 'NO_LONGER_NEEDED', 'OTHER'] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];

export const REFUND_METHODS = ['ORIGINAL_PAYMENT', 'STORE_CREDIT'] as const;
export type RefundMethod = (typeof REFUND_METHODS)[number];

export const RETURN_STATUSES = ['REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED', 'REFUND_PENDING', 'REFUNDED', 'REFUND_FAILED', 'CANCELLED'] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

export const SUBSCRIPTION_STATUSES = ['ACTIVE', 'PAUSED', 'PAST_DUE', 'CANCELLED'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const SUBSCRIPTION_ACTIONS = ['skip', 'pause', 'resume', 'cancel'] as const;
export type SubscriptionAction = (typeof SUBSCRIPTION_ACTIONS)[number];

export const PRODUCT_SORTS = ['RELEVANCE', 'NEWEST', 'PRICE_ASC', 'PRICE_DESC', 'DISCOUNT'] as const satisfies readonly ProductSort[];

export const REVIEW_SORTS = ['HELPFUL', 'NEWEST', 'RATING_HIGH', 'RATING_LOW'] as const satisfies readonly ReviewSort[];

export const CHECKOUT_PAYMENT_OPTIONS = ['STRIPE', 'PAYPAL'] as const;
export type CheckoutPaymentOption = (typeof CHECKOUT_PAYMENT_OPTIONS)[number];

export const STRIPE_PAYMENT_METHODS: Record<string, PaymentMethod> = {
  card: 'CARD',
  apple_pay: 'APPLE_PAY',
  google_pay: 'GOOGLE_PAY',
  klarna: 'KLARNA',
  affirm: 'AFFIRM',
  afterpay_clearpay: 'AFTERPAY',
};

export const SPENDABLE_STORED_VALUE_KINDS = ['STORE_CREDIT', 'GIFT_CARD'] as const;

export const MEDIA_PURPOSES = ['REVIEW', 'AVATAR', 'CHAT'] as const;
export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

export const REVIEW_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm'] as const;

export const DEAL_TYPES = ['FLASH_SALE', 'SALE'] as const;
export type DealType = (typeof DEAL_TYPES)[number];

export const CONSENT_PURPOSES = ['SALE_SHARING', 'TARGETED_ADS', 'MARKETING_EMAIL', 'MARKETING_SMS', 'ANALYTICS'] as const;
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export const CONSENT_SOURCES = ['BANNER', 'SETTINGS'] as const;
export type ConsentSource = (typeof CONSENT_SOURCES)[number];

export const COOKIE_CONSENT_PURPOSES = ['ANALYTICS', 'TARGETED_ADS'] as const satisfies readonly ConsentPurpose[];

export const PRIVACY_REQUEST_TYPES = ['ACCESS', 'DELETE'] as const;
export type PrivacyRequestType = (typeof PRIVACY_REQUEST_TYPES)[number] | 'OPT_OUT';
