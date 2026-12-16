import type { Server } from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './db/connection.js';
import { logger } from './utils/logger.js';

let server: Server | undefined;

async function main() {
  await connectDB();
  server = app.listen(env.PORT, () => logger.info(`PrintCraft API listening on http://localhost:${env.PORT}`));
}

async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down gracefully`);
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  server?.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => logger.error({ reason }, 'Unhandled promise rejection'));
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  process.exit(1);
});

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
