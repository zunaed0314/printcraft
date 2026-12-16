import type { Response } from 'express';
import { serialize } from './serialize.js';

interface SuccessOptions {
  status?: number;
  meta?: unknown;
}

export function sendSuccess<T>(res: Response, data: T, options: SuccessOptions = {}): void {
  res.status(options.status ?? 200).json({
    success: true,
    data: serialize(data),
    ...(options.meta ? { meta: options.meta } : {}),
  });
}

export function sendNoContent(res: Response): void {
  res.status(204).end();
}
