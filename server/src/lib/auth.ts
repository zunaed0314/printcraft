import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { username } from 'better-auth/plugins';
import { ObjectId } from 'mongodb';
import {
  env,
  isGoogleOAuthEnabled,
  isProd,
  isTest,
  supportsMongoTransactions,
  trustedOrigins,
} from '../config/env.js';
import {
  accountsCollection,
  sessionsCollection,
  toIdVariants,
  usersCollection,
} from '../db/collections.js';
import { getClient, getDb, isDbConnected } from '../db/connection.js';
import { logger } from '../utils/logger.js';
import {
  addressSchema,
  areaSchema,
  phoneSchema,
  usernameSchema,
} from '../validators/common.js';

const SECONDS_PER_DAY = 24 * 60 * 60;


async function generateUniqueUsername(email?: string, name?: string): Promise<string> {
  const rawSeed = (email?.split('@')[0] ?? name ?? 'user')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 22);

  const baseUsername = rawSeed.length >= 3 ? rawSeed : `user_${rawSeed || 'pc'}`;

  if (!isDbConnected()) return baseUsername;

  const users = usersCollection();
  const existing = await users.findOne({ username: baseUsername }, { projection: { _id: 1 } });
  if (!existing) return baseUsername;

  for (let attempt = 0; attempt < 10; attempt++) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${baseUsername.slice(0, 24)}_${suffix}`;
    const clash = await users.findOne({ username: candidate }, { projection: { _id: 1 } });
    if (!clash) return candidate;
  }

  return `user_${Date.now().toString(36)}`;
}


function validateProfileFields(data: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = { ...data };

  if (typeof cleaned.email === 'string') {
    cleaned.email = cleaned.email.trim().toLowerCase();
  }

  if (typeof cleaned.name === 'string') {
    const trimmedName = cleaned.name.trim();
    if (trimmedName.length < 1 || trimmedName.length > 100) {
      throw new APIError('UNPROCESSABLE_ENTITY', {
        message: 'Name must be between 1 and 100 characters',
      });
    }
    cleaned.name = trimmedName;
  }

  if (typeof cleaned.username === 'string' && cleaned.username.trim() !== '') {
    const parsed = usernameSchema.safeParse(cleaned.username);
    if (!parsed.success) {
      throw new APIError('UNPROCESSABLE_ENTITY', {
        message: parsed.error.issues[0]?.message ?? 'Invalid username',
      });
    }
    cleaned.username = parsed.data;
  }

  if (cleaned.phone !== undefined && cleaned.phone !== null) {
    if (cleaned.phone === '') {
      cleaned.phone = undefined;
    } else {
      const parsed = phoneSchema.safeParse(cleaned.phone);
      if (!parsed.success) {
        throw new APIError('UNPROCESSABLE_ENTITY', {
          message: parsed.error.issues[0]?.message ?? 'Enter a valid phone number',
        });
      }
      cleaned.phone = parsed.data;
    }
  }

  if (cleaned.area !== undefined && cleaned.area !== null) {
    if (cleaned.area === '') {
      cleaned.area = undefined;
    } else {
      const parsed = areaSchema.safeParse(cleaned.area);
      if (!parsed.success) {
        throw new APIError('UNPROCESSABLE_ENTITY', {
          message: 'Select a valid delivery area',
        });
      }
      cleaned.area = parsed.data;
    }
  }

  if (cleaned.address !== undefined && cleaned.address !== null) {
    if (cleaned.address === '') {
      cleaned.address = undefined;
    } else {
      const parsed = addressSchema.safeParse(cleaned.address);
      if (!parsed.success) {
        throw new APIError('UNPROCESSABLE_ENTITY', {
          message: parsed.error.issues[0]?.message ?? 'Address is too short',
        });
      }
      cleaned.address = parsed.data;
    }
  }

  return cleaned;
}


async function assertAccountCanSignIn(userId: string): Promise<void> {
  if (!isDbConnected()) return;

  const filter = ObjectId.isValid(userId)
    ? { _id: new ObjectId(userId) }
    : { _id: userId as unknown as ObjectId };

  const user = await usersCollection().findOne(filter, {
    projection: { isActive: 1, role: 1, seller: 1 },
  });

  if (!user) return;

  if (user.isActive === false) {
    throw new APIError('FORBIDDEN', {
      code: 'ACCOUNT_DISABLED',
      message: 'This account has been disabled.',
    });
  }

  if (user.role === 'seller') {
    const sellerStatus = user.seller?.status;

    if (sellerStatus === 'pending') {
      throw new APIError('FORBIDDEN', {
        code: 'SELLER_PENDING',
        message: 'Your seller application is still waiting for admin approval.',
      });
    }

    if (sellerStatus === 'rejected') {
      const reasonText = user.seller?.rejectionReason
        ? ` Reason: ${user.seller.rejectionReason}`
        : '';
      throw new APIError('FORBIDDEN', {
        code: 'SELLER_REJECTED',
        message: `Your seller application was rejected.${reasonText}`,
      });
    }
  }

  // Record last login time (best-effort, never blocks login).
  await usersCollection()
    .updateOne(filter, { $set: { lastLoginAt: new Date() } })
    .catch(() => undefined);
}


function buildAuthInstance() {
  const db = getDb();
  const client = getClient();

  if (!isGoogleOAuthEnabled && !isTest) {
    logger.info('Google OAuth is disabled (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable)');
  }

  return betterAuth({
    appName: 'PrintCraft',
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: '/api/auth',
    trustedOrigins,

    // Native MongoDB adapter with plural collection names (`users`, `sessions`, `accounts`).
    database: mongodbAdapter(db, {
      usePlural: true,
      ...(supportsMongoTransactions ? { client, transaction: true } : { transaction: false }),
    }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 72,
      autoSignIn: true,
    },

    ...(isGoogleOAuthEnabled
      ? {
          socialProviders: {
            google: {
              clientId: env.GOOGLE_CLIENT_ID!,
              clientSecret: env.GOOGLE_CLIENT_SECRET!,
              prompt: 'select_account',
            },
          },
        }
      : {}),

    // Allow users who signed up with email/password to safely link Google later.
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
      },
    },

    // Database-backed sessions (disabling cookie cache ensures admin bans apply immediately).
    session: {
      expiresIn: env.SESSION_EXPIRES_IN_DAYS * SECONDS_PER_DAY,
      updateAge: SECONDS_PER_DAY,
      cookieCache: { enabled: false },
    },

    rateLimit: {
      enabled: !isTest,
      window: 60,
      max: 60,
      customRules: {
        '/sign-in/*': { window: 60, max: 15 },
        '/sign-up/*': { window: 60, max: 15 },
        '/change-password': { window: 60, max: 5 },
      },
    },

    
    user: {
      changeEmail: {
        enabled: true,
        updateEmailWithoutVerification: true,
      },
      additionalFields: {
        role: { type: 'string', required: false, defaultValue: 'customer', input: false },
        isActive: { type: 'boolean', required: false, defaultValue: true, input: false },
        phone: { type: 'string', required: false, input: true },
        address: { type: 'string', required: false, input: true },
        area: { type: 'string', required: false, input: true },
      },
    },

    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 30,
        usernameValidator: (value) => /^[a-zA-Z0-9_.-]{3,30}$/.test(value),
      }),
    ],

    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const validated = validateProfileFields(user as Record<string, unknown>);
            const resolvedUsername =
              typeof validated.username === 'string' && validated.username.length >= 3
                ? validated.username
                : await generateUniqueUsername(
                    validated.email as string | undefined,
                    validated.name as string | undefined,
                  );

            return {
              data: {
                ...validated,
                name: (validated.name as string | undefined) || resolvedUsername,
                username: resolvedUsername,
                displayUsername: (validated.displayUsername as string | undefined) || resolvedUsername,
                role: 'customer',
                isActive: true,
              },
            };
          },
        },
        update: {
          before: async (data) => {
            const validated = validateProfileFields(data as Record<string, unknown>);
            delete validated.role;
            delete validated.isActive;
            return { data: validated };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            await assertAccountCanSignIn(session.userId);
            return { data: session };
          },
        },
      },
    },

    advanced: {
      useSecureCookies: isProd,
      ...(env.COOKIE_DOMAIN
        ? { crossSubDomainCookies: { enabled: true, domain: env.COOKIE_DOMAIN } }
        : {}),
    },
  });
}

export type AuthInstance = ReturnType<typeof buildAuthInstance>;

declare global {
  var __pcBetterAuth: AuthInstance | undefined;
}

/** Returns the cached Better Auth instance (created on first use after `connectDB()`). */
export function getAuth(): AuthInstance {
  if (!globalThis.__pcBetterAuth) {
    globalThis.__pcBetterAuth = buildAuthInstance();
  }
  return globalThis.__pcBetterAuth;
}

/** Clears the cached Better Auth instance (called when disconnecting MongoDB). */
export function resetAuthInstance(): void {
  globalThis.__pcBetterAuth = undefined;
}

/** Deletes every active Better Auth session for a user (logs them out on all devices). */
export async function revokeUserSessions(userId: string): Promise<void> {
  if (!isDbConnected()) return;
  await sessionsCollection().deleteMany({ userId: { $in: toIdVariants(userId) } });
}

/** Deletes all Better Auth sessions and linked credential/OAuth accounts for a deleted user. */
export async function deleteUserAuthRecords(userId: string): Promise<void> {
  if (!isDbConnected()) return;
  const variants = toIdVariants(userId);
  await Promise.all([
    sessionsCollection().deleteMany({ userId: { $in: variants } }),
    accountsCollection().deleteMany({ userId: { $in: variants } }),
  ]);
}
