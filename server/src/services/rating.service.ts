import { Rating } from '../models/index.js';
import { paginate } from '../utils/pagination.js';
import type { UpsertRatingInput } from '../validators/rating.validators.js';

/** One rating per user; submitting again updates it. */
export async function upsertMyRating(userId: string, input: UpsertRatingInput) {
  return Rating.findOneAndUpdate(
    { user: userId },
    { $set: { score: input.score, comment: input.comment } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();
}

export const getMyRating = (userId: string) => Rating.findOne({ user: userId }).lean();

export async function getSummary() {
  const rows = await Rating.aggregate<{ _id: number; count: number }>([{ $group: { _id: '$score', count: { $sum: 1 } } }]);
  const distribution: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
  let total = 0;
  let sum = 0;
  for (const row of rows) {
    distribution[String(row._id)] = row.count;
    total += row.count;
    sum += row._id * row.count;
  }
  return { average: total ? Math.round((sum / total) * 10) / 10 : 0, count: total, distribution };
}

export const listRatings = (page: number, limit: number) =>
  paginate(Rating, {}, { page, limit, populate: { path: 'user', select: 'username role' } });
