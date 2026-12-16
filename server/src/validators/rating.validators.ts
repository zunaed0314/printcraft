import { z } from 'zod';
import { paginationSchema } from '../utils/pagination.js';

export const upsertRatingSchema = z.object({
  score: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});
export type UpsertRatingInput = z.infer<typeof upsertRatingSchema>;

export const listRatingsQuerySchema = paginationSchema;
