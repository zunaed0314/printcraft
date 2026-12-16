import { Schema, model, type Types } from 'mongoose';
import { SIZES, type Size } from '../config/constants.js';

export interface ICartItem {
  _id: Types.ObjectId;
  product: Types.ObjectId;
  size: Size;
  color?: string;
  quantity: number;
}

export interface ICart {
  _id: Types.ObjectId;
  customer: Types.ObjectId;
  items: ICartItem[];
  createdAt: Date;
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  size: { type: String, enum: SIZES, required: true },
  color: { type: String, trim: true, lowercase: true, maxlength: 30 },
  quantity: { type: Number, required: true, min: 1, max: 20, validate: Number.isInteger },
});

const cartSchema = new Schema<ICart>(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true },
);

cartSchema.index({ 'items.product': 1 });

export const Cart = model<ICart>('Cart', cartSchema);
