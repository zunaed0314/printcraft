import type { Request, Response } from 'express';
import { getAuth } from '../middlewares/authenticate.js';
import { getValidatedQuery } from '../middlewares/validate.js';
import { getMeta } from '../services/meta.service.js';
import * as productService from '../services/product.service.js';
import * as sellerService from '../services/seller.service.js';
import { AppError } from '../utils/appError.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';
import type {
  CreateProductInput,
  ListMyProductsQuery,
  ListProductsQuery,
  UpdateProductInput,
} from '../validators/product.validators.js';
import type { ListSellersQuery } from '../validators/seller.validators.js';

export function meta(_req: Request, res: Response): void {
  sendSuccess(res, getMeta());
}

/* ---------------------------------- Shops ---------------------------------- */

export async function listSellers(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ListSellersQuery>(req);
  const { items, meta: pageMeta } = await sellerService.listPublicSellers(query);
  sendSuccess(res, items, { meta: pageMeta });
}

export async function getSeller(req: Request, res: Response): Promise<void> {
  const sellerId = req.params.id as string;
  const seller = await sellerService.getPublicSeller(sellerId);
  sendSuccess(res, seller);
}

export async function sellerStats(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const stats = await sellerService.getSellerStats(userId);
  sendSuccess(res, stats);
}

/* -------------------------------- Products -------------------------------- */

export async function listProducts(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ListProductsQuery>(req);
  const { items, meta: pageMeta } = await productService.listProducts(query);
  sendSuccess(res, items, { meta: pageMeta });
}

export async function listMyProducts(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const query = getValidatedQuery<ListMyProductsQuery>(req);
  const { items, meta: pageMeta } = await productService.listMyProducts(userId, query);
  sendSuccess(res, items, { meta: pageMeta });
}

export async function getProduct(req: Request, res: Response): Promise<void> {
  const productId = req.params.id as string;
  const viewer = req.auth ? { userId: req.auth.userId, role: req.auth.role } : undefined;
  const product = await productService.getProduct(productId, viewer);
  sendSuccess(res, product);
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw AppError.unprocessable('Product image is required', 'FILE_REQUIRED');
  }

  const { userId } = getAuth(req);
  const input = req.body as CreateProductInput;
  const product = await productService.createProduct(userId, input, req.file);
  sendSuccess(res, product, { status: 201 });
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const productId = req.params.id as string;
  const input = req.body as UpdateProductInput;

  const updatedProduct = await productService.updateProduct(productId, userId, input, req.file);
  sendSuccess(res, updatedProduct);
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  const { userId, role } = getAuth(req);
  const productId = req.params.id as string;

  await productService.deleteProduct(productId, { userId, role });
  sendNoContent(res);
}
