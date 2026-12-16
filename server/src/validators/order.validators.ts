import { z } from 'zod';
import { LIMITS, ORDER_KINDS, ORDER_STATUSES } from '../config/constants.js';
import { paginationSchema } from '../utils/pagination.js';
import { objectIdSchema, shippingSchema } from './common.js';

export const checkoutSchema = z.object({
  shipping: shippingSchema.optional(),
  note: z.string().trim().max(300).optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const customOrderSchema = z.object({
  designId: objectIdSchema,
  quantity: z.coerce.number().int().min(1).max(LIMITS.maxCustomQuantity),
  shipping: shippingSchema.optional(),
  note: z.string().trim().max(300).optional(),
});
export type CustomOrderInput = z.infer<typeof customOrderSchema>;

export const listOrdersQuerySchema = paginationSchema.extend({
  status: z.enum(ORDER_STATUSES).optional(),
  kind: z.enum(ORDER_KINDS).optional(),
  search: z.string().trim().max(60).optional(),
});
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

export const updateOrderStatusSchema = z.object({
  status: z.enum(['confirmed', 'delivered', 'cancelled']),
  reason: z.string().trim().min(3, 'Please give a short reason').max(300).optional(),
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
