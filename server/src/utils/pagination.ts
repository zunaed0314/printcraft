import type { Collection, Document, Filter, Sort, WithId } from 'mongodb';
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
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

interface PaginateOptions {
  page: number;
  limit: number;
  sort?: Sort;
  projection?: Document;
}


export async function paginate<T extends Document>(
  collection: Collection<T>,
  filter: Filter<T>,
  { page, limit, sort = { createdAt: -1 }, projection }: PaginateOptions,
): Promise<{ items: WithId<T>[]; meta: PageMeta }> {
  const skip = (page - 1) * limit;
  const stableSort: Sort = { ...(sort as Record<string, 1 | -1>), _id: -1 };

  const [items, total] = await Promise.all([
    collection
      .find(filter, projection ? { projection } : undefined)
      .sort(stableSort)
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildMeta(page, limit, total),
  };
}
