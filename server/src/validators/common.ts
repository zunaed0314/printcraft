import { z } from 'zod';
import { AREAS, SIZES } from '../config/constants.js';

export const objectIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');
export const idParamSchema = z.object({ id: objectIdSchema });

export const areaSchema = z.enum(AREAS);
export const sizeSchema = z.enum(SIZES);

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number');

export const addressSchema = z.string().trim().min(5, 'Address is too short').max(200);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.-]{3,30}$/, 'Username must be 3-30 characters: letters, numbers, dot, dash or underscore');

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email').max(120);

/** bcrypt only hashes the first 72 bytes, so cap the length instead of silently truncating. */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const shippingSchema = z.object({
  phone: phoneSchema,
  address: addressSchema,
  area: areaSchema,
});

export const booleanFromString = z.preprocess((v) => {
  if (v === 'true' || v === true) return true;
  if (v === 'false' || v === false) return false;
  return v;
}, z.boolean());

/** Accepts `a,b`, `["a","b"]` (JSON), repeated multipart fields, or a real array. */
export const arrayFromInput = <T extends z.ZodTypeAny>(inner: T, max = 12) =>
  z.preprocess((v) => {
    if (v === undefined || v === null || v === '') return undefined;
    if (Array.isArray(v)) return v;
    if (typeof v === 'string') {
      const trimmed = v.trim();
      if (trimmed.startsWith('[')) {
        try {
          return JSON.parse(trimmed);
        } catch {
          return v;
        }
      }
      return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return v;
  }, z.array(inner).min(1, 'Select at least one').max(max));
