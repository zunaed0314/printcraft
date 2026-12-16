import { Schema, model, type Types } from 'mongoose';

export interface IRating {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  score: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ratingSchema = new Schema<IRating>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    score: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    comment: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

ratingSchema.index({ createdAt: -1 });

export const Rating = model<IRating>('Rating', ratingSchema);
