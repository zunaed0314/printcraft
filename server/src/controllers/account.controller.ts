import type { Request, Response } from 'express';
import { getAuth } from '../middlewares/authenticate.js';
import * as accountService from '../services/account.service.js';
import { AppError } from '../utils/appError.js';
import { sendSuccess } from '../utils/response.js';
import type {
  RegisterSellerInput,
  SetPasswordInput,
  UpdateSellerProfileInput,
} from '../validators/auth.validators.js';

/** GET /api/account/me — returns the current user's profile and linked login providers. */
export async function getMyAccount(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const account = await accountService.getMyAccount(userId);
  sendSuccess(res, account);
}

export async function registerSeller(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw AppError.unprocessable('Company document is required', 'FILE_REQUIRED');
  }

  const input = req.body as RegisterSellerInput;
  const sellerAccount = await accountService.registerSellerAccount(input, req.file);
  sendSuccess(res, sellerAccount, { status: 201 });
}

export async function updateSellerProfile(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const { companyName } = req.body as UpdateSellerProfileInput;

  const updatedAccount = await accountService.updateSellerCompanyName(userId, companyName);
  sendSuccess(res, updatedAccount);
}

export async function setPassword(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const { newPassword } = req.body as SetPasswordInput;

  const updatedAccount = await accountService.setInitialPassword(userId, req.headers, newPassword);
  sendSuccess(res, updatedAccount);
}
