import type { RefundMethod, ReturnReason, ReturnStatus } from '@/utils/constants/enum';

export type ReturnLine = { productId: string; quantity: number; reason: ReturnReason; unitPrice: number | null };

export type ReturnRequest = {
  id: string;
  rmaCode: string;
  orderId: string;
  status: ReturnStatus;
  refundMethod: RefundMethod;
  currency: string | null;
  refundAmount: number | null;
  restockingFee: number | null;
  note: string | null;
  lines: ReturnLine[];
  createdAt: string;
  updatedAt: string;
};

export type OpenReturnInput = {
  orderId: string;
  lines: { productId: string; quantity: number; reason: ReturnReason }[];
  refundMethod: RefundMethod;
};

export type ReturnableLine = { productId: string; name: string; quantity: number };
