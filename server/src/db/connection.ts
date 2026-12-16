import dns from 'node:dns';
import { MongoClient, type Db } from 'mongodb';
import { env, isProd, isTest } from '../config/env.js';
import { resetAuthInstance } from '../lib/auth.js';
import { logger } from '../utils/logger.js';
import { ensureIndexes } from './indexes.js';

interface MongoCache {
  client?: MongoClient;
  db?: Db;
  connecting?: Promise<{ client: MongoClient; db: Db }>;
}


declare global {
  var __pcMongo: MongoCache | undefined;
}

const cache = (globalThis.__pcMongo ??= {});


function configureDnsForAtlasSrv(): void {
  if (isProd || !env.MONGODB_URI.startsWith('mongodb+srv://')) return;
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
  } catch (err) {
    logger.warn({ err }, 'Could not override DNS servers; using system DNS');
  }
}


export async function connectDB(): Promise<Db> {
  if (cache.client && cache.db) {
    return cache.db;
  }

  if (!cache.connecting) {
    configureDnsForAtlasSrv();

    const client = new MongoClient(env.MONGODB_URI, {
      maxPoolSize: isProd ? 10 : 20,
      serverSelectionTimeoutMS: 8_000,
      socketTimeoutMS: 45_000,
    });

    cache.connecting = client
      .connect()
      .then(async (connectedClient) => {
        const db = connectedClient.db();
        logger.info({ database: db.databaseName }, 'MongoDB connected');

        if (!isTest) {
          await ensureIndexes(db);
        }

        return { client: connectedClient, db };
      })
      .catch(async (err) => {
        await client.close().catch(() => undefined);
        throw err;
      });
  }

  try {
    const connected = await cache.connecting;
    cache.client = connected.client;
    cache.db = connected.db;
    return connected.db;
  } catch (err) {
    cache.connecting = undefined;
    throw err;
  }
}

export function getDb(): Db {
  if (!cache.db) {
    throw new Error('MongoDB is not connected yet. Call connectDB() first.');
  }
  return cache.db;
}

export function getClient(): MongoClient {
  if (!cache.client) {
    throw new Error('MongoDB is not connected yet. Call connectDB() first.');
  }
  return cache.client;
}

/** Returns true when a MongoDB client is currently connected and cached. */
export function isDbConnected(): boolean {
  return Boolean(cache.client && cache.db);
}

/** Cleanly closes the MongoDB connection pool and resets the Better Auth cache. */
export async function disconnectDB(): Promise<void> {
  resetAuthInstance();
  const client = cache.client;
  cache.client = undefined;
  cache.db = undefined;
  cache.connecting = undefined;

  if (client) {
    await client.close();
  }
}
