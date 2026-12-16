import type { RequestHandler } from 'express';
import type { Role } from '../config/constants.js';
import { AppError } from '../utils/appError.js';
import { getAuth } from './authenticate.js';

export const authorize =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    const { role } = getAuth(req);
    if (!roles.includes(role)) return next(AppError.forbidden());
    next();
  };

/** Sellers must be approved by an admin before they can manage products. */
export const requireApprovedSeller: RequestHandler = (req, _res, next) => {
  const auth = getAuth(req);
  if (auth.role !== 'seller') return next(AppError.forbidden());
  if (auth.sellerStatus !== 'approved') {
    return next(AppError.forbidden('Your seller account has not been approved yet', 'SELLER_NOT_APPROVED'));
  }
  next();
};
