import { z } from 'zod';
import { LIMITS, SIZES } from '../config/constants.js';
import { paginationSchema } from '../utils/pagination.js';
import { arrayFromInput, booleanFromString, objectIdSchema, sizeSchema } from './common.js';

const colorValue = z.string().trim().toLowerCase().min(1).max(30);

const priceSchema = z.coerce.number().int('Price must be a whole number').min(1).max(LIMITS.maxPrice);

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  description: z.string().trim().max(500).optional(),
  price: priceSchema,
  colors: arrayFromInput(colorValue, LIMITS.maxProductColors),
  sizes: arrayFromInput(z.enum(SIZES), SIZES.length),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  price: priceSchema.optional(),
  colors: arrayFromInput(colorValue, LIMITS.maxProductColors).optional(),
  sizes: arrayFromInput(z.enum(SIZES), SIZES.length).optional(),
  isActive: booleanFromString.optional(),
});
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const productSortSchema = z.enum(['newest', 'oldest', 'price_asc', 'price_desc']);

const filterShape = {
  search: z.string().trim().max(60).optional(),
  color: colorValue.optional(),
  size: sizeSchema.optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: productSortSchema.default('newest'),
};

export const listProductsQuerySchema = paginationSchema.extend({
  ...filterShape,
  seller: objectIdSchema.optional(),
});
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

export const listMyProductsQuerySchema = paginationSchema.extend({
  ...filterShape,
  isActive: booleanFromString.optional(),
});
export type ListMyProductsQuery = z.infer<typeof listMyProductsQuerySchema>;
