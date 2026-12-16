import { getAuth } from '../middlewares/authenticate.js';
import * as cartService from '../services/cart.service.js';
import * as designService from '../services/design.service.js';
import * as orderService from '../services/order.service.js';
import { AppError } from '../utils/appError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';
import type { AddCartItemInput, UpdateCartItemInput } from '../validators/cart.validators.js';
import type { DesignBodyInput } from '../validators/design.validators.js';
import type {
  CheckoutInput,
  CustomOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from '../validators/order.validators.js';

/* ----------------------------------- cart ----------------------------------- */

export const getCart = asyncHandler(async (req, res) => {
  sendSuccess(res, await cartService.getCart(getAuth(req).userId));
});

export const addCartItem = asyncHandler(async (req, res) => {
  sendSuccess(res, await cartService.addItem(getAuth(req).userId, req.body as AddCartItemInput), { status: 201 });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body as UpdateCartItemInput;
  sendSuccess(res, await cartService.updateItemQuantity(getAuth(req).userId, req.params.itemId as string, quantity));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  sendSuccess(res, await cartService.removeItem(getAuth(req).userId, req.params.itemId as string));
});

export const clearCart = asyncHandler(async (req, res) => {
  sendSuccess(res, await cartService.clearCart(getAuth(req).userId));
});

/* ---------------------------------- designs ---------------------------------- */

export const uploadDesignAsset = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.unprocessable('Image file is required', 'FILE_REQUIRED');
  sendSuccess(res, await designService.uploadDesignAsset(req.file), { status: 201 });
});

export const createDesign = asyncHandler(async (req, res) => {
  sendSuccess(res, await designService.createDesign(getAuth(req).userId, req.body as DesignBodyInput), { status: 201 });
});

export const listDesigns = asyncHandler(async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const { items, meta } = await designService.listDesigns(getAuth(req).userId, page, limit);
  sendSuccess(res, items, { meta });
});

export const getDesign = asyncHandler(async (req, res) => {
  const { userId, role } = getAuth(req);
  sendSuccess(res, await designService.getDesign(req.params.id as string, { userId, role }));
});

export const updateDesign = asyncHandler(async (req, res) => {
  sendSuccess(
    res,
    await designService.updateDesign(req.params.id as string, getAuth(req).userId, req.body as DesignBodyInput),
  );
});

export const deleteDesign = asyncHandler(async (req, res) => {
  await designService.deleteDesign(req.params.id as string, getAuth(req).userId);
  sendNoContent(res);
});

/* ----------------------------------- orders ----------------------------------- */

export const checkout = asyncHandler(async (req, res) => {
  sendSuccess(res, await orderService.checkout(getAuth(req).userId, req.body as CheckoutInput), { status: 201 });
});

export const createCustomOrder = asyncHandler(async (req, res) => {
  sendSuccess(res, await orderService.createCustomOrder(getAuth(req).userId, req.body as CustomOrderInput), {
    status: 201,
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { userId, role } = getAuth(req);
  const { items, meta } = await orderService.listOrders({ userId, role }, req.query as unknown as ListOrdersQuery);
  sendSuccess(res, items, { meta });
});

export const getOrder = asyncHandler(async (req, res) => {
  const { userId, role } = getAuth(req);
  sendSuccess(res, await orderService.getOrder({ userId, role }, req.params.id as string));
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { userId, role } = getAuth(req);
  sendSuccess(
    res,
    await orderService.updateOrderStatus({ userId, role }, req.params.id as string, req.body as UpdateOrderStatusInput),
  );
});
