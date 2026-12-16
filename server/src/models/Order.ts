import type { ObjectId } from 'mongodb';
import type { Area, OrderKind, OrderStatus, PAYMENT_METHODS, Size } from '../config/constants.js';
import type { DesignLayer } from './Design.js';

/** A purchased line item saved as a snapshot on the order. */
export interface OrderItem {
  product?: ObjectId;
  name: string;
  image?: string;
  unitPrice: number;
  quantity: number;
  size: Size;
  color?: string;
}

/** One entry in an order's audit timeline. */
export interface OrderStatusEvent {
  status: OrderStatus;
  at: Date;
  by?: ObjectId;
  note?: string;
}

/** Frozen copy of a custom design at the moment the customer ordered it. */
export interface DesignSnapshot {
  color: string;
  size: Size;
  layers: DesignLayer[];
}

/** Document stored in the MongoDB `orders` collection. */
export interface OrderDoc {
  _id: ObjectId;
  orderNumber: string;
  kind: OrderKind;
  customer: ObjectId;
  seller?: ObjectId;
  items: OrderItem[];
  design?: ObjectId;
  designSnapshot?: DesignSnapshot;
  totalPrice: number;
  status: OrderStatus;
  paymentMethod: (typeof PAYMENT_METHODS)[number];
  shipping: {
    phone: string;
    address: string;
    area: Area;
  };
  note?: string;
  cancelReason?: string;
  confirmedAt?: Date;
  deliveredAt?: Date;
  statusHistory: OrderStatusEvent[];
  createdAt: Date;
  updatedAt: Date;
}
