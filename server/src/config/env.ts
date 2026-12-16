import dotenv from 'dotenv';
import { z } from 'zod';

// Load values from server/.env into process.env when running locally.
dotenv.config({ quiet: true });

/** Treat empty strings in `.env` (like `GOOGLE_CLIENT_ID=`) as `undefined`. */
const optionalNonEmpty = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().min(1).optional(),
);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
    MONGODB_TRANSACTIONS: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => (value === undefined ? undefined : value === 'true')),
    CLIENT_URL: z.string().default('http://localhost:3000'),

    // Better Auth core settings
    BETTER_AUTH_SECRET: z
      .string()
      .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters long'),
    BETTER_AUTH_URL: z.string().url('BETTER_AUTH_URL must be a valid URL').default('http://localhost:3000'),
    SESSION_EXPIRES_IN_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    COOKIE_DOMAIN: optionalNonEmpty,
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),

    // Google OAuth (both are needed to enable "Continue with Google")
    GOOGLE_CLIENT_ID: optionalNonEmpty,
    GOOGLE_CLIENT_SECRET: optionalNonEmpty,

    // File uploads
    CLOUDINARY_URL: optionalNonEmpty,
    MAX_UPLOAD_MB: z.coerce.number().min(0.1).max(4.4).default(4),

    // Used only by `npm run seed:admin`
    ADMIN_USERNAME: optionalNonEmpty,
    ADMIN_EMAIL: optionalNonEmpty,
    ADMIN_PASSWORD: optionalNonEmpty,

    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  })
  .superRefine((config, ctx) => {
    if (config.NODE_ENV === 'production' && !config.CLOUDINARY_URL) {
      ctx.addIssue({
        code: 'custom',
        path: ['CLOUDINARY_URL'],
        message: 'CLOUDINARY_URL is required in production (serverless hosts have no persistent disk)',
      });
    }

    const hasGoogleId = Boolean(config.GOOGLE_CLIENT_ID);
    const hasGoogleSecret = Boolean(config.GOOGLE_CLIENT_SECRET);
    if (hasGoogleId !== hasGoogleSecret) {
      ctx.addIssue({
        code: 'custom',
        path: [hasGoogleId ? 'GOOGLE_CLIENT_SECRET' : 'GOOGLE_CLIENT_ID'],
        message: 'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET together (or leave both empty)',
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment configuration:\n${details.join('\n')}`);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';

export const isGoogleOAuthEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);


export const supportsMongoTransactions =
  env.MONGODB_TRANSACTIONS ??
  (env.MONGODB_URI.startsWith('mongodb+srv://') || env.MONGODB_URI.includes('replicaSet='));

export const corsOrigins = env.CLIENT_URL.split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const trustedOrigins = Array.from(
  new Set([...corsOrigins, env.BETTER_AUTH_URL.replace(/\/$/, '')]),
);
