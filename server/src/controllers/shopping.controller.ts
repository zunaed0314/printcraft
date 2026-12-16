import type { Request, Response } from 'express';
import { getAuth } from '../middlewares/authenticate.js';
import { getValidatedQuery } from '../middlewares/validate.js';
import * as cartService from '../services/cart.service.js';
import * as designService from '../services/design.service.js';
import * as orderService from '../services/order.service.js';
import { AppError } from '../utils/appError.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';
import type { AddCartItemInput, UpdateCartItemInput } from '../validators/cart.validators.js';
import type { DesignBodyInput } from '../validators/design.validators.js';
import type {
  CheckoutInput,
  CustomOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from '../validators/order.validators.js';

/* ---------------------------------- Cart ---------------------------------- */

export async function getCart(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const cart = await cartService.getCart(userId);
  sendSuccess(res, cart);
}

export async function addCartItem(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = req.body as AddCartItemInput;
  const cart = await cartService.addItem(userId, input);
  sendSuccess(res, cart, { status: 201 });
}

export async function updateCartItem(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const itemId = req.params.itemId as string;
  const { quantity } = req.body as UpdateCartItemInput;

  const cart = await cartService.updateItemQuantity(userId, itemId, quantity);
  sendSuccess(res, cart);
}

export async function removeCartItem(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const itemId = req.params.itemId as string;

  const cart = await cartService.removeItem(userId, itemId);
  sendSuccess(res, cart);
}

export async function clearCart(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const cart = await cartService.clearCart(userId);
  sendSuccess(res, cart);
}

/* --------------------------------- Designs -------------------------------- */

export async function uploadDesignAsset(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw AppError.unprocessable('Image file is required', 'FILE_REQUIRED');
  }

  const asset = await designService.uploadDesignAsset(req.file);
  sendSuccess(res, asset, { status: 201 });
}

export async function createDesign(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = req.body as DesignBodyInput;
  const design = await designService.createDesign(userId, input);
  sendSuccess(res, design, { status: 201 });
}

export async function listDesigns(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const { page, limit } = getValidatedQuery<{ page: number; limit: number }>(req);
  const { items, meta } = await designService.listDesigns(userId, page, limit);
  sendSuccess(res, items, { meta });
}

export async function getDesign(req: Request, res: Response): Promise<void> {
  const { userId, role } = getAuth(req);
  const designId = req.params.id as string;
  const design = await designService.getDesign(designId, { userId, role });
  sendSuccess(res, design);
}

export async function updateDesign(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const designId = req.params.id as string;
  const input = req.body as DesignBodyInput;

  const updatedDesign = await designService.updateDesign(designId, userId, input);
  sendSuccess(res, updatedDesign);
}

export async function deleteDesign(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const designId = req.params.id as string;

  await designService.deleteDesign(designId, userId);
  sendNoContent(res);
}

/* --------------------------------- Orders --------------------------------- */

export async function checkout(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = req.body as CheckoutInput;
  const orders = await orderService.checkout(userId, input);
  sendSuccess(res, orders, { status: 201 });
}

export async function createCustomOrder(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = req.body as CustomOrderInput;
  const order = await orderService.createCustomOrder(userId, input);
  sendSuccess(res, order, { status: 201 });
}

export async function listOrders(req: Request, res: Response): Promise<void> {
  const { userId, role } = getAuth(req);
  const query = getValidatedQuery<ListOrdersQuery>(req);
  const { items, meta } = await orderService.listOrders({ userId, role }, query);
  sendSuccess(res, items, { meta });
}

export async function getOrder(req: Request, res: Response): Promise<void> {
  const { userId, role } = getAuth(req);
  const orderId = req.params.id as string;
  const order = await orderService.getOrder({ userId, role }, orderId);
  sendSuccess(res, order);
}

export async function updateOrderStatus(req: Request, res: Response): Promise<void> {
  const { userId, role } = getAuth(req);
  const orderId = req.params.id as string;
  const input = req.body as UpdateOrderStatusInput;

  const updatedOrder = await orderService.updateOrderStatus({ userId, role }, orderId, input);
  sendSuccess(res, updatedOrder);
}
