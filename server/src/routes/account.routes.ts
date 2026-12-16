import { Router } from 'express';
import * as accountController from '../controllers/account.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { authLimiter, registerLimiter, uploadLimiter } from '../middlewares/rateLimit.js';
import { uploadSingle } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import {
  registerSellerSchema,
  setPasswordSchema,
  updateSellerProfileSchema,
} from '../validators/auth.validators.js';


const router = Router();

router.get('/me', authenticate, accountController.getMyAccount);

router.post(
  '/register-seller',
  registerLimiter,
  uploadLimiter,
  ...uploadSingle({ field: 'document', allowPdf: true, required: true }),
  validate({ body: registerSellerSchema }),
  accountController.registerSeller,
);

router.patch(
  '/seller-profile',
  authenticate,
  authorize('seller'),
  validate({ body: updateSellerProfileSchema }),
  accountController.updateSellerProfile,
);

router.post(
  '/set-password',
  authenticate,
  authLimiter,
  validate({ body: setPasswordSchema }),
  accountController.setPassword,
);

export default router;
