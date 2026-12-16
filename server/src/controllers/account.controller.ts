import type { Request, Response } from "express";
import { getAuth } from "../middlewares/authenticate.js";
import * as accountService from "../services/account.service.js";
import { AppError } from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import type {
  RegisterSellerInput,
  SetPasswordInput,
  UpdateSellerProfileInput,
} from "../validators/auth.validators.js";

export const getMyAccount = asyncHandler(
  async (req: Request, res: Response) => {
    const { userId } = getAuth(req);
    const account = await accountService.getMyAccount(userId);
    sendSuccess(res, account);
  },
);

export const registerSeller = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw AppError.unprocessable(
        "Company document is required",
        "FILE_REQUIRED",
      );
    }

    const sellerAccount = await accountService.registerSellerAccount(
      req.body as RegisterSellerInput,
      req.file,
    );
    sendSuccess(res, sellerAccount, { status: 201 });
  },
);

export const updateSellerProfile = asyncHandler(
  async (req: Request, res: Response) => {
    const { userId } = getAuth(req);
    const { companyName } = req.body as UpdateSellerProfileInput;
    const updated = await accountService.updateSellerCompanyName(
      userId,
      companyName,
    );
    sendSuccess(res, updated);
  },
);

export const setPassword = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const { newPassword } = req.body as SetPasswordInput;
  const updated = await accountService.setInitialPassword(
    userId,
    req.headers,
    newPassword,
  );
  sendSuccess(res, updated);
});
