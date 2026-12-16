import { getAuth } from '../middlewares/authenticate.js';
import * as adminService from '../services/admin.service.js';
import * as ratingService from '../services/rating.service.js';
import * as reportService from '../services/report.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';
import type { ListSellerRequestsQuery, ListUsersQuery, ReviewSellerInput } from '../validators/admin.validators.js';
import type { UpsertRatingInput } from '../validators/rating.validators.js';
import type { CreateReportInput, ListReportsQuery, UpdateReportInput } from '../validators/report.validators.js';

/* ---------------------------------- reports ---------------------------------- */

export const createReport = asyncHandler(async (req, res) => {
  const { userId, role } = getAuth(req);
  const report = await reportService.createReport(
    { userId, role: role as 'customer' | 'seller' },
    req.body as CreateReportInput,
  );
  sendSuccess(res, report, { status: 201 });
});

export const listMyReports = asyncHandler(async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const { items, meta } = await reportService.listMyReports(getAuth(req).userId, page, limit);
  sendSuccess(res, items, { meta });
});

export const listReports = asyncHandler(async (req, res) => {
  const { items, meta } = await reportService.listReports(req.query as unknown as ListReportsQuery);
  sendSuccess(res, items, { meta });
});

export const updateReport = asyncHandler(async (req, res) => {
  sendSuccess(
    res,
    await reportService.updateReport(req.params.id as string, getAuth(req).userId, req.body as UpdateReportInput),
  );
});

/* ---------------------------------- ratings ---------------------------------- */

export const ratingSummary = asyncHandler(async (_req, res) => {
  sendSuccess(res, await ratingService.getSummary());
});

export const getMyRating = asyncHandler(async (req, res) => {
  sendSuccess(res, (await ratingService.getMyRating(getAuth(req).userId)) ?? null);
});

export const upsertMyRating = asyncHandler(async (req, res) => {
  sendSuccess(res, await ratingService.upsertMyRating(getAuth(req).userId, req.body as UpsertRatingInput));
});

export const listRatings = asyncHandler(async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const { items, meta } = await ratingService.listRatings(page, limit);
  sendSuccess(res, items, { meta });
});

/* ----------------------------------- admin ----------------------------------- */

export const adminStats = asyncHandler(async (_req, res) => {
  sendSuccess(res, await adminService.getStats());
});

export const adminListUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await adminService.listUsers(req.query as unknown as ListUsersQuery);
  sendSuccess(res, items, { meta });
});

export const adminSetUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body as { isActive: boolean };
  sendSuccess(res, await adminService.setUserActive(req.params.id as string, getAuth(req).userId, isActive));
});

export const adminDeleteUser = asyncHandler(async (req, res) => {
  await adminService.deleteUser(req.params.id as string, getAuth(req).userId);
  sendNoContent(res);
});

export const adminListSellerRequests = asyncHandler(async (req, res) => {
  const { items, meta } = await adminService.listSellerRequests(req.query as unknown as ListSellerRequestsQuery);
  sendSuccess(res, items, { meta });
});

export const adminReviewSeller = asyncHandler(async (req, res) => {
  sendSuccess(
    res,
    await adminService.reviewSellerRequest(req.params.id as string, getAuth(req).userId, req.body as ReviewSellerInput),
  );
});
