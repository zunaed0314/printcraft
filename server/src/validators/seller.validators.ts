import { z } from 'zod';
import { paginationSchema } from '../utils/pagination.js';
import { areaSchema } from './common.js';

export const listSellersQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(60).optional(),
  area: areaSchema.optional(),
});
export type ListSellersQuery = z.infer<typeof listSellersQuerySchema>;
