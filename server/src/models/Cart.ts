import type { ObjectId } from 'mongodb';
import type { Size } from '../config/constants.js';

export interface CartItem {
  _id: ObjectId;
  product: ObjectId;
  size: Size;
  color?: string;
  quantity: number;
}

export interface CartDoc {
  _id: ObjectId;
  customer: ObjectId;
  items: CartItem[];
  createdAt: Date;
  updatedAt: Date;
}
