import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import type { Role, SellerStatus } from '../config/constants.js';
import { connectDB } from '../db/connection.js';
import { getAuth as getBetterAuth } from '../lib/auth.js';
import { User } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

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
    }
  }
}


function hasCredentials(req: Request): boolean {
  const cookieHeader = req.headers.cookie;
  const authHeader = req.headers.authorization;
  const hasCookie = typeof cookieHeader === 'string' && cookieHeader.includes('session_token=');
  const hasBearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ');
  return hasCookie || hasBearer;
}


export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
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

  const user = await User.findById(sessionResult.user.id)
    .select('role isActive seller.status')
    .lean();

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
});

export function getAuth(req: Request): AuthContext {
  if (!req.auth) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.auth;
}

export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  if (!hasCredentials(req)) {
    next();
    return;
  }

  authenticate(req, res, (err?: unknown) => {
    if (err) {
      req.auth = undefined;
    }
    next();
  });
};
