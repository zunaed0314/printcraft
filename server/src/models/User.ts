import { Schema, model, type Types } from "mongoose";
import {
  AREAS,
  ROLES,
  SELLER_STATUSES,
  type Area,
  type Role,
  type SellerStatus,
} from "../config/constants.js";
import { storedFileSchema, type IStoredFile } from "./shared.js";

/** Extra business details stored only on seller accounts. */
export interface ISellerProfile {
  companyName: string;
  status: SellerStatus;
  document?: IStoredFile;
  reviewedAt?: Date;
  reviewedBy?: Types.ObjectId;
  rejectionReason?: string;
}

export interface IUser {
  _id: Types.ObjectId;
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
  seller?: ISellerProfile;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sellerProfileSchema = new Schema<ISellerProfile>(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    status: { type: String, enum: SELLER_STATUSES, default: "pending" },
    document: { type: storedFileSchema },
    reviewedAt: Date,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    rejectionReason: { type: String, maxlength: 300 },
  },
  { _id: false },
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    displayUsername: { type: String, trim: true, maxlength: 30 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
    },
    emailVerified: { type: Boolean, default: false },
    image: { type: String, default: null },
    role: { type: String, enum: ROLES, default: "customer", required: true },
    phone: { type: String, trim: true, maxlength: 20 },
    address: { type: String, trim: true, maxlength: 200 },
    area: { type: String, enum: AREAS },
    seller: { type: sellerProfileSchema },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
    collection: "users",
  },
);

userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ role: 1, "seller.status": 1, createdAt: -1 });
userSchema.index({ "seller.companyName": 1 });

export const User = model<IUser>("User", userSchema);
