import type { RequestHandler } from 'express';
import { AppError } from '../utils/appError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);


export const csrfGuard: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.header('x-requested-with') !== 'XMLHttpRequest') {
    return next(AppError.forbidden('Missing required request header', 'CSRF_BLOCKED'));
  }
  next();
};
