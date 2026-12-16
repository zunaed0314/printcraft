import { z } from 'zod';

export const AREAS = [
  'Barishal',
  'Chattagram',
  'Dhaka',
  'Khulna',
  'Mymensingh',
  'Rajshahi',
  'Rangpur',
  'Sylhet',
] as const;

export const SIZES = ['S', 'M', 'L', 'XL', 'XXL', '3XL'] as const;

export const nameField = z
  .string()
  .trim()
  .min(2, 'Enter at least 2 characters')
  .max(100, 'Name is too long');

export const usernameField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.-]{3,30}$/, '3-30 characters: letters, numbers, dot, dash or underscore');

export const emailField = z.string().trim().toLowerCase().email('Enter a valid email');

export const passwordField = z
  .string()
  .min(8, 'At least 8 characters')
  .max(72, 'At most 72 characters')
  .regex(/[A-Za-z]/, 'Must contain a letter')
  .regex(/[0-9]/, 'Must contain a number');

export const phoneField = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number');

export const addressField = z.string().trim().min(5, 'Address is too short').max(200);

export const areaField = z.enum(AREAS, { message: 'Select your area' });
