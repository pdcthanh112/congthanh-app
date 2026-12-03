import axiosInstance from '@/config/axiosConfig';
import type { OpenReturnInput, ReturnRequest } from '@/models/types';

export const getMyReturns = async (): Promise<ReturnRequest[]> =>
  (await axiosInstance.get<ReturnRequest[]>('returns/mine')).data;

export const openReturn = async (input: OpenReturnInput): Promise<ReturnRequest> =>
  (await axiosInstance.post<ReturnRequest>('returns', input)).data;

export const cancelReturn = async (id: string): Promise<void> => {
  await axiosInstance.post(`returns/${encodeURIComponent(id)}/cancel`);
};
