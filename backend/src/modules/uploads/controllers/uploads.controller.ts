import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { AppError } from '../../../shared/errors/AppError';
import { ensureAuthenticated } from '../../../utils/scoping';
import { privateUploadRoot } from '../../../middlewares/upload.middleware';

const SAFE_FILENAME = /^[A-Za-z0-9._-]+$/;

export class UploadsController {
  /** Stores a private image under the authenticated user's own directory. */
  async uploadPrivateImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      ensureAuthenticated(req);
      if (!req.file) {
        throw new AppError('Please provide an image file named image.', 400);
      }
      sendSuccess(
        res,
        { url: `/api/v1/uploads/image/${encodeURIComponent(req.file.filename)}` },
        'Private image uploaded successfully',
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /** Serves a private image only to its owner (or an admin). */
  async getPrivateImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const filename = path.basename(String(req.params.filename || ''));
      if (!SAFE_FILENAME.test(filename)) {
        throw new AppError('Invalid image reference.', 400);
      }

      const root = privateUploadRoot();
      const candidateOwners =
        user.role === 'admin' && fs.existsSync(root)
          ? fs.readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
          : [user.userId];

      for (const owner of candidateOwners) {
        if (user.role !== 'admin' && owner !== user.userId) continue;
        const filePath = path.resolve(root, owner, filename);
        if (fs.existsSync(filePath)) {
          res.sendFile(filePath);
          return;
        }
      }
      throw new AppError('Image not found', 404);
    } catch (error) {
      next(error);
    }
  }

  /** Stores a public image for community posts, with the same image validation. */
  async uploadPostImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      ensureAuthenticated(req);
      if (!req.file) {
        throw new AppError('Please provide an image file named image.', 400);
      }
      sendSuccess(
        res,
        { url: `/uploads/${encodeURIComponent(req.file.filename)}` },
        'Post image uploaded successfully',
        201
      );
    } catch (error) {
      next(error);
    }
  }
}

export const uploadsController = new UploadsController();
