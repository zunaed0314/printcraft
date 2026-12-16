import { Router } from 'express';
import { meta } from '../controllers/catalog.controller.js';
import { connectDB } from '../db/connection.js';
import { sendSuccess } from '../utils/response.js';
import accountRoutes from './account.routes.js';
import { productRouter, sellerRouter } from './catalog.routes.js';
import { cartRouter, designRouter, orderRouter } from './shopping.routes.js';
import { adminRouter, ratingRouter, reportRouter } from './support.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, { status: 'ok', uptime: Math.round(process.uptime()) });
});

router.get('/health/ready', async (_req, res) => {
  try {
    const db = await connectDB();
    await db.admin().ping();
    sendSuccess(res, { status: 'ready' });
  } catch {
    res.status(503).json({
      success: false,
      error: { code: 'DB_UNAVAILABLE', message: 'Database is not reachable' },
    });
  }
});

router.get('/meta', meta);

router.use('/account', accountRoutes);

// Marketplace features
router.use('/sellers', sellerRouter);
router.use('/products', productRouter);
router.use('/cart', cartRouter);
router.use('/designs', designRouter);
router.use('/orders', orderRouter);
router.use('/reports', reportRouter);
router.use('/ratings', ratingRouter);
router.use('/admin', adminRouter);

export default router;
