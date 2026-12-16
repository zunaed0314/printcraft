import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import type { Role, SellerStatus } from '../config/constants.js';
import { toObjectId, usersCollection } from '../db/collections.js';
import { connectDB } from '../db/connection.js';
import { getAuth as getBetterAuth } from '../lib/auth.js';
import { AppError } from '../utils/appError.js';

/** Information about the signed-in user attached to `req.auth` after authentication. */
export interface AuthContext {
  userId: string;
  role: Role;
  sellerStatus?: SellerStatus;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
      validatedQuery?: Record<string, unknown>;
    }
  }
}

/**
 * Fast pre-check for any auth credentials (Better Auth cookie or Bearer token).
 * Rejects anonymous requests immediately without touching MongoDB.
 */
function hasCredentials(req: Request): boolean {
  const cookieHeader = req.headers.cookie;
  const authHeader = req.headers.authorization;
  const hasCookie = typeof cookieHeader === 'string' && cookieHeader.includes('session_token=');
  const hasBearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ');
  return hasCookie || hasBearer;
}


export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (!hasCredentials(req)) {
    throw AppError.unauthorized('Authentication required');
  }

  await connectDB();

  const auth = getBetterAuth();
  const sessionResult = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!sessionResult?.session || !sessionResult.user) {
    throw AppError.unauthorized('Your session has expired. Please log in again.', 'SESSION_EXPIRED');
  }

  const user = await usersCollection().findOne(
    { _id: toObjectId(sessionResult.user.id) },
    { projection: { role: 1, isActive: 1, 'seller.status': 1 } },
  );

  if (!user || !user.isActive) {
    throw AppError.unauthorized('This account is disabled or unavailable', 'ACCOUNT_DISABLED');
  }

  if (user.role === 'seller' && user.seller?.status !== 'approved') {
    throw AppError.forbidden('Your seller account is not approved yet', 'SELLER_NOT_APPROVED');
  }

  req.auth = {
    userId: user._id.toString(),
    role: user.role,
    sellerStatus: user.seller?.status,
    sessionId: sessionResult.session.id,
  };

  next();
}

/** Returns `req.auth` or throws 401 if a route forgot to apply `authenticate`. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.auth;
}

/** Populates `req.auth` when a valid session exists, while still allowing anonymous visitors. */
export async function optionalAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!hasCredentials(req)) {
    next();
    return;
  }

  try {
    await authenticate(req, res, () => undefined);
  } catch {
    req.auth = undefined;
  }

  next();
}
