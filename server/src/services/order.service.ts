import { Types, type FilterQuery } from 'mongoose';
import type { Role } from '../config/constants.js';
import { withTransaction } from '../db/transaction.js';
import { Cart, Design, Order, Product, User, type IOrder, type IOrderItem } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { generateOrderNumber } from '../utils/crypto.js';
import { paginate } from '../utils/pagination.js';
import { containsRegex } from '../utils/regex.js';
import type {
  CheckoutInput,
  CustomOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from '../validators/order.validators.js';
import { assertTransitionAllowed } from './order.rules.js';
import { lineTotal, unitPriceForDesign } from './pricing.service.js';

interface Actor {
  userId: string;
  role: Role;
}

const ORDER_POPULATE = [
  { path: 'customer', select: 'name username phone' },
  { path: 'seller', select: 'name username seller.companyName' },
];

/** Uses the shipping address passed at checkout, or falls back to the customer's saved profile details. */
async function resolveShippingAddress(customerId: string, override?: CheckoutInput['shipping']) {
  if (override) return override;

  const user = await User.findById(customerId).select('phone address area').lean();
  if (!user?.phone || !user.address || !user.area) {
    throw AppError.unprocessable(
      'Add your phone number, address and area (in your profile) or enter a delivery address to place an order',
      'SHIPPING_REQUIRED',
      [{ field: 'shipping', message: 'Delivery details are required' }],
    );
  }

  return { phone: user.phone, address: user.address, area: user.area };
}

/** Generates a unique human-friendly order number, retrying up to 3 times on the rare chance of a clash. */
async function generateUniqueOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate = generateOrderNumber();
    const alreadyExists = await Order.exists({ orderNumber: candidate });
    if (!alreadyExists) return candidate;
  }

  throw new AppError(500, 'ORDER_NUMBER_FAILED', 'Could not generate an order number, please retry');
}


export async function checkout(customerId: string, input: CheckoutInput) {
  const shipping = await resolveShippingAddress(customerId, input.shipping);

  const cart = await Cart.findOne({ customer: customerId }).lean();
  if (!cart || cart.items.length === 0) {
    throw AppError.badRequest('Your cart is empty', 'CART_EMPTY');
  }

  const productIds = Array.from(new Set(cart.items.map((item) => String(item.product))));
  const activeProducts = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();

  const approvedSellers = await User.find({
    _id: { $in: activeProducts.map((product) => product.seller) },
    isActive: true,
    'seller.status': 'approved',
  })
    .select('_id')
    .lean();

  const approvedSellerIds = new Set(approvedSellers.map((seller) => String(seller._id)));
  const productsById = new Map(activeProducts.map((product) => [String(product._id), product]));

  const unavailableItems: { itemId: string; reason: string }[] = [];
  const itemsGroupedBySeller = new Map<string, IOrderItem[]>();

  for (const cartItem of cart.items) {
    const product = productsById.get(String(cartItem.product));

    if (!product || !approvedSellerIds.has(String(product.seller))) {
      unavailableItems.push({ itemId: String(cartItem._id), reason: 'This product is no longer available' });
      continue;
    }

    if (!product.sizes.includes(cartItem.size)) {
      unavailableItems.push({
        itemId: String(cartItem._id),
        reason: `Size ${cartItem.size} is no longer offered`,
      });
      continue;
    }

    if (cartItem.color && !product.colors.includes(cartItem.color)) {
      unavailableItems.push({
        itemId: String(cartItem._id),
        reason: `Color ${cartItem.color} is no longer offered`,
      });
      continue;
    }

    const orderLine: IOrderItem = {
      product: product._id,
      name: product.name,
      image: product.image.url,
      unitPrice: product.price,
      quantity: cartItem.quantity,
      size: cartItem.size,
      color: cartItem.color,
    };

    const sellerKey = String(product.seller);
    const currentSellerItems = itemsGroupedBySeller.get(sellerKey) ?? [];
    currentSellerItems.push(orderLine);
    itemsGroupedBySeller.set(sellerKey, currentSellerItems);
  }

  if (unavailableItems.length > 0) {
    throw AppError.conflict(
      'Some items in your cart are no longer available',
      'CART_ITEM_UNAVAILABLE',
      unavailableItems,
    );
  }

  const now = new Date();
  const orderDocs: Partial<IOrder>[] = [];

  for (const [sellerId, items] of itemsGroupedBySeller) {
    const totalPrice = items.reduce((sum, item) => sum + lineTotal(item.unitPrice, item.quantity), 0);
    orderDocs.push({
      orderNumber: await generateUniqueOrderNumber(),
      kind: 'shop',
      customer: new Types.ObjectId(customerId),
      seller: new Types.ObjectId(sellerId),
      items,
      totalPrice,
      status: 'pending',
      paymentMethod: 'cod',
      shipping,
      note: input.note,
      statusHistory: [{ status: 'pending', at: now, by: new Types.ObjectId(customerId) }],
    });
  }

  return withTransaction(async (session) => {
    const createdOrders = await Order.create(orderDocs, { session, ordered: true });
    await Cart.updateOne({ customer: customerId }, { $set: { items: [] } }, { session });
    return createdOrders.map((order) => order.toObject());
  });
}


