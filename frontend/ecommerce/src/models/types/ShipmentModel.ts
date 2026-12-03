import type { ShipmentStatus } from '@/utils/constants/enum';

export type ShipmentEvent = { status: ShipmentStatus; note?: string; location?: string; occurredAt: string };

export type Shipment = {
  id: string;
  orderId: string;
  carrier: string;
  serviceCode: string;
  trackingNumber?: string;
  status: ShipmentStatus;
  createdAt: string;
  updatedAt: string;
  events?: ShipmentEvent[];
};
