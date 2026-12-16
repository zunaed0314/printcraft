import { Router } from 'express';
import * as ctrl from '../controllers/catalog.controller.js';
import { authenticate, optionalAuth } from '../middlewares/authenticate.js';
import { authorize, requireApprovedSeller } from '../middlewares/authorize.js';
import { uploadLimiter } from '../middlewares/rateLimit.js';
import { uploadSingle } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { idParamSchema } from '../validators/common.js';
import {
  createProductSchema,
  listMyProductsQuerySchema,
  listProductsQuerySchema,
  updateProductSchema,
} from '../validators/product.validators.js';
import { listSellersQuerySchema } from '../validators/seller.validators.js';

export const sellerRouter = Router();
// `/me/stats` is declared before `/:id` so "me" is never parsed as an id.
sellerRouter.get('/me/stats', authenticate, requireApprovedSeller, ctrl.sellerStats);
sellerRouter.get('/', validate({ query: listSellersQuerySchema }), ctrl.listSellers);
sellerRouter.get('/:id', validate({ params: idParamSchema }), ctrl.getSeller);

export const productRouter = Router();
productRouter.get('/', validate({ query: listProductsQuerySchema }), ctrl.listProducts);
productRouter.get(
  '/mine',
  authenticate,
  requireApprovedSeller,
  validate({ query: listMyProductsQuerySchema }),
  ctrl.listMyProducts,
);
productRouter.get('/:id', optionalAuth, validate({ params: idParamSchema }), ctrl.getProduct);
productRouter.post(
  '/',
  authenticate,
  requireApprovedSeller,
  uploadLimiter,
  ...uploadSingle({ field: 'image', required: true }),
  validate({ body: createProductSchema }),
  ctrl.createProduct,
);
productRouter.patch(
  '/:id',
  authenticate,
  requireApprovedSeller,
  uploadLimiter,
  ...uploadSingle({ field: 'image' }),
  validate({ params: idParamSchema, body: updateProductSchema }),
  ctrl.updateProduct,
);
productRouter.delete(
  '/:id',
  authenticate,
  authorize('seller', 'admin'),
  validate({ params: idParamSchema }),
  ctrl.deleteProduct,
);