export async function createCustomOrder(customerId: string, input: CustomOrderInput) {
  const design = await Design.findOne({ _id: input.designId, customer: customerId }).lean();
  if (!design) {
    throw AppError.notFound('Design not found');
  }

  const shipping = await resolveShippingAddress(customerId, input.shipping);
  const unitPrice = unitPriceForDesign(design.color, design.layers.length);

  const order = await Order.create({
    orderNumber: await generateUniqueOrderNumber(),
    kind: 'custom',
    customer: customerId,
    items: [
      {
        name: 'Custom T-shirt',
        unitPrice,
        quantity: input.quantity,
        size: design.size,
        color: design.color,
      },
    ],
    design: design._id,
    designSnapshot: { color: design.color, size: design.size, layers: design.layers },
    totalPrice: lineTotal(unitPrice, input.quantity),
    status: 'pending',
    paymentMethod: 'cod',
    shipping,
    note: input.note,
    statusHistory: [{ status: 'pending', at: new Date(), by: customerId }],
  });

  return order.toObject();
}

/** Restricts order queries to the rows this user role is allowed to see. */
function buildOrderScopeFilter(actor: Actor): FilterQuery<IOrder> {
  if (actor.role === 'customer') return { customer: new Types.ObjectId(actor.userId) };
  if (actor.role === 'seller') return { seller: new Types.ObjectId(actor.userId) };
  return {};
}

export async function listOrders(actor: Actor, query: ListOrdersQuery) {
  const filter = buildOrderScopeFilter(actor);

  if (query.status) filter.status = query.status;
  if (query.kind) filter.kind = query.kind;
  if (query.search) {
    const searchRegex = containsRegex(query.search);
    filter.$or = [{ orderNumber: searchRegex }, { 'items.name': searchRegex }];
  }

  return paginate(Order, filter, {
    page: query.page,
    limit: query.limit,
    populate: ORDER_POPULATE,
  });
}

export async function getOrder(actor: Actor, orderId: string) {
  const order = await Order.findOne({ _id: orderId, ...buildOrderScopeFilter(actor) })
    .populate(ORDER_POPULATE)
    .lean();

  if (!order) {
    throw AppError.notFound('Order not found');
  }

  return order;
}

export async function updateOrderStatus(actor: Actor, orderId: string, input: UpdateOrderStatusInput) {
  const order = await Order.findById(orderId).select('customer seller kind status').lean();
  if (!order) {
    throw AppError.notFound('Order not found');
  }

  assertTransitionAllowed({
    actorRole: actor.role,
    actorId: actor.userId,
    order: {
      customer: String(order.customer),
      seller: order.seller ? String(order.seller) : undefined,
      kind: order.kind,
      status: order.status,
    },
    next: input.status,
    reason: input.reason,
  });

  const now = new Date();
  const fieldsToUpdate: Record<string, unknown> = { status: input.status };
  if (input.status === 'confirmed') fieldsToUpdate.confirmedAt = now;
  if (input.status === 'delivered') fieldsToUpdate.deliveredAt = now;
  if (input.status === 'cancelled') {
    fieldsToUpdate.cancelReason = input.reason ?? 'Cancelled by customer';
  }

  // Compare-and-set on the previous status prevents race conditions when two users update at the same time.
  const updatedOrder = await Order.findOneAndUpdate(
    { _id: orderId, status: order.status },
    {
      $set: fieldsToUpdate,
      $push: {
        statusHistory: { status: input.status, at: now, by: actor.userId, note: input.reason },
      },
    },
    { new: true },
  )
    .populate(ORDER_POPULATE)
    .lean();

  if (!updatedOrder) {
    throw AppError.conflict(
      'This order was just updated by someone else. Please refresh.',
      'STALE_ORDER',
    );
  }

  return updatedOrder;
}
