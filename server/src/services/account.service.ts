import { fromNodeHeaders } from 'better-auth/node';
import type { IncomingHttpHeaders } from 'node:http';
import {
  accountsCollection,
  toIdVariants,
  toObjectId,
  usersCollection,
} from '../db/collections.js';
import { deleteUserAuthRecords, getAuth, revokeUserSessions } from '../lib/auth.js';
import type { UserDoc } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import type { RegisterSellerInput } from '../validators/auth.validators.js';
import { removeFile, uploadFile } from './storage.service.js';

interface AuthMetadata {
  hasPassword: boolean;
  providers: string[];
}

export function toPublicUser(user: Partial<UserDoc> & { _id: unknown }, authMeta?: AuthMetadata) {
  return {
    id: String(user._id),
    name: user.name ?? user.username ?? 'User',
    username: user.username ?? '',
    email: user.email ?? '',
    emailVerified: Boolean(user.emailVerified),
    image: user.image ?? null,
    role: user.role ?? 'customer',
    phone: user.phone,
    address: user.address,
    area: user.area,
    seller: user.seller
      ? {
          companyName: user.seller.companyName,
          status: user.seller.status,
          rejectionReason: user.seller.rejectionReason,
        }
      : undefined,
    hasPassword: authMeta?.hasPassword ?? true,
    providers: authMeta?.providers ?? [],
    createdAt: user.createdAt,
  };
}


async function getUserAuthMetadata(userId: string): Promise<AuthMetadata> {
  const linkedAccounts = await accountsCollection()
    .find(
      { userId: { $in: toIdVariants(userId) } },
      { projection: { providerId: 1, password: 1 } },
    )
    .toArray();

  const providers = Array.from(
    new Set(
      linkedAccounts
        .map((account) => account.providerId)
        .filter((providerId): providerId is string => typeof providerId === 'string'),
    ),
  );

  const hasPassword = linkedAccounts.some(
    (account) =>
      account.providerId === 'credential' &&
      typeof account.password === 'string' &&
      account.password.length > 0,
  );

  return { hasPassword, providers };
}

/** Checks that neither username nor email is already in use before uploading seller files. */
async function assertUsernameAndEmailAvailable(username: string, email: string): Promise<void> {
  const existing = await usersCollection().findOne(
    { $or: [{ username }, { email }] },
    { projection: { username: 1, email: 1 } },
  );

  if (!existing) return;

  if (existing.username === username) {
    throw AppError.conflict('That username is already taken', 'DUPLICATE_KEY', { field: 'username' });
  }
  throw AppError.conflict('That email is already registered', 'DUPLICATE_KEY', { field: 'email' });
}

/** Returns the signed-in user's full PrintCraft profile and linked login providers. */
export async function getMyAccount(userId: string) {
  const [user, authMeta] = await Promise.all([
    usersCollection().findOne({ _id: toObjectId(userId) }),
    getUserAuthMetadata(userId),
  ]);

  if (!user) {
    throw AppError.notFound('User not found');
  }

  return toPublicUser(user, authMeta);
}


export async function registerSellerAccount(
  input: RegisterSellerInput,
  documentFile: { buffer: Buffer; mimetype: string },
) {
  await assertUsernameAndEmailAvailable(input.username, input.email);

  const storedDocument = await uploadFile(documentFile, 'sellers');
  let createdUserId: string | undefined;

  try {
    const auth = getAuth();
    const signupResult = await auth.api.signUpEmail({
      body: {
        name: input.name || input.companyName,
        username: input.username,
        email: input.email,
        password: input.password,
        phone: input.phone,
        address: input.address,
        area: input.area,
      },
    });

    createdUserId = signupResult.user.id;

    // Pending sellers must wait for admin approval before logging in.
    await revokeUserSessions(createdUserId);

    const updatedUser = await usersCollection().findOneAndUpdate(
      { _id: toObjectId(createdUserId) },
      {
        $set: {
          role: 'seller',
          seller: {
            companyName: input.companyName,
            status: 'pending',
            document: storedDocument,
          },
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updatedUser) {
      throw new Error('Created seller user could not be loaded');
    }

    return toPublicUser(updatedUser, { hasPassword: true, providers: ['credential'] });
  } catch (err) {
    // Clean up uploaded file and partially created user if anything failed.
    await removeFile(storedDocument);
    if (createdUserId) {
      await deleteUserAuthRecords(createdUserId).catch(() => undefined);
      await usersCollection()
        .deleteOne({ _id: toObjectId(createdUserId) })
        .catch(() => undefined);
    }
    throw err;
  }
}

/** Updates a seller's company name (regular user fields go through Better Auth's updateUser). */
export async function updateSellerCompanyName(userId: string, companyName: string) {
  const updatedUser = await usersCollection().findOneAndUpdate(
    { _id: toObjectId(userId), role: 'seller' },
    {
      $set: {
        'seller.companyName': companyName,
        updatedAt: new Date(),
      },
    },
    { returnDocument: 'after' },
  );

  if (!updatedUser) {
    throw AppError.forbidden('Only seller accounts have a company name');
  }

  const authMeta = await getUserAuthMetadata(userId);
  return toPublicUser(updatedUser, authMeta);
}


export async function setInitialPassword(
  userId: string,
  nodeHeaders: IncomingHttpHeaders,
  newPassword: string,
) {
  const { hasPassword } = await getUserAuthMetadata(userId);
  if (hasPassword) {
    throw AppError.conflict(
      'You already have a password. Use the Change Password form instead.',
      'PASSWORD_ALREADY_SET',
    );
  }

  const auth = getAuth();
  await auth.api.setPassword({
    body: { newPassword },
    headers: fromNodeHeaders(nodeHeaders),
  });

  return getMyAccount(userId);
}
