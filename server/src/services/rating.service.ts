import { ObjectId } from 'mongodb';
import { findUsersByIds, ratingsCollection, toObjectId } from '../db/collections.js';
import { paginate } from '../utils/pagination.js';
import type { UpsertRatingInput } from '../validators/rating.validators.js';

/** One rating per user; submitting again updates their existing rating. */
export async function upsertMyRating(userId: string, input: UpsertRatingInput) {
  const userObjectId = toObjectId(userId);
  const now = new Date();

  return ratingsCollection().findOneAndUpdate(
    { user: userObjectId },
    {
      $set: {
        score: input.score,
        comment: input.comment,
        updatedAt: now,
      },
      $setOnInsert: {
        _id: new ObjectId(),
        user: userObjectId,
        createdAt: now,
      },
    },
    { upsert: true, returnDocument: 'after' },
  );
}

export async function getMyRating(userId: string) {
  return ratingsCollection().findOne({ user: toObjectId(userId) });
}

export async function getSummary() {
  const rows = await ratingsCollection()
    .aggregate<{ _id: number; count: number }>([
      { $group: { _id: '$score', count: { $sum: 1 } } },
    ])
    .toArray();

  const distribution: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
  let totalCount = 0;
  let scoreSum = 0;

  for (const row of rows) {
    distribution[String(row._id)] = row.count;
    totalCount += row.count;
    scoreSum += row._id * row.count;
  }

  const average = totalCount > 0 ? Math.round((scoreSum / totalCount) * 10) / 10 : 0;
  return { average, count: totalCount, distribution };
}

export async function listRatings(page: number, limit: number) {
  const { items: ratings, meta } = await paginate(ratingsCollection(), {}, { page, limit });

  const usersById = await findUsersByIds(
    ratings.map((rating) => rating.user),
    { username: 1, role: 1 },
  );

  const items = ratings.map((rating) => ({
    ...rating,
    user: usersById.get(rating.user.toString()) ?? null,
  }));

  return { items, meta };
}
