import { z } from 'zod';
import {
  addressSchema,
  areaSchema,
  emailSchema,
  passwordSchema,
  phoneSchema,
  usernameSchema,
} from './common.js';

/** Validation for seller applications submitted with a trade licence / ID document. */
export const registerSellerSchema = z.object({
  name: z.string().trim().min(2, 'Full name is too short').max(100).optional(),
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  companyName: z.string().trim().min(2, 'Company name is too short').max(80),
  phone: phoneSchema,
  address: addressSchema,
  area: areaSchema,
});
export type RegisterSellerInput = z.infer<typeof registerSellerSchema>;

/** Validation for updating seller-specific business details. */
export const updateSellerProfileSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is too short').max(80),
});
export type UpdateSellerProfileInput = z.infer<typeof updateSellerProfileSchema>;

/** Validation for OAuth users setting a password for the first time. */
export const setPasswordSchema = z.object({
  newPassword: passwordSchema,
});
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;
