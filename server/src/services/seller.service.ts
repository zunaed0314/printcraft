import { Types, type FilterQuery } from 'mongoose';
import { Order, Product, User, type IUser } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import { containsRegex } from '../utils/regex.js';
import type { ListSellersQuery } from '../validators/seller.validators.js';

const PUBLIC_SELLER_FIELDS = 'username seller.companyName area createdAt';

/** Public list of approved shops (used by the "Shop" page). */
export async function listPublicSellers(query: ListSellersQuery) {
  const filter: FilterQuery<IUser> = { role: 'seller', isActive: true, 'seller.status': 'approved' };
  if (query.area) filter.area = query.area;
  if (query.search) {
    const rx = containsRegex(query.search);
    filter.$or = [{ 'seller.companyName': rx }, { username: rx }];
  }

  const { items, meta } = await paginate(User, filter, {
    page: query.page,
    limit: query.limit,
    sort: { 'seller.companyName': 1 },
    select: PUBLIC_SELLER_FIELDS,
  });

  const ids = (items as { _id: unknown }[]).map((s) => s._id);
  const counts = await Product.aggregate<{ _id: unknown; count: number }>([
    { $match: { seller: { $in: ids }, isActive: true } },
    { $group: { _id: '$seller', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  return {
    items: (items as { _id: unknown }[]).map((s) => ({ ...s, productCount: countMap.get(String(s._id)) ?? 0 })),
    meta,
  };
}

export async function getPublicSeller(id: string) {
  const seller = await User.findOne({ _id: id, role: 'seller', isActive: true, 'seller.status': 'approved' })
    .select(PUBLIC_SELLER_FIELDS)
    .lean();
  if (!seller) throw AppError.notFound('Shop not found');
  const productCount = await Product.countDocuments({ seller: id, isActive: true });
  return { ...seller, productCount };
}

export async function getSellerStats(sellerId: string) {
  const [orderStats, productCount] = await Promise.all([
    Order.aggregate<{ _id: string; count: number; revenue: number }>([
      { $match: { seller: new Types.ObjectId(sellerId) } },
      { $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } },
    ]),
    Product.countDocuments({ seller: sellerId }),
  ]);

  const byStatus: Record<string, number> = { pending: 0, confirmed: 0, delivered: 0, cancelled: 0 };
  let revenue = 0;
  for (const row of orderStats) {
    byStatus[row._id] = row.count;
    if (row._id === 'delivered') revenue = row.revenue;
  }
  return { products: productCount, orders: byStatus, revenue };
}
