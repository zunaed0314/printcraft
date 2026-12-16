import type { Filter } from 'mongodb';
import {
  cartsCollection,
  designsCollection,
  ordersCollection,
  productsCollection,
  ratingsCollection,
  reportsCollection,
  toObjectId,
  usersCollection,
} from '../db/collections.js';
import { deleteUserAuthRecords, revokeUserSessions } from '../lib/auth.js';
import type { UserDoc } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import { containsRegex } from '../utils/regex.js';
import type {
  ListSellerRequestsQuery,
  ListUsersQuery,
  ReviewSellerInput,
} from '../validators/admin.validators.js';
import { removeFile } from './storage.service.js';

const USER_LIST_PROJECTION = {
  name: 1,
  username: 1,
  email: 1,
  image: 1,
  role: 1,
  phone: 1,
  address: 1,
  area: 1,
  isActive: 1,
  seller: 1,
  createdAt: 1,
  lastLoginAt: 1,
};

const SELLER_REQUEST_PROJECTION = {
  name: 1,
  username: 1,
  email: 1,
  phone: 1,
  address: 1,
  area: 1,
  createdAt: 1,
  seller: 1,
};


export async function listUsers(query: ListUsersQuery) {
  const filter: Filter<UserDoc> = {};

  if (query.role) filter.role = query.role;
  if (query.isActive !== undefined) filter.isActive = query.isActive;

  const conditions: Filter<UserDoc>[] = [
    { $or: [{ role: { $ne: 'seller' } }, { 'seller.status': 'approved' }] },
  ];

  if (query.search) {
    const searchRegex = containsRegex(query.search);
    conditions.push({
      $or: [
        { name: searchRegex },
        { username: searchRegex },
        { email: searchRegex },
        { 'seller.companyName': searchRegex },
      ],
    });
  }

  filter.$and = conditions;

  return paginate(usersCollection(), filter, {
    page: query.page,
    limit: query.limit,
    projection: USER_LIST_PROJECTION,
  });
}

/** Loads a target user and guarantees admins cannot disable or delete themselves or other admins. */
async function getManageableUser(targetUserId: string, adminUserId: string): Promise<UserDoc> {
  if (targetUserId === adminUserId) {
    throw AppError.forbidden('You cannot modify your own account here', 'SELF_ACTION');
  }

  const user = await usersCollection().findOne({ _id: toObjectId(targetUserId) });
  if (!user) {
    throw AppError.notFound('User not found');
  }

  if (user.role === 'admin') {
    throw AppError.forbidden('Admin accounts cannot be modified here', 'ADMIN_PROTECTED');
  }

  return user;
}


export async function setUserActive(targetUserId: string, adminUserId: string, isActive: boolean) {
  const user = await getManageableUser(targetUserId, adminUserId);
  const now = new Date();

  await usersCollection().updateOne({ _id: user._id }, { $set: { isActive, updatedAt: now } });

  if (!isActive) {
    await revokeUserSessions(user._id.toString());

    if (user.role === 'seller') {
      await productsCollection().updateMany(
        { seller: user._id },
        { $set: { isActive: false, updatedAt: now } },
      );
    }
  }

  return { id: user._id.toString(), isActive };
}


export async function deleteUser(targetUserId: string, adminUserId: string) {
  const user = await getManageableUser(targetUserId, adminUserId);
  const userId = user._id;
  const now = new Date();

  if (user.role === 'seller') {
    const sellerProducts = await productsCollection()
      .find({ seller: userId }, { projection: { image: 1 } })
      .toArray();
    const productIds = sellerProducts.map((product) => product._id);

    await productsCollection().deleteMany({ seller: userId });

    if (productIds.length > 0) {
      await cartsCollection().updateMany(
        { 'items.product': { $in: productIds } },
        {
          $pull: { items: { product: { $in: productIds } } },
          $set: { updatedAt: now },
        },
      );
    }

    await ordersCollection().updateMany(
      { seller: userId, status: { $in: ['pending', 'confirmed'] } },
      {
        $set: {
          status: 'cancelled',
          cancelReason: 'The shop was removed from the platform',
          updatedAt: now,
        },
        $push: {
          statusHistory: { status: 'cancelled', at: now, note: 'Shop removed' },
        },
      },
    );

    await Promise.all([
      ...sellerProducts.map((product) => removeFile(product.image)),
      removeFile(user.seller?.document),
    ]);
  } else {
    await Promise.all([
      cartsCollection().deleteOne({ customer: userId }),
      designsCollection().deleteMany({ customer: userId }),
      ordersCollection().deleteMany({ customer: userId, status: 'pending' }),
    ]);
  }

  await Promise.all([
    reportsCollection().deleteMany({ author: userId }),
    ratingsCollection().deleteMany({ user: userId }),
    deleteUserAuthRecords(userId.toString()),
  ]);

  await usersCollection().deleteOne({ _id: userId });
}

