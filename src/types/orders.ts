import type { PaymentMethod, TrackingStage } from '../utils/orders';

export type EmailDispatchStatus = 'sent' | 'saved_in_app';

export interface SavedAddress {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemRecord {
  id: number;
  productId: string;
  productName: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface OrderRecord {
  id: number;
  reference: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  paymentMethod: PaymentMethod | string;
  status: string;
  trackingNumber: string;
  trackingStage: TrackingStage;
  estimatedDelivery: string;
  emailStatus: EmailDispatchStatus;
  emailSentAt: string | null;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  createdAt: string;
  items: OrderItemRecord[];
}
