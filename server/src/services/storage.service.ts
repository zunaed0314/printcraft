import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env, isProd } from '../config/env.js';
import type { IStoredFile } from '../models/shared.js';
import { AppError } from '../utils/appError.js';
import { detectFileType } from '../utils/fileType.js';
import { logger } from '../utils/logger.js';

export type StorageFolder = 'products' | 'sellers' | 'designs';

interface UploadInput {
  buffer: Buffer;
  mimetype: string;
}

interface StorageDriver {
  upload(file: UploadInput, folder: StorageFolder): Promise<IStoredFile>;
  remove(file: Pick<IStoredFile, 'publicId' | 'resourceType'>): Promise<void>;
  owns(url: string): boolean;
}

/* ------------------------------ Cloudinary ------------------------------ */

function createCloudinaryDriver(): StorageDriver {
  cloudinary.config({ secure: true }); // credentials are read from CLOUDINARY_URL
  const cloudName = cloudinary.config().cloud_name as string | undefined;

  return {
    upload(file, folder) {
      return new Promise<IStoredFile>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: `printcraft/${folder}`, resource_type: 'auto', overwrite: false },
          (err, result) => {
            if (err || !result) return reject(err ?? new Error('Cloudinary returned no result'));
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              resourceType: result.resource_type,
              mimeType: file.mimetype,
              bytes: result.bytes,
            });
          },
        );
        stream.end(file.buffer);
      });
    },
    async remove({ publicId, resourceType }) {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType ?? 'image' });
    },
    owns(url) {
      return !!cloudName && url.startsWith(`https://res.cloudinary.com/${cloudName}/`);
    },
  };
}

/* ------------------------- Local disk (development) ------------------------- */

const LOCAL_ROOT = path.resolve(process.cwd(), 'uploads');
export const localUploadsDir = LOCAL_ROOT;

function createLocalDriver(): StorageDriver {
  return {
    async upload(file, folder) {
      const detected = detectFileType(file.buffer);
      const ext = detected?.ext ?? 'bin';
      const name = `${randomUUID()}.${ext}`;
      const dir = path.join(LOCAL_ROOT, folder);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, name), file.buffer);
      return {
        url: `/uploads/${folder}/${name}`,
        publicId: `${folder}/${name}`,
        resourceType: 'local',
        mimeType: file.mimetype,
        bytes: file.buffer.length,
      };
    },
    async remove({ publicId }) {
      const target = path.resolve(LOCAL_ROOT, publicId);
      if (!target.startsWith(LOCAL_ROOT + path.sep)) return; // path traversal guard
      await fs.rm(target, { force: true });
    },
    owns(url) {
      return url.startsWith('/uploads/designs/');
    },
  };
}

const driver: StorageDriver = env.CLOUDINARY_URL ? createCloudinaryDriver() : createLocalDriver();
export const storageDriverName = env.CLOUDINARY_URL ? 'cloudinary' : 'local';

if (!env.CLOUDINARY_URL && !isProd) {
  logger.warn('CLOUDINARY_URL not set - storing uploads on local disk (development only)');
}

/* -------------------------------- Public API -------------------------------- */

export async function uploadFile(file: UploadInput, folder: StorageFolder): Promise<IStoredFile> {
  try {
    return await driver.upload(file, folder);
  } catch (err) {
    logger.error({ err }, 'File upload failed');
    throw new AppError(502, 'STORAGE_ERROR', 'Could not store the uploaded file, please try again');
  }
}

/** Best-effort cleanup - never throws, a leftover file must not fail a request. */
export async function removeFile(file?: Pick<IStoredFile, 'publicId' | 'resourceType'> | null): Promise<void> {
  if (!file?.publicId) return;
  try {
    await driver.remove(file);
  } catch (err) {
    logger.warn({ err, publicId: file.publicId }, 'Could not delete stored file');
  }
}

export const isOwnedUploadUrl = (url: string): boolean => driver.owns(url);
