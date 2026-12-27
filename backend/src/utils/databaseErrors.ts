import { AppError } from '../shared/errors/AppError';
import { logger } from './logger';

export function toDatabaseAppError(
  error: unknown,
  context: string,
  message: string,
  code: string = 'DATABASE_OPERATION_FAILED'
): AppError {
  logger.error(`[Database] ${context} failed:`, error);
  return new AppError(message, 500, false, code);
}

export function logBestEffortFailure(context: string, error: unknown): void {
  logger.warn(`[Database] ${context} failed:`, error);
}

export async function runBestEffortDbWrite<T>(
  context: string,
  operation: Promise<T> | (() => Promise<T>)
): Promise<T | undefined> {
  try {
    return await (typeof operation === 'function' ? operation() : operation);
  } catch (error) {
    logBestEffortFailure(context, error);
    return undefined;
  }
}
