import { Types, type FilterQuery } from 'mongoose';
import { Cart, Product, type IProduct } from '../models/index.js';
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

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
} as const;

type ProductFilters = Pick<ListProductsQuery, 'search' | 'color' | 'size' | 'minPrice' | 'maxPrice'>;

function applyProductFilters(filter: FilterQuery<IProduct>, query: ProductFilters) {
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

const SELLER_POPULATE = {
  path: 'seller',
  select: 'name username isActive seller.companyName seller.status area',
};

/** Public storefront catalogue (returns only active products). */
export async function listProducts(query: ListProductsQuery) {
  const filter = applyProductFilters({ isActive: true }, query);
  if (query.seller) {
    filter.seller = new Types.ObjectId(query.seller);
  }

  return paginate(Product, filter, {
    page: query.page,
    limit: query.limit,
    sort: SORT_OPTIONS[query.sort],
    populate: { path: 'seller', select: 'username seller.companyName area' },
  });
}

/** Seller's own product dashboard (includes both active and hidden products). */
export async function listMyProducts(sellerId: string, query: ListMyProductsQuery) {
  const filter = applyProductFilters({ seller: new Types.ObjectId(sellerId) }, query);
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive;
  }

  return paginate(Product, filter, {
    page: query.page,
    limit: query.limit,
    sort: SORT_OPTIONS[query.sort],
  });
}

/** Fetches a single product while hiding inactive products/shops from regular visitors. */
export async function getProduct(productId: string, viewer?: { userId: string; role: string }) {
  const product = await Product.findById(productId).populate(SELLER_POPULATE).lean();
  if (!product) {
    throw AppError.notFound('Product not found');
  }

  const populatedSeller = product.seller as unknown as
    | { _id?: unknown; isActive?: boolean; seller?: { status?: string } }
    | null;

  const ownerId = populatedSeller?._id ? String(populatedSeller._id) : null;
  const isOwner = Boolean(ownerId && viewer?.userId === ownerId);
  const isAdmin = viewer?.role === 'admin';
  const sellerIsPublic =
    populatedSeller !== null &&
    populatedSeller.isActive !== false &&
    populatedSeller.seller?.status === 'approved';

  if ((!product.isActive || !sellerIsPublic) && !isOwner && !isAdmin) {
    throw AppError.notFound('Product not found');
  }

  return product;
}

export async function createProduct(
  sellerId: string,
  input: CreateProductInput,
  imageFile: { buffer: Buffer; mimetype: string },
) {
  const storedImage = await uploadFile(imageFile, 'products');

  try {
    return await Product.create({ ...input, seller: sellerId, image: storedImage });
  } catch (err) {
    await removeFile(storedImage);
    throw err;
  }
}

/** Finds a product owned by `sellerId`. Returns 404 (not 403) so other sellers' IDs cannot be probed. */
async function findOwnedProduct(productId: string, sellerId: string) {
  const product = await Product.findById(productId);
  if (!product || String(product.seller) !== sellerId) {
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
  const product = await findOwnedProduct(productId, sellerId);
  const previousImage = product.image;

  const replacementImage = imageFile ? await uploadFile(imageFile, 'products') : undefined;

  try {
    Object.assign(product, input);
    if (replacementImage) {
      product.image = replacementImage;
    }
    await product.save();
  } catch (err) {
    await removeFile(replacementImage);
    throw err;
  }

  if (replacementImage) {
    await removeFile(previousImage);
  }

  return product;
}

export async function deleteProduct(productId: string, actor: { userId: string; role: string }) {
  const product =
    actor.role === 'admin'
      ? await Product.findById(productId)
      : await findOwnedProduct(productId, actor.userId);

  if (!product) {
    throw AppError.notFound('Product not found');
  }

  await product.deleteOne();

  // Remove the deleted product from every cart so customers never try to check out a missing item.
  await Cart.updateMany(
    { 'items.product': product._id },
    { $pull: { items: { product: product._id } } },
  );

  await removeFile(product.image);
}
