import { LIMITS } from '../config/constants.js';
import { Cart, Product, User, type ICartItem } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import type { AddCartItemInput } from '../validators/cart.validators.js';

interface PopulatedSeller {
  _id: unknown;
  isActive?: boolean;
  seller?: { companyName?: string; status?: string };
}

interface PopulatedProduct {
  _id: unknown;
  name: string;
  price: number;
  image: { url: string };
  isActive: boolean;
  sizes: string[];
  colors: string[];
  seller: PopulatedSeller | null;
}


export async function getCart(customerId: string) {
  const cart = await Cart.findOne({ customer: customerId })
    .populate({
      path: 'items.product',
      select: 'name price image.url isActive sizes colors seller',
      populate: { path: 'seller', select: 'isActive seller.companyName seller.status' },
    })
    .lean();

  const items = (cart?.items ?? []).map((cartItem) => {
    const product = cartItem.product as unknown as PopulatedProduct | null;
    const sellerIsApproved =
      Boolean(product?.seller) &&
      product?.seller?.isActive !== false &&
      product?.seller?.seller?.status === 'approved';
    const sizeStillOffered = Boolean(product?.sizes.includes(cartItem.size));
    const colorStillOffered = !cartItem.color || Boolean(product?.colors.includes(cartItem.color));

    const available = Boolean(product?.isActive) && sellerIsApproved && sizeStillOffered && colorStillOffered;
    const unitPrice = available && product ? product.price : 0;

    return {
      id: cartItem._id,
      productId: product?._id ?? null,
      name: product?.name ?? 'Unavailable product',
      image: product?.image?.url ?? null,
      shop: product?.seller?.seller?.companyName ?? null,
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

export async function addItem(customerId: string, input: AddCartItemInput) {
  const product = await Product.findOne({ _id: input.productId, isActive: true }).lean();
  if (!product) {
    throw AppError.notFound('This product is no longer available');
  }

  // Also confirm the shop owner is still active and approved.
  const activeSeller = await User.exists({
    _id: product.seller,
    role: 'seller',
    isActive: true,
    'seller.status': 'approved',
  });
  if (!activeSeller) {
    throw AppError.notFound('This product is no longer available');
  }

  if (!product.sizes.includes(input.size)) {
    throw AppError.unprocessable('That size is not offered for this product', 'INVALID_SIZE');
  }
  if (input.color && !product.colors.includes(input.color)) {
    throw AppError.unprocessable('That color is not offered for this product', 'INVALID_COLOR');
  }

  const cart =
    (await Cart.findOne({ customer: customerId })) ?? new Cart({ customer: customerId, items: [] });

  const existingLine = cart.items.find(
    (item) =>
      String(item.product) === input.productId &&
      item.size === input.size &&
      (item.color ?? '') === (input.color ?? ''),
  );

  if (existingLine) {
    existingLine.quantity = Math.min(existingLine.quantity + input.quantity, LIMITS.maxItemQuantity);
  } else {
    if (cart.items.length >= LIMITS.maxCartItems) {
      throw AppError.unprocessable(
        `Your cart can hold at most ${LIMITS.maxCartItems} different items`,
        'CART_FULL',
      );
    }

    cart.items.push({
      product: product._id,
      size: input.size,
      color: input.color,
      quantity: input.quantity,
    } as ICartItem);
  }

  await cart.save();
  return getCart(customerId);
}

export async function updateItemQuantity(customerId: string, itemId: string, quantity: number) {
  const result = await Cart.updateOne(
    { customer: customerId, 'items._id': itemId },
    { $set: { 'items.$.quantity': quantity } },
  );

  if (result.matchedCount === 0) {
    throw AppError.notFound('Cart item not found');
  }

  return getCart(customerId);
}

export async function removeItem(customerId: string, itemId: string) {
  const result = await Cart.updateOne(
    { customer: customerId },
    { $pull: { items: { _id: itemId } } },
  );

  if (result.matchedCount === 0) {
    throw AppError.notFound('Cart not found');
  }

  return getCart(customerId);
}

export async function clearCart(customerId: string) {
  await Cart.updateOne({ customer: customerId }, { $set: { items: [] } });
  return getCart(customerId);
}
