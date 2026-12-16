import type { Request, Response } from 'express';
import { getAuth } from '../middlewares/authenticate.js';
import { getValidatedQuery } from '../middlewares/validate.js';
import * as adminService from '../services/admin.service.js';
import * as ratingService from '../services/rating.service.js';
import * as reportService from '../services/report.service.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';
import type {
  ListSellerRequestsQuery,
  ListUsersQuery,
  ReviewSellerInput,
} from '../validators/admin.validators.js';
import type { UpsertRatingInput } from '../validators/rating.validators.js';
import type {
  CreateReportInput,
  ListReportsQuery,
  UpdateReportInput,
} from '../validators/report.validators.js';

/* --------------------------------- Reports -------------------------------- */

export async function createReport(req: Request, res: Response): Promise<void> {
  const { userId, role } = getAuth(req);
  const input = req.body as CreateReportInput;

  const report = await reportService.createReport(
    { userId, role: role as 'customer' | 'seller' },
    input,
  );
  sendSuccess(res, report, { status: 201 });
}

export async function listMyReports(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const { page, limit } = getValidatedQuery<{ page: number; limit: number }>(req);
  const { items, meta } = await reportService.listMyReports(userId, page, limit);
  sendSuccess(res, items, { meta });
}

export async function listReports(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ListReportsQuery>(req);
  const { items, meta } = await reportService.listReports(query);
  sendSuccess(res, items, { meta });
}

export async function updateReport(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const reportId = req.params.id as string;
  const input = req.body as UpdateReportInput;

  const updatedReport = await reportService.updateReport(reportId, userId, input);
  sendSuccess(res, updatedReport);
}

/* --------------------------------- Ratings -------------------------------- */

export async function ratingSummary(_req: Request, res: Response): Promise<void> {
  const summary = await ratingService.getSummary();
  sendSuccess(res, summary);
}

export async function getMyRating(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const rating = await ratingService.getMyRating(userId);
  sendSuccess(res, rating ?? null);
}

export async function upsertMyRating(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = req.body as UpsertRatingInput;

  const savedRating = await ratingService.upsertMyRating(userId, input);
  sendSuccess(res, savedRating);
}

export async function listRatings(req: Request, res: Response): Promise<void> {
  const { page, limit } = getValidatedQuery<{ page: number; limit: number }>(req);
  const { items, meta } = await ratingService.listRatings(page, limit);
  sendSuccess(res, items, { meta });
}

/* ---------------------------------- Admin --------------------------------- */

export async function adminStats(_req: Request, res: Response): Promise<void> {
  const stats = await adminService.getStats();
  sendSuccess(res, stats);
}

export async function adminListUsers(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ListUsersQuery>(req);
  const { items, meta } = await adminService.listUsers(query);
  sendSuccess(res, items, { meta });
}

export async function adminSetUserStatus(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const targetUserId = req.params.id as string;
  const { isActive } = req.body as { isActive: boolean };

  const result = await adminService.setUserActive(targetUserId, userId, isActive);
  sendSuccess(res, result);
}

export async function adminDeleteUser(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const targetUserId = req.params.id as string;

  await adminService.deleteUser(targetUserId, userId);
  sendNoContent(res);
}

export async function adminListSellerRequests(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ListSellerRequestsQuery>(req);
  const { items, meta } = await adminService.listSellerRequests(query);
  sendSuccess(res, items, { meta });
}

export async function adminReviewSeller(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const sellerUserId = req.params.id as string;
  const input = req.body as ReviewSellerInput;

  const result = await adminService.reviewSellerRequest(sellerUserId, userId, input);
  sendSuccess(res, result);
}
