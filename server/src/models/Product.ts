import { Schema, model, type Types } from 'mongoose';
import { LIMITS, SIZES, type Size } from '../config/constants.js';
import { storedFileSchema, type IStoredFile } from './shared.js';

export interface IProduct {
  _id: Types.ObjectId;
  seller: Types.ObjectId;
  name: string;
  description?: string;
  price: number;
  colors: string[];
  sizes: Size[];
  image: IStoredFile;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500 },
    price: { type: Number, required: true, min: 1, max: LIMITS.maxPrice, validate: Number.isInteger },
    colors: { type: [String], default: [] },
    sizes: { type: [{ type: String, enum: SIZES }], default: [] },
    image: { type: storedFileSchema, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, price: 1 });
productSchema.index({ seller: 1, createdAt: -1 });
productSchema.index({ seller: 1, isActive: 1, price: 1 });

export const Product = model<IProduct>('Product', productSchema);