/* ----------------------------- Seller applications ----------------------------- */

export async function listSellerRequests(query: ListSellerRequestsQuery) {
  const filter: Filter<UserDoc> = {
    role: 'seller',
    'seller.status': query.status,
  };

  if (query.search) {
    const searchRegex = containsRegex(query.search);
    filter.$or = [
      { name: searchRegex },
      { username: searchRegex },
      { email: searchRegex },
      { 'seller.companyName': searchRegex },
    ];
  }

  return paginate(usersCollection(), filter, {
    page: query.page,
    limit: query.limit,
    projection: SELLER_REQUEST_PROJECTION,
  });
}

export async function reviewSellerRequest(
  sellerUserId: string,
  adminUserId: string,
  input: ReviewSellerInput,
) {
  const user = await usersCollection().findOne({
    _id: toObjectId(sellerUserId),
    role: 'seller',
  });

  if (!user?.seller) {
    throw AppError.notFound('Seller application not found');
  }

  if (user.seller.status !== 'pending') {
    throw AppError.conflict(
      `This application has already been ${user.seller.status}`,
      'ALREADY_REVIEWED',
    );
  }

  const nextStatus = input.action === 'approve' ? 'approved' : 'rejected';
  const now = new Date();

  const updateOp =
    input.action === 'reject'
      ? {
          $set: {
            'seller.status': nextStatus,
            'seller.reviewedAt': now,
            'seller.reviewedBy': toObjectId(adminUserId),
            'seller.rejectionReason': input.reason,
            updatedAt: now,
          },
        }
      : {
          $set: {
            'seller.status': nextStatus,
            'seller.reviewedAt': now,
            'seller.reviewedBy': toObjectId(adminUserId),
            updatedAt: now,
          },
          $unset: {
            'seller.rejectionReason': '' as const,
          },
        };

  await usersCollection().updateOne({ _id: user._id }, updateOp);

  return { id: user._id.toString(), status: nextStatus };
}

/* ---------------------------------- Dashboard ---------------------------------- */

export async function getStats() {
  const [userGroups, pendingSellers, orderGroups, openReports, ratingSummary] = await Promise.all([
    usersCollection()
      .aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ])
      .toArray(),
    usersCollection().countDocuments({ role: 'seller', 'seller.status': 'pending' }),
    ordersCollection()
      .aggregate<{ _id: { status: string; kind: string }; count: number; revenue: number }>([
        {
          $group: {
            _id: { status: '$status', kind: '$kind' },
            count: { $sum: 1 },
            revenue: { $sum: '$totalPrice' },
          },
        },
      ])
      .toArray(),
    reportsCollection().countDocuments({ status: 'open' }),
    ratingsCollection()
      .aggregate<{ sum: number; count: number }>([
        { $group: { _id: null, sum: { $sum: '$score' }, count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const userCounts: Record<string, number> = { customer: 0, seller: 0, admin: 0 };
  for (const row of userGroups) {
    userCounts[row._id] = row.count;
  }

  const orderCounts: Record<string, number> = {
    pending: 0,
    confirmed: 0,
    delivered: 0,
    cancelled: 0,
  };
  let pendingCustomOrders = 0;
  let totalRevenue = 0;

  for (const row of orderGroups) {
    orderCounts[row._id.status] = (orderCounts[row._id.status] ?? 0) + row.count;
    if (row._id.kind === 'custom' && row._id.status === 'pending') {
      pendingCustomOrders = row.count;
    }
    if (row._id.status === 'delivered') {
      totalRevenue += row.revenue;
    }
  }

  const ratingCount = ratingSummary[0]?.count ?? 0;
  const ratingAverage =
    ratingCount > 0 ? Math.round((ratingSummary[0]!.sum / ratingCount) * 10) / 10 : 0;

  return {
    users: userCounts,
    pendingSellerRequests: pendingSellers,
    orders: orderCounts,
    pendingCustomOrders,
    revenue: totalRevenue,
    openReports,
    rating: {
      average: ratingAverage,
      count: ratingCount,
    },
  };
}
