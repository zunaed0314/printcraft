import { Types, type FilterQuery } from 'mongoose';
import { deleteUserAuthRecords, revokeUserSessions } from '../lib/auth.js';
import { Cart, Design, Order, Product, Rating, Report, User, type IUser } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import { containsRegex } from '../utils/regex.js';
import type {
  ListSellerRequestsQuery,
  ListUsersQuery,
  ReviewSellerInput,
} from '../validators/admin.validators.js';
import { removeFile } from './storage.service.js';

const USER_LIST_FIELDS = 'name username email image role phone address area isActive seller createdAt lastLoginAt';


export async function listUsers(query: ListUsersQuery) {
  const filter: FilterQuery<IUser> = {};

  if (query.role) filter.role = query.role;
  if (query.isActive !== undefined) filter.isActive = query.isActive;

  filter.$and = [{ $or: [{ role: { $ne: 'seller' } }, { 'seller.status': 'approved' }] }];

  if (query.search) {
    const searchRegex = containsRegex(query.search);
    filter.$and.push({
      $or: [
        { name: searchRegex },
        { username: searchRegex },
        { email: searchRegex },
        { 'seller.companyName': searchRegex },
      ],
    });
  }

  return paginate(User, filter, {
    page: query.page,
    limit: query.limit,
    select: USER_LIST_FIELDS,
  });
}

/** Loads a target user and guarantees admins cannot disable/delete themselves or other admins. */
async function getManageableUser(targetUserId: string, adminUserId: string) {
  if (targetUserId === adminUserId) {
    throw AppError.forbidden('You cannot modify your own account here', 'SELF_ACTION');
  }

  const user = await User.findById(targetUserId);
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

  if (isActive) {
    await User.updateOne({ _id: user._id }, { $set: { isActive: true } });
  } else {
    await User.updateOne({ _id: user._id }, { $set: { isActive: false } });
    await revokeUserSessions(String(user._id));

    if (user.role === 'seller') {
      await Product.updateMany({ seller: user._id }, { $set: { isActive: false } });
    }
  }

  return { id: String(user._id), isActive };
}


export async function deleteUser(targetUserId: string, adminUserId: string) {
  const user = await getManageableUser(targetUserId, adminUserId);
  const userId = user._id;

  if (user.role === 'seller') {
    const sellerProducts = await Product.find({ seller: userId }).select('image').lean();
    const productIds = sellerProducts.map((product) => product._id);

    await Product.deleteMany({ seller: userId });

    if (productIds.length > 0) {
      await Cart.updateMany(
        { 'items.product': { $in: productIds } },
        { $pull: { items: { product: { $in: productIds } } } },
      );
    }

    await Order.updateMany(
      { seller: userId, status: { $in: ['pending', 'confirmed'] } },
      {
        $set: { status: 'cancelled', cancelReason: 'The shop was removed from the platform' },
        $push: { statusHistory: { status: 'cancelled', at: new Date(), note: 'Shop removed' } },
      },
    );

    await Promise.all([
      ...sellerProducts.map((product) => removeFile(product.image)),
      removeFile(user.seller?.document),
    ]);
  } else {
    await Promise.all([
      Cart.deleteOne({ customer: userId }),
      Design.deleteMany({ customer: userId }),
      Order.deleteMany({ customer: userId, status: 'pending' }),
    ]);
  }

  await Promise.all([
    Report.deleteMany({ author: userId }),
    Rating.deleteMany({ user: userId }),
    deleteUserAuthRecords(String(userId)),
  ]);

  await user.deleteOne();
}

/* ----------------------------- Seller applications ----------------------------- */

export async function listSellerRequests(query: ListSellerRequestsQuery) {
  const filter: FilterQuery<IUser> = { role: 'seller', 'seller.status': query.status };

  if (query.search) {
    const searchRegex = containsRegex(query.search);
    filter.$or = [
      { name: searchRegex },
      { username: searchRegex },
      { email: searchRegex },
      { 'seller.companyName': searchRegex },
    ];
  }

  return paginate(User, filter, {
    page: query.page,
    limit: query.limit,
    select: 'name username email phone address area createdAt seller',
  });
}

export async function reviewSellerRequest(
  sellerUserId: string,
  adminUserId: string,
  input: ReviewSellerInput,
) {
  const user = await User.findOne({ _id: sellerUserId, role: 'seller' });
  if (!user?.seller) {
    throw AppError.notFound('Seller application not found');
  }

  if (user.seller.status !== 'pending') {
    throw AppError.conflict(
      `This application has already been ${user.seller.status}`,
      'ALREADY_REVIEWED',
    );
  }

  user.seller.status = input.action === 'approve' ? 'approved' : 'rejected';
  user.seller.reviewedAt = new Date();
  user.seller.reviewedBy = new Types.ObjectId(adminUserId);
  user.seller.rejectionReason = input.action === 'reject' ? input.reason : undefined;
  await user.save();

  return { id: String(user._id), status: user.seller.status };
}

/* ---------------------------------- Dashboard ---------------------------------- */

export async function getStats() {
  const [userGroups, pendingSellers, orderGroups, openReports, ratingSummary] = await Promise.all([
    User.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]),
    User.countDocuments({ role: 'seller', 'seller.status': 'pending' }),
    Order.aggregate<{ _id: { status: string; kind: string }; count: number; revenue: number }>([
      {
        $group: {
          _id: { status: '$status', kind: '$kind' },
          count: { $sum: 1 },
          revenue: { $sum: '$totalPrice' },
        },
      },
    ]),
    Report.countDocuments({ status: 'open' }),
    Rating.aggregate<{ sum: number; count: number }>([
      { $group: { _id: null, sum: { $sum: '$score' }, count: { $sum: 1 } } },
    ]),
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
  const ratingAverage = ratingCount > 0 ? Math.round((ratingSummary[0]!.sum / ratingCount) * 10) / 10 : 0;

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
