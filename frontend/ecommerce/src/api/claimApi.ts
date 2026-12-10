import axiosInstance from '@/config/axiosConfig';
import type { OpenClaimInput, OrderClaim } from '@/models/types';

/** Khách mở khiếu nại cho đơn của mình; mỗi đơn chỉ có một khiếu nại đang mở. */
export const openClaim = async (input: OpenClaimInput): Promise<OrderClaim> => (await axiosInstance.post<OrderClaim>('disputes/claims', input)).data;

export const getMyClaims = async (limit = 50): Promise<OrderClaim[]> => (await axiosInstance.get<OrderClaim[]>('disputes/claims/mine', { params: { limit } })).data;
