import { z } from 'zod';
import { LIMITS } from '../config/constants.js';
import { objectIdSchema, sizeSchema } from './common.js';

const quantity = z.coerce.number().int().min(1).max(LIMITS.maxItemQuantity);

export const addCartItemSchema = z.object({
  productId: objectIdSchema,
  size: sizeSchema,
  color: z.string().trim().toLowerCase().max(30).optional(),
  quantity: quantity.default(1),
});
export type AddCartItemInput = z.infer<typeof addCartItemSchema>;

export const updateCartItemSchema = z.object({ quantity });
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;

export const cartItemParamSchema = z.object({ itemId: objectIdSchema });
