import type { RequestHandler } from 'express';
import { AppError } from '../utils/appError.js';

const MAX_OBJECT_DEPTH = 10;


function findUnsafeKey(value: unknown, depth = 0): string | null {
  if (depth > MAX_OBJECT_DEPTH) {
    return 'Request payload is nested too deeply';
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const problem = findUnsafeKey(item, depth + 1);
      if (problem) return problem;
    }
    return null;
  }

  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (
        key.startsWith('$') ||
        key.includes('.') ||
        key === '__proto__' ||
        key === 'constructor' ||
        key === 'prototype'
      ) {
        return `Invalid key "${key}" in request`;
      }
      const problem = findUnsafeKey(nested, depth + 1);
      if (problem) return problem;
    }
  }

  return null;
}

/**
 * Defense-in-depth middleware against NoSQL operator injection and prototype pollution.
 * Runs before route validators on `req.body`, `req.query`, and `req.params`.
 */
export const sanitizeRequest: RequestHandler = (req, _res, next) => {
  const targets = [req.body, req.query, req.params];
  for (const target of targets) {
    const problem = findUnsafeKey(target);
    if (problem) {
      return next(AppError.unprocessable(problem, 'INVALID_INPUT'));
    }
  }
  next();
};
