import type { RequestHandler } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { detectFileType } from '../utils/fileType.js';

const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const DOC_MIMES = [...IMAGE_MIMES, 'application/pdf'];

interface UploadOptions {
  field: string;
  allowPdf?: boolean;
  required?: boolean;
}


export function uploadSingle({ field, allowPdf = false, required = false }: UploadOptions): RequestHandler[] {
  const allowed = allowPdf ? DOC_MIMES : IMAGE_MIMES;

  const parser = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: Math.floor(env.MAX_UPLOAD_MB * 1024 * 1024), files: 1, fields: 40, fieldSize: 20 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!allowed.includes(file.mimetype)) {
        return cb(AppError.unprocessable(`Unsupported file type. Allowed: ${allowed.join(', ')}`, 'UNSUPPORTED_FILE_TYPE'));
      }
      cb(null, true);
    },
  }).single(field);

  const verify: RequestHandler = (req, _res, next) => {
    const file = req.file;
    if (!file) {
      return required ? next(AppError.unprocessable(`The "${field}" file is required`, 'FILE_REQUIRED')) : next();
    }
    const detected = detectFileType(file.buffer);
    if (!detected || !allowed.includes(detected.mime)) {
      return next(AppError.unprocessable('File content does not match an allowed type', 'UNSUPPORTED_FILE_TYPE'));
    }
    file.mimetype = detected.mime;
    next();
  };

  return [parser, verify];
}
