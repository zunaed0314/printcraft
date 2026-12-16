import { Schema, model, type Types } from 'mongoose';
import {
  AREAS,
  ORDER_KINDS,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  SIZES,
  type Area,
  type OrderKind,
  type OrderStatus,
  type Size,
} from '../config/constants.js';
import { designLayerSchema, type IDesignLayer } from './Design.js';

export interface IOrderItem {
  product?: Types.ObjectId;
  name: string;
  image?: string;
  unitPrice: number;
  quantity: number;
  size: Size;
  color?: string;
}

export interface IStatusEvent {
  status: OrderStatus;
  at: Date;
  by?: Types.ObjectId;
  note?: string;
}

export interface IOrder {
  _id: Types.ObjectId;
  orderNumber: string;
  kind: OrderKind;
  customer: Types.ObjectId;
  seller?: Types.ObjectId;
  items: IOrderItem[];
  design?: Types.ObjectId;
  designSnapshot?: { color: string; size: Size; layers: IDesignLayer[] };
  totalPrice: number;
  status: OrderStatus;
  paymentMethod: (typeof PAYMENT_METHODS)[number];
  shipping: { phone: string; address: string; area: Area };
  note?: string;
  cancelReason?: string;
  confirmedAt?: Date;
  deliveredAt?: Date;
  statusHistory: IStatusEvent[];
  createdAt: Date;
  updatedAt: Date;
}

const itemSchema = new Schema<IOrderItem>({
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  name: { type: String, required: true },
  image: String,
  unitPrice: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  size: { type: String, enum: SIZES, required: true },
  color: String,
});

const eventSchema = new Schema<IStatusEvent>(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, maxlength: 300 },
  },
  { _id: false },
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    kind: { type: String, enum: ORDER_KINDS, required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: Schema.Types.ObjectId, ref: 'User' },
    items: { type: [itemSchema], validate: (v: unknown[]) => v.length > 0 },
    design: { type: Schema.Types.ObjectId, ref: 'Design' },
    designSnapshot: {
      type: new Schema(
        {
          color: String,
          size: { type: String, enum: SIZES },
          layers: { type: [designLayerSchema], default: [] },
        },
        { _id: false },
      ),
    },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', required: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'cod' },
    shipping: {
      phone: { type: String, required: true },
      address: { type: String, required: true },
      area: { type: String, enum: AREAS, required: true },
    },
    note: { type: String, maxlength: 300 },
    cancelReason: { type: String, maxlength: 300 },
    confirmedAt: Date,
    deliveredAt: Date,
    statusHistory: { type: [eventSchema], default: [] },
  },
  { timestamps: true },
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ customer: 1, status: 1, createdAt: -1 });
orderSchema.index({ seller: 1, status: 1, createdAt: -1 });
orderSchema.index({ kind: 1, status: 1, createdAt: -1 });

export const Order = model<IOrder>('Order', orderSchema);
