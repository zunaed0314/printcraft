import { Router } from 'express';
import * as ctrl from '../controllers/support.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { paginationSchema } from '../utils/pagination.js';
import {
  listSellerRequestsQuerySchema,
  listUsersQuerySchema,
  reviewSellerSchema,
  setUserStatusSchema,
} from '../validators/admin.validators.js';
import { idParamSchema } from '../validators/common.js';
import { listRatingsQuerySchema, upsertRatingSchema } from '../validators/rating.validators.js';
import { createReportSchema, listReportsQuerySchema, updateReportSchema } from '../validators/report.validators.js';

export const reportRouter = Router();
reportRouter.use(authenticate);
reportRouter.post('/', authorize('customer', 'seller'), validate({ body: createReportSchema }), ctrl.createReport);
reportRouter.get('/mine', authorize('customer', 'seller'), validate({ query: paginationSchema }), ctrl.listMyReports);
reportRouter.get('/', authorize('admin'), validate({ query: listReportsQuerySchema }), ctrl.listReports);
reportRouter.patch(
  '/:id',
  authorize('admin'),
  validate({ params: idParamSchema, body: updateReportSchema }),
  ctrl.updateReport,
);

export const ratingRouter = Router();
ratingRouter.get('/summary', ctrl.ratingSummary);
ratingRouter.get('/me', authenticate, ctrl.getMyRating);
ratingRouter.put('/me', authenticate, authorize('customer', 'seller'), validate({ body: upsertRatingSchema }), ctrl.upsertMyRating);
ratingRouter.get('/', authenticate, authorize('admin'), validate({ query: listRatingsQuerySchema }), ctrl.listRatings);

export const adminRouter = Router();
adminRouter.use(authenticate, authorize('admin'));
adminRouter.get('/stats', ctrl.adminStats);
adminRouter.get('/users', validate({ query: listUsersQuerySchema }), ctrl.adminListUsers);
adminRouter.patch('/users/:id/status', validate({ params: idParamSchema, body: setUserStatusSchema }), ctrl.adminSetUserStatus);
adminRouter.delete('/users/:id', validate({ params: idParamSchema }), ctrl.adminDeleteUser);
adminRouter.get('/seller-requests', validate({ query: listSellerRequestsQuerySchema }), ctrl.adminListSellerRequests);
adminRouter.patch(
  '/seller-requests/:id',
  validate({ params: idParamSchema, body: reviewSellerSchema }),
  ctrl.adminReviewSeller,
);
