import type { ObjectId } from 'mongodb';
import type { Area, Role, SellerStatus } from '../config/constants.js';
import type { StoredFile } from './shared.js';

export interface SellerProfile {
  companyName: string;
  status: SellerStatus;
  document?: StoredFile;
  reviewedAt?: Date;
  reviewedBy?: ObjectId;
  rejectionReason?: string;
}


export interface UserDoc {
  _id: ObjectId;
  name: string;
  username: string;
  displayUsername?: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: Role;
  phone?: string;
  address?: string;
  area?: Area;
  seller?: SellerProfile;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
