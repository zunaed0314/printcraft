import { fromNodeHeaders } from 'better-auth/node';
import type { IncomingHttpHeaders } from 'http';
import { ObjectId } from 'mongodb';
import mongoose from 'mongoose';
import { deleteUserAuthRecords, getAuth, revokeUserSessions } from '../lib/auth.js';
import { User, type IUser } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import type { RegisterSellerInput } from '../validators/auth.validators.js';
import { removeFile, uploadFile } from './storage.service.js';


export function toPublicUser(
  user: Partial<IUser> & { _id: unknown },
  authMeta?: { hasPassword: boolean; providers: string[] },
) {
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


async function getUserAuthMetadata(userId: string): Promise<{ hasPassword: boolean; providers: string[] }> {
  const db = mongoose.connection.db;
  if (!db) return { hasPassword: false, providers: [] };

  const idVariants: unknown[] = [userId];
  if (ObjectId.isValid(userId)) {
    idVariants.push(new ObjectId(userId));
  }

  const linkedAccounts = await db
    .collection('accounts')
    .find({ userId: { $in: idVariants } }, { projection: { providerId: 1, password: 1 } })
    .toArray();

  const providers = Array.from(
    new Set(
      linkedAccounts
        .map((account) => account.providerId)
        .filter((providerId): providerId is string => typeof providerId === 'string'),
    ),
  );

  const hasPassword = linkedAccounts.some(
    (account) => account.providerId === 'credential' && typeof account.password === 'string' && account.password.length > 0,
  );

  return { hasPassword, providers };
}

async function assertUsernameAndEmailAvailable(username: string, email: string): Promise<void> {
  const existing = await User.findOne({ $or: [{ username }, { email }] })
    .select('username email')
    .lean();

  if (!existing) return;

  if (existing.username === username) {
    throw AppError.conflict('That username is already taken', 'DUPLICATE_KEY', { field: 'username' });
  }
  throw AppError.conflict('That email is already registered', 'DUPLICATE_KEY', { field: 'email' });
}


export async function getMyAccount(userId: string) {
  const [user, authMeta] = await Promise.all([
    User.findById(userId).lean(),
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

    await revokeUserSessions(createdUserId);

    const updatedUser = await User.findByIdAndUpdate(
      createdUserId,
      {
        $set: {
          role: 'seller',
          seller: {
            companyName: input.companyName,
            status: 'pending',
            document: storedDocument,
          },
        },
      },
      { new: true, runValidators: true },
    ).lean();

    if (!updatedUser) {
      throw new Error('Created seller user could not be loaded');
    }

    return toPublicUser(updatedUser, { hasPassword: true, providers: ['credential'] });
  } catch (err) {
    await removeFile(storedDocument);
    if (createdUserId) {
      await deleteUserAuthRecords(createdUserId).catch(() => undefined);
      await User.deleteOne({ _id: createdUserId }).catch(() => undefined);
    }
    throw err;
  }
}

/** Updates a seller's company name (standard user fields go through Better Auth's updateUser). */
export async function updateSellerCompanyName(userId: string, companyName: string) {
  const user = await User.findOneAndUpdate(
    { _id: userId, role: 'seller' },
    { $set: { 'seller.companyName': companyName } },
    { new: true, runValidators: true },
  ).lean();

  if (!user) {
    throw AppError.forbidden('Only seller accounts have a company name');
  }

  const authMeta = await getUserAuthMetadata(userId);
  return toPublicUser(user, authMeta);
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
