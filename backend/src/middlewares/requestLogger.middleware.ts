import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

/**
 * Minimal structured access log. Request bodies, authorization headers and
 * query strings are deliberately excluded so credentials and PII never reach
 * the application log.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  if (process.env.NODE_ENV === 'test') {
    next();
    return;
  }

  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    logger.info(
      `[HTTP] ${req.method} ${req.baseUrl || req.path} ${res.statusCode} ${durationMs.toFixed(1)}ms`
    );
  });

  next();
}
