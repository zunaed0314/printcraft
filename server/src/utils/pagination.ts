import type { FilterQuery, Model, PopulateOptions } from 'mongoose';
import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export function buildMeta(page: number, limit: number, total: number): PageMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 };
}

interface PaginateOptions {
  page: number;
  limit: number;
  sort?: Record<string, 1 | -1>;
  select?: string;
  populate?: PopulateOptions | PopulateOptions[];
}


export async function paginate<T>(
  model: Model<T>,
  filter: FilterQuery<T>,
  { page, limit, sort = { createdAt: -1 }, select, populate }: PaginateOptions,
): Promise<{ items: unknown[]; meta: PageMeta }> {
  const stableSort = { ...sort, _id: -1 as const };
  let query = model
    .find(filter)
    .sort(stableSort)
    .skip((page - 1) * limit)
    .limit(limit);
  if (select) query = query.select(select);
  if (populate) query = query.populate(populate as PopulateOptions);

  const [items, total] = await Promise.all([query.lean().exec(), model.countDocuments(filter).exec()]);
  return { items, meta: buildMeta(page, limit, total) };
}
