import type { ObjectId } from 'mongodb';

/** Document stored in the MongoDB `ratings` collection (one rating per user). */
export interface RatingDoc {
  _id: ObjectId;
  user: ObjectId;
  score: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}
