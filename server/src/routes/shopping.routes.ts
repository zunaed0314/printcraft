import { Router } from 'express';
import * as ctrl from '../controllers/shopping.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { uploadLimiter } from '../middlewares/rateLimit.js';
import { uploadSingle } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { paginationSchema } from '../utils/pagination.js';
import { addCartItemSchema, cartItemParamSchema, updateCartItemSchema } from '../validators/cart.validators.js';
import { idParamSchema } from '../validators/common.js';
import { designBodySchema } from '../validators/design.validators.js';
import {
  checkoutSchema,
  customOrderSchema,
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from '../validators/order.validators.js';

export const cartRouter = Router();
cartRouter.use(authenticate, authorize('customer'));
cartRouter.get('/', ctrl.getCart);
cartRouter.post('/items', validate({ body: addCartItemSchema }), ctrl.addCartItem);
cartRouter.patch(
  '/items/:itemId',
  validate({ params: cartItemParamSchema, body: updateCartItemSchema }),
  ctrl.updateCartItem,
);
cartRouter.delete('/items/:itemId', validate({ params: cartItemParamSchema }), ctrl.removeCartItem);
cartRouter.delete('/', ctrl.clearCart);

export const designRouter = Router();
designRouter.use(authenticate);
designRouter.post(
  '/assets',
  authorize('customer'),
  uploadLimiter,
  ...uploadSingle({ field: 'file', required: true }),
  ctrl.uploadDesignAsset,
);
designRouter.post('/', authorize('customer'), validate({ body: designBodySchema }), ctrl.createDesign);
designRouter.get('/', authorize('customer'), validate({ query: paginationSchema }), ctrl.listDesigns);
designRouter.get('/:id', authorize('customer', 'admin'), validate({ params: idParamSchema }), ctrl.getDesign);
designRouter.put(
  '/:id',
  authorize('customer'),
  validate({ params: idParamSchema, body: designBodySchema }),
  ctrl.updateDesign,
);
designRouter.delete('/:id', authorize('customer'), validate({ params: idParamSchema }), ctrl.deleteDesign);

export const orderRouter = Router();
orderRouter.use(authenticate);
orderRouter.post('/checkout', authorize('customer'), validate({ body: checkoutSchema }), ctrl.checkout);
orderRouter.post('/custom', authorize('customer'), validate({ body: customOrderSchema }), ctrl.createCustomOrder);
orderRouter.get('/', validate({ query: listOrdersQuerySchema }), ctrl.listOrders);
orderRouter.get('/:id', validate({ params: idParamSchema }), ctrl.getOrder);
orderRouter.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateOrderStatusSchema }),
  ctrl.updateOrderStatus,
);
