import type { CreateIndexesOptions, Db, IndexSpecification } from 'mongodb';
import { logger } from '../utils/logger.js';

interface IndexDefinition {
  collection: string;
  key: IndexSpecification;
  options?: CreateIndexesOptions;
}


const INDEX_DEFINITIONS: IndexDefinition[] = [
  // users
  { collection: 'users', key: { email: 1 }, options: { unique: true } },
  { collection: 'users', key: { username: 1 }, options: { unique: true, sparse: true } },
  { collection: 'users', key: { role: 1, createdAt: -1 } },
  { collection: 'users', key: { role: 1, 'seller.status': 1, createdAt: -1 } },
  { collection: 'users', key: { 'seller.companyName': 1 } },

  // products
  { collection: 'products', key: { isActive: 1, createdAt: -1 } },
  { collection: 'products', key: { isActive: 1, price: 1 } },
  { collection: 'products', key: { seller: 1, createdAt: -1 } },
  { collection: 'products', key: { seller: 1, isActive: 1, price: 1 } },

  // designs
  { collection: 'designs', key: { customer: 1, createdAt: -1 } },

  // carts
  { collection: 'carts', key: { customer: 1 }, options: { unique: true } },
  { collection: 'carts', key: { 'items.product': 1 } },

  // orders
  { collection: 'orders', key: { orderNumber: 1 }, options: { unique: true } },
  { collection: 'orders', key: { customer: 1, createdAt: -1 } },
  { collection: 'orders', key: { customer: 1, status: 1, createdAt: -1 } },
  { collection: 'orders', key: { seller: 1, status: 1, createdAt: -1 } },
  { collection: 'orders', key: { kind: 1, status: 1, createdAt: -1 } },

  // ratings
  { collection: 'ratings', key: { user: 1 }, options: { unique: true } },
  { collection: 'ratings', key: { createdAt: -1 } },

  // reports
  { collection: 'reports', key: { status: 1, createdAt: -1 } },
  { collection: 'reports', key: { author: 1, createdAt: -1 } },
];


export async function ensureIndexes(db: Db, options: { strict?: boolean } = {}): Promise<void> {
  for (const { collection, key, options: indexOptions } of INDEX_DEFINITIONS) {
    try {
      await db.collection(collection).createIndex(key, indexOptions);
    } catch (err) {
      if (options.strict) throw err;
      logger.warn({ err, collection, key }, 'Skipped creating index (it may already exist with different options)');
    }
  }
}
