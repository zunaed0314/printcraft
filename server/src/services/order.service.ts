import { ObjectId, type Filter } from 'mongodb';
import type { Role } from '../config/constants.js';
import {
  cartsCollection,
  designsCollection,
  findUsersByIds,
  ordersCollection,
  productsCollection,
  toObjectId,
  usersCollection,
} from '../db/collections.js';
import { withTransaction } from '../db/transaction.js';
import type { OrderDoc, OrderItem } from '../models/index.js';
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

async function attachOrderUsers(orders: OrderDoc[]) {
  if (orders.length === 0) return [];

  const [customersById, sellersById] = await Promise.all([
    findUsersByIds(
      orders.map((order) => order.customer),
      { name: 1, username: 1, phone: 1 },
    ),
    findUsersByIds(
      orders.map((order) => order.seller),
      { name: 1, username: 1, 'seller.companyName': 1 },
    ),
  ]);

  return orders.map((order) => ({
    ...order,
    customer: customersById.get(order.customer.toString()) ?? null,
    seller: order.seller ? (sellersById.get(order.seller.toString()) ?? null) : undefined,
  }));
}

async function resolveShippingAddress(customerId: string, override?: CheckoutInput['shipping']) {
  if (override) return override;

  const user = await usersCollection().findOne(
    { _id: toObjectId(customerId) },
    { projection: { phone: 1, address: 1, area: 1 } },
  );

  if (!user?.phone || !user.address || !user.area) {
    throw AppError.unprocessable(
      'Add your phone number, address and area (in your profile) or enter a delivery address to place an order',
      'SHIPPING_REQUIRED',
      [{ field: 'shipping', message: 'Delivery details are required' }],
    );
  }

  return { phone: user.phone, address: user.address, area: user.area };
}

async function generateUniqueOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate = generateOrderNumber();
    const existing = await ordersCollection().findOne(
      { orderNumber: candidate },
      { projection: { _id: 1 } },
    );
    if (!existing) return candidate;
  }

  throw new AppError(500, 'ORDER_NUMBER_FAILED', 'Could not generate an order number, please retry');
}


export async function checkout(customerId: string, input: CheckoutInput) {
  const customerObjectId = toObjectId(customerId);
  const shipping = await resolveShippingAddress(customerId, input.shipping);

  const cart = await cartsCollection().findOne({ customer: customerObjectId });
  if (!cart || cart.items.length === 0) {
    throw AppError.badRequest('Your cart is empty', 'CART_EMPTY');
  }

  const productIds = Array.from(new Set(cart.items.map((item) => item.product.toString()))).map(
    (id) => new ObjectId(id),
  );

  const activeProducts = await productsCollection()
    .find({ _id: { $in: productIds }, isActive: true })
    .toArray();

  const sellerIds = Array.from(new Set(activeProducts.map((product) => product.seller.toString()))).map(
    (id) => new ObjectId(id),
  );

  const approvedSellers = await usersCollection()
    .find(
      { _id: { $in: sellerIds }, isActive: true, 'seller.status': 'approved' },
      { projection: { _id: 1 } },
    )
    .toArray();

  const approvedSellerIds = new Set(approvedSellers.map((seller) => seller._id.toString()));
  const productsById = new Map(activeProducts.map((product) => [product._id.toString(), product]));

  const unavailableItems: { itemId: string; reason: string }[] = [];
  const itemsGroupedBySeller = new Map<string, OrderItem[]>();

  for (const cartItem of cart.items) {
    const product = productsById.get(cartItem.product.toString());

    if (!product || !approvedSellerIds.has(product.seller.toString())) {
      unavailableItems.push({
        itemId: cartItem._id.toString(),
        reason: 'This product is no longer available',
      });
      continue;
    }

    if (!product.sizes.includes(cartItem.size)) {
      unavailableItems.push({
        itemId: cartItem._id.toString(),
        reason: `Size ${cartItem.size} is no longer offered`,
      });
      continue;
    }

    if (cartItem.color && !product.colors.includes(cartItem.color)) {
      unavailableItems.push({
        itemId: cartItem._id.toString(),
        reason: `Color ${cartItem.color} is no longer offered`,
      });
      continue;
    }

    const orderLine: OrderItem = {
      product: product._id,
      name: product.name,
      image: product.image.url,
      unitPrice: product.price,
      quantity: cartItem.quantity,
      size: cartItem.size,
      ...(cartItem.color ? { color: cartItem.color } : {}),
    };

    const sellerKey = product.seller.toString();
    const sellerItems = itemsGroupedBySeller.get(sellerKey) ?? [];
    sellerItems.push(orderLine);
    itemsGroupedBySeller.set(sellerKey, sellerItems);
  }

  if (unavailableItems.length > 0) {
    throw AppError.conflict(
      'Some items in your cart are no longer available',
      'CART_ITEM_UNAVAILABLE',
      unavailableItems,
    );
  }

  const now = new Date();
  const orderDocs: OrderDoc[] = [];

  for (const [sellerId, items] of itemsGroupedBySeller) {
    const totalPrice = items.reduce((sum, item) => sum + lineTotal(item.unitPrice, item.quantity), 0);
    orderDocs.push({
      _id: new ObjectId(),
      orderNumber: await generateUniqueOrderNumber(),
      kind: 'shop',
      customer: customerObjectId,
      seller: new ObjectId(sellerId),
      items,
      totalPrice,
      status: 'pending',
      paymentMethod: 'cod',
      shipping,
      ...(input.note ? { note: input.note } : {}),
      statusHistory: [{ status: 'pending', at: now, by: customerObjectId }],
      createdAt: now,
      updatedAt: now,
    });
  }

  return withTransaction(async (session) => {
    await ordersCollection().insertMany(orderDocs, { session, ordered: true });
    await cartsCollection().updateOne(
      { customer: customerObjectId },
      { $set: { items: [], updatedAt: now } },
      { session },
    );
    return orderDocs;
  });
}

