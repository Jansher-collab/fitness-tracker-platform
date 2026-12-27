import { Request, Response, NextFunction } from 'express';
import { isDatabaseReady } from '../database/mongodb';
import { AppError } from '../shared/errors/AppError';

export function requireDatabaseReady(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!isDatabaseReady()) {
    next(
      new AppError(
        'Service temporarily unavailable. Please try again shortly.',
        503,
        true,
        'DATABASE_UNAVAILABLE'
      )
    );
    return;
  }

  next();
}
