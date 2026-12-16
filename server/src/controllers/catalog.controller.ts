import type { Request, Response } from 'express';
import { getAuth } from '../middlewares/authenticate.js';
import * as productService from '../services/product.service.js';
import * as sellerService from '../services/seller.service.js';
import { getMeta } from '../services/meta.service.js';
import { AppError } from '../utils/appError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';
import type {
  CreateProductInput,
  ListMyProductsQuery,
  ListProductsQuery,
  UpdateProductInput,
} from '../validators/product.validators.js';
import type { ListSellersQuery } from '../validators/seller.validators.js';

export const meta = (_req: Request, res: Response) => sendSuccess(res, getMeta());

/* ---------------------------------- shops ---------------------------------- */

export const listSellers = asyncHandler(async (req, res) => {
  const { items, meta } = await sellerService.listPublicSellers(req.query as unknown as ListSellersQuery);
  sendSuccess(res, items, { meta });
});

export const getSeller = asyncHandler(async (req, res) => {
  sendSuccess(res, await sellerService.getPublicSeller(req.params.id as string));
});

export const sellerStats = asyncHandler(async (req, res) => {
  sendSuccess(res, await sellerService.getSellerStats(getAuth(req).userId));
});

/* --------------------------------- products --------------------------------- */

export const listProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listProducts(req.query as unknown as ListProductsQuery);
  sendSuccess(res, items, { meta });
});

export const listMyProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listMyProducts(
    getAuth(req).userId,
    req.query as unknown as ListMyProductsQuery,
  );
  sendSuccess(res, items, { meta });
});

export const getProduct = asyncHandler(async (req, res) => {
  const viewer = req.auth ? { userId: req.auth.userId, role: req.auth.role } : undefined;
  sendSuccess(res, await productService.getProduct(req.params.id as string, viewer));
});

export const createProduct = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw AppError.unprocessable('Product image is required', 'FILE_REQUIRED');
  const product = await productService.createProduct(getAuth(req).userId, req.body as CreateProductInput, file);
  sendSuccess(res, product, { status: 201 });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(
    req.params.id as string,
    getAuth(req).userId,
    req.body as UpdateProductInput,
    req.file,
  );
  sendSuccess(res, product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { userId, role } = getAuth(req);
  await productService.deleteProduct(req.params.id as string, { userId, role });
  sendNoContent(res);
});
