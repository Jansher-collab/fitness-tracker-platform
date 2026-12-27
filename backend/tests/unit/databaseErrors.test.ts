import { AppError } from '../../src/shared/errors/AppError';
import { logger } from '../../src/utils/logger';
import {
  logBestEffortFailure,
  runBestEffortDbWrite,
  toDatabaseAppError,
} from '../../src/utils/databaseErrors';

describe('database error utilities', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps infrastructure failures to an operational AppError', () => {
    const errorSpy = jest.spyOn(logger, 'error').mockImplementation();

    const mapped = toDatabaseAppError(
      new Error('connection closed'),
      'session revocation',
      'Unable to revoke sessions.',
      'SESSION_REVOCATION_FAILED'
    );

    expect(mapped).toBeInstanceOf(AppError);
    expect(mapped.statusCode).toBe(500);
    expect(mapped.code).toBe('SESSION_REVOCATION_FAILED');
    expect(mapped.message).toBe('Unable to revoke sessions.');
    expect(errorSpy).toHaveBeenCalledWith(
      '[Database] session revocation failed:',
      expect.any(Error)
    );
  });

  it('logs best-effort failures without throwing', () => {
    const warnSpy = jest.spyOn(logger, 'warn').mockImplementation();

    expect(() => logBestEffortFailure('activity log', new Error('down'))).not.toThrow();
    expect(warnSpy).toHaveBeenCalledWith(
      '[Database] activity log failed:',
      expect.any(Error)
    );
  });

  it('returns undefined when a best-effort write fails', async () => {
    jest.spyOn(logger, 'warn').mockImplementation();

    await expect(
      runBestEffortDbWrite('notification', async () => {
        throw new Error('write failed');
      })
    ).resolves.toBeUndefined();
  });

  it('returns the operation result when a best-effort write succeeds', async () => {
    await expect(runBestEffortDbWrite('notification', async () => 'saved')).resolves.toBe('saved');
  });
});
