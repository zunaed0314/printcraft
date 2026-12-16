import type { ObjectId } from 'mongodb';
import type { ReportStatus } from '../config/constants.js';

/** Document stored in the MongoDB `reports` collection. */
export interface ReportDoc {
  _id: ObjectId;
  author: ObjectId;
  authorRole: 'customer' | 'seller';
  title: string;
  description: string;
  status: ReportStatus;
  adminNote?: string;
  resolvedAt?: Date;
  resolvedBy?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
