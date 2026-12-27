import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { ENV } from '../config/env';
import { AppError } from '../shared/errors/AppError';

const imageExtensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export function extensionForImageMimeType(mimeType: string): string | null {
  return imageExtensions[String(mimeType || '').toLowerCase()] || null;
}

function imageFileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void {
  if (extensionForImageMimeType(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Only JPG, PNG, WEBP or GIF images are allowed.', 400, true, 'INVALID_IMAGE_TYPE'));
  }
}

const imageLimits = { fileSize: 10 * 1024 * 1024, files: 1 };

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadPath = path.resolve(ENV.UPLOAD_DIRECTORY);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    // Derive the extension from the validated MIME type rather than trusting
    // a caller-supplied filename (which could be spoofed as .html or .svg).
    const extension = extensionForImageMimeType(file.mimetype) || '.bin';
    cb(null, uniqueSuffix + extension);
  },
});

export const upload = multer({
  storage,
  limits: imageLimits,
  fileFilter: imageFileFilter,
});

/**
 * Private photos live outside the public /uploads static directory and are
 * namespaced by the authenticated owner. Retrieval is authenticated and
 * ownership-checked by the uploads controller.
 */
export function privateUploadRoot(): string {
  return path.resolve(ENV.UPLOAD_DIRECTORY, '..', 'private-uploads');
}

const privateStorage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const userId = req.user?.userId;
    if (!userId) {
      cb(new Error('Authentication required'), '');
      return;
    }
    const userDirectory = path.resolve(privateUploadRoot(), userId);
    if (!fs.existsSync(userDirectory)) {
      fs.mkdirSync(userDirectory, { recursive: true });
    }
    cb(null, userDirectory);
  },
  filename: (_req, file, cb) => {
    const extension = extensionForImageMimeType(file.mimetype) || '.bin';
    cb(null, `${Date.now()}-${randomUUID()}${extension}`);
  },
});

export const privateImageUpload = multer({
  storage: privateStorage,
  limits: imageLimits,
  fileFilter: imageFileFilter,
});
