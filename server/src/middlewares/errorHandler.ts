import { APIError as BetterAuthError } from 'better-auth/api';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { BSON, MongoNetworkError, MongoServerError, MongoServerSelectionError } from 'mongodb';
import multer from 'multer';
import { ZodError } from 'zod';
import { isProd } from '../config/env.js';
import { AppError } from '../utils/appError.js';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  const cleanPath = req.originalUrl.split('?')[0];
  next(AppError.notFound(`Route ${req.method} ${cleanPath} not found`, 'ROUTE_NOT_FOUND'));
};


export function normalizeError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof BetterAuthError) {
    const statusCode = typeof err.statusCode === 'number' ? err.statusCode : 400;
    const body = err.body as { code?: string; message?: string } | undefined;
    return new AppError(
      statusCode,
      body?.code ?? 'AUTH_ERROR',
      body?.message ?? err.message ?? 'Authentication failed',
    );
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.') || '(root)',
      message: issue.message,
    }));
    return AppError.unprocessable('Validation failed', 'VALIDATION_ERROR', details);
  }

  if (err instanceof BSON.BSONError) {
    return AppError.badRequest('Invalid id format', 'INVALID_ID');
  }

  if (err instanceof MongoServerError && err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0] ?? 'field';
    return AppError.conflict(`That ${field} is already in use`, 'DUPLICATE_KEY', { field });
  }

  if (err instanceof MongoServerSelectionError || err instanceof MongoNetworkError) {
    return new AppError(503, 'DB_UNAVAILABLE', 'Database is temporarily unavailable');
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return new AppError(413, 'FILE_TOO_LARGE', 'The uploaded file is too large');
    }
    return AppError.badRequest(`Upload error: ${err.message}`, 'UPLOAD_ERROR');
  }

  const bodyParserErr = err as { type?: string };
  if (bodyParserErr?.type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  if (bodyParserErr?.type === 'entity.parse.failed') {
    return AppError.badRequest('Malformed JSON body', 'MALFORMED_JSON');
  }

  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side');
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500) {
    req.log?.error({ err }, 'Unhandled error');
  } else {
    req.log?.debug({ code: normalized.code, status: normalized.statusCode }, normalized.message);
  }

  if (res.headersSent) {
    return next(err);
  }

  res.status(normalized.statusCode).json({
    success: false,
    error: {
      code: normalized.code,
      message: normalized.message,
      ...(normalized.details ? { details: normalized.details } : {}),
      requestId: String(req.id ?? ''),
      ...(!isProd && normalized.statusCode >= 500 && err instanceof Error ? { stack: err.stack } : {}),
    },
  });
};
