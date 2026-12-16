import type { ClientSession } from 'mongodb';
import { supportsMongoTransactions } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { getClient } from './connection.js';

function isTransactionUnsupported(err: unknown): boolean {
  const error = err as { code?: number; message?: string };
  return (
    error?.code === 20 ||
    /replica set member or mongos|Transaction numbers are only allowed|unknown field "autocommit"|transactions? (is|are) not supported|does not support retryable writes/i.test(
      error?.message ?? '',
    )
  );
}


export async function withTransaction<T>(work: (session?: ClientSession) => Promise<T>): Promise<T> {
  if (!supportsMongoTransactions) {
    return work(undefined);
  }

  const session = getClient().startSession();

  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    if (isTransactionUnsupported(err)) {
      logger.warn('MongoDB transactions unavailable (standalone server) - running without a transaction');
      return work(undefined);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
