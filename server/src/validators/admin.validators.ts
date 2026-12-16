import { z } from 'zod';
import { ROLES, SELLER_STATUSES } from '../config/constants.js';
import { paginationSchema } from '../utils/pagination.js';
import { booleanFromString } from './common.js';

export const listUsersQuerySchema = paginationSchema.extend({
  role: z.enum(ROLES).optional(),
  search: z.string().trim().max(60).optional(),
  isActive: booleanFromString.optional(),
});
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const setUserStatusSchema = z.object({ isActive: z.boolean() });

export const listSellerRequestsQuerySchema = paginationSchema.extend({
  status: z.enum(SELLER_STATUSES).default('pending'),
  search: z.string().trim().max(60).optional(),
});
export type ListSellerRequestsQuery = z.infer<typeof listSellerRequestsQuerySchema>;

export const reviewSellerSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    reason: z.string().trim().min(3).max(300).optional(),
  })
  .refine((v) => v.action !== 'reject' || !!v.reason, {
    path: ['reason'],
    message: 'A reason is required when rejecting an application',
  });
export type ReviewSellerInput = z.infer<typeof reviewSellerSchema>;