export async function createCustomOrder(customerId: string, input: CustomOrderInput) {
  const customerObjectId = toObjectId(customerId);
  const design = await designsCollection().findOne({
    _id: toObjectId(input.designId),
    customer: customerObjectId,
  });

  if (!design) {
    throw AppError.notFound('Design not found');
  }

  const shipping = await resolveShippingAddress(customerId, input.shipping);
  const unitPrice = unitPriceForDesign(design.color, design.layers.length);
  const now = new Date();

  const newOrder: OrderDoc = {
    _id: new ObjectId(),
    orderNumber: await generateUniqueOrderNumber(),
    kind: 'custom',
    customer: customerObjectId,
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
    designSnapshot: {
      color: design.color,
      size: design.size,
      layers: design.layers,
    },
    totalPrice: lineTotal(unitPrice, input.quantity),
    status: 'pending',
    paymentMethod: 'cod',
    shipping,
    ...(input.note ? { note: input.note } : {}),
    statusHistory: [{ status: 'pending', at: now, by: customerObjectId }],
    createdAt: now,
    updatedAt: now,
  };

  await ordersCollection().insertOne(newOrder);
  return newOrder;
}

/** Restricts order queries to only the rows the current role is allowed to see. */
function buildOrderScopeFilter(actor: Actor): Filter<OrderDoc> {
  if (actor.role === 'customer') return { customer: toObjectId(actor.userId) };
  if (actor.role === 'seller') return { seller: toObjectId(actor.userId) };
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

  const { items: rawOrders, meta } = await paginate(ordersCollection(), filter, {
    page: query.page,
    limit: query.limit,
  });

  const items = await attachOrderUsers(rawOrders);
  return { items, meta };
}

export async function getOrder(actor: Actor, orderId: string) {
  const order = await ordersCollection().findOne({
    _id: toObjectId(orderId),
    ...buildOrderScopeFilter(actor),
  });

  if (!order) {
    throw AppError.notFound('Order not found');
  }

  const [populatedOrder] = await attachOrderUsers([order]);
  return populatedOrder;
}

export async function updateOrderStatus(actor: Actor, orderId: string, input: UpdateOrderStatusInput) {
  const orderObjectId = toObjectId(orderId);
  const existingOrder = await ordersCollection().findOne(
    { _id: orderObjectId },
    { projection: { customer: 1, seller: 1, kind: 1, status: 1 } },
  );

  if (!existingOrder) {
    throw AppError.notFound('Order not found');
  }

  assertTransitionAllowed({
    actorRole: actor.role,
    actorId: actor.userId,
    order: {
      customer: existingOrder.customer.toString(),
      seller: existingOrder.seller?.toString(),
      kind: existingOrder.kind,
      status: existingOrder.status,
    },
    next: input.status,
    reason: input.reason,
  });

  const now = new Date();
  const fieldsToUpdate: Partial<OrderDoc> = {
    status: input.status,
    updatedAt: now,
  };

  if (input.status === 'confirmed') fieldsToUpdate.confirmedAt = now;
  if (input.status === 'delivered') fieldsToUpdate.deliveredAt = now;
  if (input.status === 'cancelled') {
    fieldsToUpdate.cancelReason = input.reason ?? 'Cancelled by customer';
  }

  // Compare-and-set on the previous status prevents race conditions when two users update at once.
  const updatedOrder = await ordersCollection().findOneAndUpdate(
    { _id: orderObjectId, status: existingOrder.status },
    {
      $set: fieldsToUpdate,
      $push: {
        statusHistory: {
          status: input.status,
          at: now,
          by: toObjectId(actor.userId),
          ...(input.reason ? { note: input.reason } : {}),
        },
      },
    },
    { returnDocument: 'after' },
  );

  if (!updatedOrder) {
    throw AppError.conflict(
      'This order was just updated by someone else. Please refresh.',
      'STALE_ORDER',
    );
  }

  const [populatedOrder] = await attachOrderUsers([updatedOrder]);
  return populatedOrder;
}
