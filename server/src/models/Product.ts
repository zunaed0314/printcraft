import type { ObjectId } from 'mongodb';
import type { Size } from '../config/constants.js';
import type { StoredFile } from './shared.js';

/** Document stored in the MongoDB `products` collection. */
export interface ProductDoc {
  _id: ObjectId;
  seller: ObjectId;
  name: string;
  description?: string;
  price: number;
  colors: string[];
  sizes: Size[];
  image: StoredFile;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
