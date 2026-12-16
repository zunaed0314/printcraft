import { ObjectId, type Filter, type Sort } from 'mongodb';
import {
  cartsCollection,
  findUsersByIds,
  productsCollection,
  toObjectId,
  usersCollection,
} from '../db/collections.js';
import type { ProductDoc } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import { containsRegex } from '../utils/regex.js';
import type {
  CreateProductInput,
  ListMyProductsQuery,
  ListProductsQuery,
  UpdateProductInput,
} from '../validators/product.validators.js';
import { removeFile, uploadFile } from './storage.service.js';

const SORT_OPTIONS: Record<ListProductsQuery['sort'], Sort> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

type ProductFilters = Pick<ListProductsQuery, 'search' | 'color' | 'size' | 'minPrice' | 'maxPrice'>;

function applyProductFilters(filter: Filter<ProductDoc>, query: ProductFilters): Filter<ProductDoc> {
  if (query.search) filter.name = containsRegex(query.search);
  if (query.color) filter.colors = query.color;
  if (query.size) filter.sizes = query.size;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {
      ...(query.minPrice !== undefined ? { $gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { $lte: query.maxPrice } : {}),
    };
  }

  return filter;
}

/** Public storefront catalogue (returns only active products with basic seller details attached). */
export async function listProducts(query: ListProductsQuery) {
  const filter = applyProductFilters({ isActive: true }, query);
  if (query.seller) {
    filter.seller = toObjectId(query.seller);
  }

  const { items: products, meta } = await paginate(productsCollection(), filter, {
    page: query.page,
    limit: query.limit,
    sort: SORT_OPTIONS[query.sort],
  });

  // Load all matching sellers in one query and attach them to their products.
  const sellersById = await findUsersByIds(
    products.map((product) => product.seller),
    { username: 1, 'seller.companyName': 1, area: 1 },
  );

  const items = products.map((product) => ({
    ...product,
    seller: sellersById.get(product.seller.toString()) ?? null,
  }));

  return { items, meta };
}

/** Seller's own product dashboard (includes both active and hidden products). */
export async function listMyProducts(sellerId: string, query: ListMyProductsQuery) {
  const filter = applyProductFilters({ seller: toObjectId(sellerId) }, query);
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive;
  }

  return paginate(productsCollection(), filter, {
    page: query.page,
    limit: query.limit,
    sort: SORT_OPTIONS[query.sort],
  });
}

/** Loads a single product while hiding inactive products or unapproved shops from regular visitors. */
export async function getProduct(productId: string, viewer?: { userId: string; role: string }) {
  const product = await productsCollection().findOne({ _id: toObjectId(productId) });
  if (!product) {
    throw AppError.notFound('Product not found');
  }

  const seller = await usersCollection().findOne(
    { _id: product.seller },
    { projection: { name: 1, username: 1, isActive: 1, 'seller.companyName': 1, 'seller.status': 1, area: 1 } },
  );

  const isOwner = Boolean(viewer && product.seller.toString() === viewer.userId);
  const isAdmin = viewer?.role === 'admin';
  const sellerIsPublic =
    seller !== null && seller.isActive !== false && seller.seller?.status === 'approved';

  if ((!product.isActive || !sellerIsPublic) && !isOwner && !isAdmin) {
    throw AppError.notFound('Product not found');
  }

  return { ...product, seller };
}

export async function createProduct(
  sellerId: string,
  input: CreateProductInput,
  imageFile: { buffer: Buffer; mimetype: string },
) {
  const storedImage = await uploadFile(imageFile, 'products');
  const now = new Date();

  const newProduct: ProductDoc = {
    _id: new ObjectId(),
    seller: toObjectId(sellerId),
    name: input.name,
    ...(input.description !== undefined ? { description: input.description } : {}),
    price: input.price,
    colors: input.colors,
    sizes: input.sizes,
    image: storedImage,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await productsCollection().insertOne(newProduct);
    return newProduct;
  } catch (err) {
    await removeFile(storedImage);
    throw err;
  }
}

/** Finds a product owned by `sellerId`. Returns 404 (not 403) so other sellers' IDs cannot be guessed. */
async function findOwnedProduct(productId: string, sellerId: string): Promise<ProductDoc> {
  const product = await productsCollection().findOne({
    _id: toObjectId(productId),
    seller: toObjectId(sellerId),
  });

  if (!product) {
    throw AppError.notFound('Product not found');
  }

  return product;
}

export async function updateProduct(
  productId: string,
  sellerId: string,
  input: UpdateProductInput,
  imageFile?: { buffer: Buffer; mimetype: string },
) {
  const existingProduct = await findOwnedProduct(productId, sellerId);
  const previousImage = existingProduct.image;
  const replacementImage = imageFile ? await uploadFile(imageFile, 'products') : undefined;

  const updates: Partial<ProductDoc> = { updatedAt: new Date() };
  if (input.name !== undefined) updates.name = input.name;
  if (input.description !== undefined) updates.description = input.description;
  if (input.price !== undefined) updates.price = input.price;
  if (input.colors !== undefined) updates.colors = input.colors;
  if (input.sizes !== undefined) updates.sizes = input.sizes;
  if (input.isActive !== undefined) updates.isActive = input.isActive;
  if (replacementImage) updates.image = replacementImage;

  let updatedProduct: ProductDoc | null;
  try {
    updatedProduct = await productsCollection().findOneAndUpdate(
      { _id: existingProduct._id },
      { $set: updates },
      { returnDocument: 'after' },
    );
  } catch (err) {
    await removeFile(replacementImage);
    throw err;
  }

  if (!updatedProduct) {
    await removeFile(replacementImage);
    throw AppError.notFound('Product not found');
  }

  if (replacementImage) {
    await removeFile(previousImage);
  }

  return updatedProduct;
}

export async function deleteProduct(productId: string, actor: { userId: string; role: string }) {
  const product =
    actor.role === 'admin'
      ? await productsCollection().findOne({ _id: toObjectId(productId) })
      : await findOwnedProduct(productId, actor.userId);

  if (!product) {
    throw AppError.notFound('Product not found');
  }

  await productsCollection().deleteOne({ _id: product._id });

  // Remove the deleted product from every cart so customers never try to check out a missing item.
  await cartsCollection().updateMany(
    { 'items.product': product._id },
    {
      $pull: { items: { product: product._id } },
      $set: { updatedAt: new Date() },
    },
  );

  await removeFile(product.image);
}
