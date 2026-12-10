export type LoyaltyLot = {
  orderId: string;
  points: number;
  remaining: number;
  status: string;
  earnedAt: string;
  confirmAt: string | null;
  expiresAt: string | null;
};

export type LoyaltySummary = {
  tier: string;
  available: number;
  pending: number;
  availableValue: number;
  currency: string;
  lots: LoyaltyLot[];
};

export type StoredValueAccount = {
  id: string;
  /** STORE_CREDIT, GIFT_CARD... */
  kind: string;
  currency: string;
  balance: number;
  available: number;
  status: string;
};

export type StoredValueMovement = {
  accountId: string;
  type: string;
  amount: number;
  currency: string;
  reason: string | null;
  orderId: string | null;
  balanceAfter: number;
  at: string;
};

export type LoyaltyActivity = {
  kind: 'EARNED' | 'REDEEMED';
  orderId: string | null;
  points: number;
  status: string;
  at: string;
};

export type SavedPaymentMethod = {
  id: string;
  brand: string | null;
  last4: string | null;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
  token: string;
  createdAt: string;
};
