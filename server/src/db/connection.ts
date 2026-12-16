import dns from "node:dns";
import mongoose from "mongoose";
import { env, isProd } from "../config/env.js";
import { resetAuthInstance } from "../lib/auth.js";
import { logger } from "../utils/logger.js";


declare global {
  var __pcMongo:
    | { conn?: typeof mongoose; promise?: Promise<typeof mongoose> }
    | undefined;
}

const cache = (globalThis.__pcMongo ??= {});

function configureDnsForAtlasSrv(): void {
  if (isProd || !env.MONGODB_URI.startsWith("mongodb+srv://")) return;
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);
  } catch (err) {
    logger.warn({ err }, "Could not override DNS servers; using system DNS");
  }
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (!cache.promise) {
	configureDnsForAtlasSrv();
    mongoose.set("strictQuery", true);
    cache.promise = mongoose
      .connect(env.MONGODB_URI, {
        maxPoolSize: env.NODE_ENV === "production" ? 10 : 20,
        serverSelectionTimeoutMS: 8_000,
        socketTimeoutMS: 45_000,
        autoIndex: true,
      })
      .then((mongooseInstance) => {
        logger.info("MongoDB connected");
        return mongooseInstance;
      });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = undefined;
    throw err;
  }

  return cache.conn;
}

export async function disconnectDB(): Promise<void> {
  resetAuthInstance();
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  cache.conn = undefined;
  cache.promise = undefined;
}
