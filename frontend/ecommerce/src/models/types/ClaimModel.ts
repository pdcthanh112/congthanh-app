import type { ClaimStatus, ClaimType } from '@/utils/constants/enum';

export type OrderClaim = {
  id: string;
  orderId: string;
  type: ClaimType;
  description: string;
  status: ClaimStatus;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OpenClaimInput = {
  orderId: string;
  type: ClaimType;
  description: string;
};
