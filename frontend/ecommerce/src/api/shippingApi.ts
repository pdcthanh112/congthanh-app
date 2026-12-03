import axiosInstance from '@/config/axiosConfig';
import type { Shipment } from '@/models/types';

export const getShipmentForOrder = async (orderId: string): Promise<Shipment | null> => {
  try {
    const res = await axiosInstance.get<{ data: Shipment }>(`shipping/shipments/order/${encodeURIComponent(orderId)}`);
    return res.data.data;
  } catch (e) {
    if ((e as { response?: { status?: number } }).response?.status === 404) return null;
    throw e;
  }
};
