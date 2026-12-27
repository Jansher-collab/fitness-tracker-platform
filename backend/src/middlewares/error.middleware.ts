import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../shared/errors/AppError';
import { sendError } from '../shared/responses/apiResponse';
import { logger } from '../utils/logger';

export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.message || 'Request failed', err.statusCode, undefined, err.code);
    return;
  }

  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    sendError(res, err.message || 'Invalid request data', 400, undefined, 'VALIDATION_ERROR');
    return;
  }

  const duplicateKey = err as Error & { code?: number };
  if (duplicateKey.code === 11000) {
    sendError(res, 'A record with these unique fields already exists.', 409, undefined, 'DUPLICATE_KEY');
    return;
  }

  // Multer rejects oversized or unexpected multipart uploads with a
  // MulterError. Treat those as client errors instead of a generic 500.
  const uploadError = err as Error & { name?: string; code?: string };
  if (uploadError.name === 'MulterError') {
    const message =
      uploadError.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the 10 MB size limit.'
        : 'The image upload could not be processed.';
    sendError(res, message, 400, undefined, 'UPLOAD_ERROR');
    return;
  }

  const bodyError = err as Error & { status?: number; type?: string };
  if (bodyError.type === 'entity.too.large' || bodyError.status === 413) {
    sendError(res, 'Request body is too large.', 413, undefined, 'PAYLOAD_TOO_LARGE');
    return;
  }

  if (bodyError.type === 'entity.parse.failed') {
    sendError(res, 'Malformed JSON request body.', 400, undefined, 'INVALID_JSON');
    return;
  }

  logger.error('[Unhandled Server Error]', err);
  sendError(res, 'Internal Server Error', 500, undefined, 'INTERNAL_SERVER_ERROR');
}
