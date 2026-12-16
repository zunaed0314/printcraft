
import type { IncomingMessage, ServerResponse } from 'http';
import app from '../src/app.js';
import { connectDB } from '../src/db/connection.js';
import { logger } from '../src/utils/logger.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await connectDB();
  } catch (err) {
    logger.error({ err }, 'Database connection failed');
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: { code: 'DB_UNAVAILABLE', message: 'Service temporarily unavailable' } }));
    return;
  }
  return app(req as never, res as never);
}
