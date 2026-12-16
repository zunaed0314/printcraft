import { Schema, model, type Types } from 'mongoose';
import { REPORT_STATUSES, type ReportStatus } from '../config/constants.js';

export interface IReport {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  authorRole: 'customer' | 'seller';
  title: string;
  description: string;
  status: ReportStatus;
  adminNote?: string;
  resolvedAt?: Date;
  resolvedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorRole: { type: String, enum: ['customer', 'seller'], required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    status: { type: String, enum: REPORT_STATUSES, default: 'open' },
    adminNote: { type: String, maxlength: 500 },
    resolvedAt: Date,
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ author: 1, createdAt: -1 });

export const Report = model<IReport>('Report', reportSchema);
