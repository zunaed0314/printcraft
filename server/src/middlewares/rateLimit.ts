import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/appError.js';

const common = {
  standardHeaders: 'draft-7' as const,
  legacyHeaders: false,
  handler: (_req: unknown, _res: unknown, next: (err: unknown) => void) => next(AppError.tooMany()),
};

export const globalLimiter = rateLimit({ ...common, windowMs: 15 * 60 * 1000, limit: 600 });

export const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
});

export const registerLimiter = rateLimit({ ...common, windowMs: 60 * 60 * 1000, limit: 15 });

export const uploadLimiter = rateLimit({ ...common, windowMs: 15 * 60 * 1000, limit: 60 });
