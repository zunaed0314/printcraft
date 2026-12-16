import { z } from 'zod';
import { REPORT_STATUSES } from '../config/constants.js';
import { paginationSchema } from '../utils/pagination.js';

export const createReportSchema = z.object({
  title: z.string().trim().min(3, 'Topic is too short').max(120),
  description: z.string().trim().min(10, 'Please describe the problem in a bit more detail').max(2000),
});
export type CreateReportInput = z.infer<typeof createReportSchema>;

export const listReportsQuerySchema = paginationSchema.extend({
  status: z.enum(REPORT_STATUSES).optional(),
  authorRole: z.enum(['customer', 'seller']).optional(),
});
export type ListReportsQuery = z.infer<typeof listReportsQuerySchema>;

export const updateReportSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  adminNote: z.string().trim().max(500).optional(),
});
export type UpdateReportInput = z.infer<typeof updateReportSchema>;
