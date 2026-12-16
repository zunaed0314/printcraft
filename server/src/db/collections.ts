import { ObjectId, type Collection, type Document } from 'mongodb';
import type {
  CartDoc,
  DesignDoc,
  OrderDoc,
  ProductDoc,
  RatingDoc,
  ReportDoc,
  UserDoc,
} from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { getDb } from './connection.js';

/** Minimal shapes for collections managed directly by Better Auth. */
export interface AuthAccountDoc {
  _id?: ObjectId;
  accountId: string;
  providerId: string;
  userId: ObjectId | string;
  password?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuthSessionDoc {
  _id?: ObjectId;
  userId: ObjectId | string;
  token?: string;
  expiresAt?: Date;
}

/* ------------------------ Typed Collection Getters ------------------------ */

export const usersCollection = (): Collection<UserDoc> => getDb().collection<UserDoc>('users');
export const productsCollection = (): Collection<ProductDoc> => getDb().collection<ProductDoc>('products');
export const designsCollection = (): Collection<DesignDoc> => getDb().collection<DesignDoc>('designs');
export const cartsCollection = (): Collection<CartDoc> => getDb().collection<CartDoc>('carts');
export const ordersCollection = (): Collection<OrderDoc> => getDb().collection<OrderDoc>('orders');
export const ratingsCollection = (): Collection<RatingDoc> => getDb().collection<RatingDoc>('ratings');
export const reportsCollection = (): Collection<ReportDoc> => getDb().collection<ReportDoc>('reports');

// Better Auth collections (created and managed automatically by Better Auth)
export const accountsCollection = (): Collection<AuthAccountDoc> => getDb().collection<AuthAccountDoc>('accounts');
export const sessionsCollection = (): Collection<AuthSessionDoc> => getDb().collection<AuthSessionDoc>('sessions');

/* ------------------------------ ID Helpers ------------------------------ */


export function toObjectId(id: string | ObjectId): ObjectId {
  if (id instanceof ObjectId) return id;
  if (!ObjectId.isValid(id)) {
    throw AppError.badRequest('Invalid id format', 'INVALID_ID');
  }
  return new ObjectId(id);
}


export function toIdVariants(userId: string): (string | ObjectId)[] {
  const variants: (string | ObjectId)[] = [userId];
  if (ObjectId.isValid(userId)) {
    variants.push(new ObjectId(userId));
  }
  return variants;
}


export async function findUsersByIds(
  ids: (ObjectId | string | undefined | null)[],
  projection: Document,
): Promise<Map<string, Partial<UserDoc> & { _id: ObjectId }>> {
  const uniqueIds: ObjectId[] = [];
  const seen = new Set<string>();

  for (const rawId of ids) {
    if (!rawId) continue;
    const key = String(rawId);
    if (seen.has(key) || !ObjectId.isValid(key)) continue;
    seen.add(key);
    uniqueIds.push(rawId instanceof ObjectId ? rawId : new ObjectId(key));
  }

  if (uniqueIds.length === 0) {
    return new Map();
  }

  const users = await usersCollection()
    .find({ _id: { $in: uniqueIds } }, { projection })
    .toArray();

  return new Map(users.map((user) => [user._id.toString(), user]));
}
