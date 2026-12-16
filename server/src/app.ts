import { toNodeHandler } from 'better-auth/node';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { corsOrigins, env, isProd } from './config/env.js';
import { connectDB } from './db/connection.js';
import { getAuth } from './lib/auth.js';
import { csrfGuard } from './middlewares/csrfGuard.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { globalLimiter } from './middlewares/rateLimit.js';
import { sanitizeRequest } from './middlewares/sanitize.js';
import apiRouter from './routes/index.js';
import { localUploadsDir, storageDriverName } from './services/storage.service.js';
import { AppError } from './utils/appError.js';
import { logger } from './utils/logger.js';

export function createApp(): Express {
  const app = express();

  // 1. Basic server hardening
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  // 2. Structured request logging with correlation IDs
  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const incoming = req.headers['x-request-id'];
        const id = typeof incoming === 'string' && incoming.length <= 64 ? incoming : randomUUID();
        res.setHeader('x-request-id', id);
        return id;
      },
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      autoLogging: { ignore: (req) => req.url === '/api/health' },
    }),
  );

  // 3. Security headers (Helmet)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );

  // 4. Strict CORS allow-list (credentials enabled for Better Auth session cookies)
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        callback(AppError.forbidden('Origin not allowed', 'CORS_FORBIDDEN'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
      maxAge: 600,
    }),
  );

  // 5. Better Auth catch-all handler (Express 5 uses `{*splat}` for wildcard routes)
  app.all('/api/auth/{*splat}', globalLimiter, async (req, res) => {
    await connectDB();
    const betterAuthHandler = toNodeHandler(getAuth());
    await betterAuthHandler(req, res);
  });

  // 6. Body parsers, compression, and cookies for the rest of our Express API
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(cookieParser());

  // 7. Development-only static upload directory (production uses Cloudinary)
  if (storageDriverName === 'local' && !isProd) {
    app.use(
      '/uploads',
      express.static(localUploadsDir, { maxAge: '1h', index: false, dotfiles: 'deny' }),
    );
  }

  // 8. PrintCraft REST API routes (rate limited, CSRF guarded, NoSQL sanitized)
  app.use('/api', globalLimiter, csrfGuard, sanitizeRequest, apiRouter);

  // 9. Consistent 404 + JSON error handler
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
