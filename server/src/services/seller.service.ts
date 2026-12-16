import type { Filter, ObjectId } from 'mongodb';
import {
  ordersCollection,
  productsCollection,
  toObjectId,
  usersCollection,
} from '../db/collections.js';
import type { UserDoc } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import { containsRegex } from '../utils/regex.js';
import type { ListSellersQuery } from '../validators/seller.validators.js';

const PUBLIC_SELLER_PROJECTION = {
  username: 1,
  'seller.companyName': 1,
  area: 1,
  createdAt: 1,
};

/** Public list of active, approved print shops shown on the "Shops" page. */
export async function listPublicSellers(query: ListSellersQuery) {
  const filter: Filter<UserDoc> = {
    role: 'seller',
    isActive: true,
    'seller.status': 'approved',
  };

  if (query.area) {
    filter.area = query.area;
  }

  if (query.search) {
    const searchRegex = containsRegex(query.search);
    filter.$or = [{ 'seller.companyName': searchRegex }, { username: searchRegex }];
  }

  const { items: sellers, meta } = await paginate(usersCollection(), filter, {
    page: query.page,
    limit: query.limit,
    sort: { 'seller.companyName': 1 },
    projection: PUBLIC_SELLER_PROJECTION,
  });

  if (sellers.length === 0) {
    return { items: [], meta };
  }

  // Count active products for each shop in one fast aggregation query.
  const sellerIds = sellers.map((seller) => seller._id);
  const countRows = await productsCollection()
    .aggregate<{ _id: ObjectId; count: number }>([
      { $match: { seller: { $in: sellerIds }, isActive: true } },
      { $group: { _id: '$seller', count: { $sum: 1 } } },
    ])
    .toArray();

  const productCountBySeller = new Map(countRows.map((row) => [row._id.toString(), row.count]));

  const itemsWithCounts = sellers.map((seller) => ({
    ...seller,
    productCount: productCountBySeller.get(seller._id.toString()) ?? 0,
  }));

  return { items: itemsWithCounts, meta };
}

/** Public storefront profile for a single approved print shop. */
export async function getPublicSeller(sellerId: string) {
  const sellerObjectId = toObjectId(sellerId);

  const seller = await usersCollection().findOne(
    { _id: sellerObjectId, role: 'seller', isActive: true, 'seller.status': 'approved' },
    { projection: PUBLIC_SELLER_PROJECTION },
  );

  if (!seller) {
    throw AppError.notFound('Shop not found');
  }

  const productCount = await productsCollection().countDocuments({
    seller: sellerObjectId,
    isActive: true,
  });

  return { ...seller, productCount };
}

/** Dashboard summary numbers for the currently signed-in seller. */
export async function getSellerStats(sellerId: string) {
  const sellerObjectId = toObjectId(sellerId);

  const [orderGroups, productCount] = await Promise.all([
    ordersCollection()
      .aggregate<{ _id: string; count: number; revenue: number }>([
        { $match: { seller: sellerObjectId } },
        { $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } },
      ])
      .toArray(),
    productsCollection().countDocuments({ seller: sellerObjectId }),
  ]);

  const ordersByStatus: Record<string, number> = {
    pending: 0,
    confirmed: 0,
    delivered: 0,
    cancelled: 0,
  };

  let revenue = 0;
  for (const row of orderGroups) {
    ordersByStatus[row._id] = row.count;
    if (row._id === 'delivered') {
      revenue = row.revenue;
    }
  }

  return { products: productCount, orders: ordersByStatus, revenue };
}
