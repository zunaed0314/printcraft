import mongoose, { type ClientSession } from 'mongoose';
import { logger } from '../utils/logger.js';

function isTransactionUnsupported(err: unknown): boolean {
  const e = err as { code?: number; message?: string };
  return e?.code === 20 || /replica set member or mongos|Transaction numbers are only allowed|unknown field "autocommit"|transactions? (is|are) not supported/i.test(e?.message ?? '');
}


export async function withTransaction<T>(fn: (session?: ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    if (isTransactionUnsupported(err)) {
      logger.warn('MongoDB transactions unavailable (standalone server) - running without a transaction');
      return fn(undefined);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
