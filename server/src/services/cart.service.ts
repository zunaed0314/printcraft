import { ObjectId } from 'mongodb';
import { LIMITS } from '../config/constants.js';
import {
  cartsCollection,
  findUsersByIds,
  productsCollection,
  toObjectId,
  usersCollection,
} from '../db/collections.js';
import type { CartDoc, CartItem } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import type { AddCartItemInput } from '../validators/cart.validators.js';


export async function getCart(customerId: string) {
  const cart = await cartsCollection().findOne({ customer: toObjectId(customerId) });

  if (!cart || cart.items.length === 0) {
    return { items: [], subtotal: 0, count: 0 };
  }

  // Fetch all products in the cart in one query, then fetch their sellers in one query.
  const productIds = Array.from(new Set(cart.items.map((item) => item.product.toString()))).map(
    (id) => new ObjectId(id),
  );

  const products = await productsCollection()
    .find(
      { _id: { $in: productIds } },
      { projection: { name: 1, price: 1, 'image.url': 1, isActive: 1, sizes: 1, colors: 1, seller: 1 } },
    )
    .toArray();

  const productsById = new Map(products.map((product) => [product._id.toString(), product]));
  const sellersById = await findUsersByIds(
    products.map((product) => product.seller),
    { isActive: 1, 'seller.companyName': 1, 'seller.status': 1 },
  );

  const items = cart.items.map((cartItem) => {
    const product = productsById.get(cartItem.product.toString()) ?? null;
    const seller = product ? (sellersById.get(product.seller.toString()) ?? null) : null;

    const sellerIsApproved =
      seller !== null && seller.isActive !== false && seller.seller?.status === 'approved';
    const sizeStillOffered = Boolean(product?.sizes.includes(cartItem.size));
    const colorStillOffered = !cartItem.color || Boolean(product?.colors.includes(cartItem.color));

    const available = Boolean(product?.isActive) && sellerIsApproved && sizeStillOffered && colorStillOffered;
    const unitPrice = available && product ? product.price : 0;

    return {
      id: cartItem._id,
      productId: product?._id ?? null,
      name: product?.name ?? 'Unavailable product',
      image: product?.image?.url ?? null,
      shop: seller?.seller?.companyName ?? null,
      size: cartItem.size,
      color: cartItem.color,
      quantity: cartItem.quantity,
      unitPrice,
      lineTotal: unitPrice * cartItem.quantity,
      available,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + (item.available ? item.lineTotal : 0), 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return { items, subtotal, count };
}

/** Adds an item to the customer's cart after checking product, seller, size, and color validity. */
export async function addItem(customerId: string, input: AddCartItemInput) {
  const productObjectId = toObjectId(input.productId);
  const customerObjectId = toObjectId(customerId);

  const product = await productsCollection().findOne({ _id: productObjectId, isActive: true });
  if (!product) {
    throw AppError.notFound('This product is no longer available');
  }

  // Confirm the shop owner is still active and approved.
  const activeSeller = await usersCollection().findOne(
    {
      _id: product.seller,
      role: 'seller',
      isActive: true,
      'seller.status': 'approved',
    },
    { projection: { _id: 1 } },
  );

  if (!activeSeller) {
    throw AppError.notFound('This product is no longer available');
  }

  if (!product.sizes.includes(input.size)) {
    throw AppError.unprocessable('That size is not offered for this product', 'INVALID_SIZE');
  }

  if (input.color && !product.colors.includes(input.color)) {
    throw AppError.unprocessable('That color is not offered for this product', 'INVALID_COLOR');
  }

  const now = new Date();
  const existingCart = await cartsCollection().findOne({ customer: customerObjectId });

  if (!existingCart) {
    const newCart: CartDoc = {
      _id: new ObjectId(),
      customer: customerObjectId,
      items: [
        {
          _id: new ObjectId(),
          product: product._id,
          size: input.size,
          ...(input.color ? { color: input.color } : {}),
          quantity: input.quantity,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    await cartsCollection().insertOne(newCart);
    return getCart(customerId);
  }

  const updatedItems: CartItem[] = [...existingCart.items];
  const matchingItem = updatedItems.find(
    (item) =>
      item.product.toString() === input.productId &&
      item.size === input.size &&
      (item.color ?? '') === (input.color ?? ''),
  );

  if (matchingItem) {
    matchingItem.quantity = Math.min(matchingItem.quantity + input.quantity, LIMITS.maxItemQuantity);
  } else {
    if (updatedItems.length >= LIMITS.maxCartItems) {
      throw AppError.unprocessable(
        `Your cart can hold at most ${LIMITS.maxCartItems} different items`,
        'CART_FULL',
      );
    }

    updatedItems.push({
      _id: new ObjectId(),
      product: product._id,
      size: input.size,
      ...(input.color ? { color: input.color } : {}),
      quantity: input.quantity,
    });
  }

  await cartsCollection().updateOne(
    { _id: existingCart._id },
    { $set: { items: updatedItems, updatedAt: now } },
  );

  return getCart(customerId);
}

export async function updateItemQuantity(customerId: string, itemId: string, quantity: number) {
  const result = await cartsCollection().updateOne(
    { customer: toObjectId(customerId), 'items._id': toObjectId(itemId) },
    { $set: { 'items.$.quantity': quantity, updatedAt: new Date() } },
  );

  if (result.matchedCount === 0) {
    throw AppError.notFound('Cart item not found');
  }

  return getCart(customerId);
}

export async function removeItem(customerId: string, itemId: string) {
  const result = await cartsCollection().updateOne(
    { customer: toObjectId(customerId) },
    {
      $pull: { items: { _id: toObjectId(itemId) } },
      $set: { updatedAt: new Date() },
    },
  );

  if (result.matchedCount === 0) {
    throw AppError.notFound('Cart not found');
  }

  return getCart(customerId);
}

export async function clearCart(customerId: string) {
  await cartsCollection().updateOne(
    { customer: toObjectId(customerId) },
    { $set: { items: [], updatedAt: new Date() } },
  );

  return getCart(customerId);
}
