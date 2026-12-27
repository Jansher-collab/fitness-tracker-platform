import { NextFunction, Request, Response } from 'express';
import { ENV, validateEnv } from '../../src/config/env';
import { extensionForImageMimeType } from '../../src/middlewares/upload.middleware';
import { errorHandler } from '../../src/middlewares/error.middleware';

function createResponse(): Response {
  const res = {
    status: jest.fn(),
    json: jest.fn(),
  };
  res.status.mockReturnValue(res);
  return res as unknown as Response;
}

describe('Phase 6 production hardening', () => {
  const originalEnv = { ...ENV };

  afterEach(() => {
    Object.assign(ENV, originalEnv);
    jest.restoreAllMocks();
  });

  it('accepts the test configuration', () => {
    expect(() => validateEnv()).not.toThrow();
  });

  it('rejects a production client URL that points at localhost', () => {
    ENV.NODE_ENV = 'production';
    ENV.CLIENT_URL = 'http://localhost:5173';
    expect(() => validateEnv()).toThrow(/CLIENT_URL must not point at localhost/);
  });

  it('rejects demo data seeding in production', () => {
    ENV.NODE_ENV = 'production';
    ENV.CLIENT_URL = 'https://app.example.com';
    ENV.ADMIN_PASSWORD = 'StrongAdminPass123!';
    ENV.SEED_DEMO_DATA = true;
    expect(() => validateEnv()).toThrow(/SEED_DEMO_DATA must be false/);
  });

  it('rejects a weak production administrator password', () => {
    ENV.NODE_ENV = 'production';
    ENV.CLIENT_URL = 'https://app.example.com';
    ENV.SEED_DEMO_DATA = false;
    ENV.ADMIN_PASSWORD = 'short';
    expect(() => validateEnv()).toThrow(/at least 12 characters/);
  });

  it('rejects non-MongoDB connection URIs', () => {
    ENV.MONGODB_URI = 'postgres://localhost/db';
    expect(() => validateEnv()).toThrow(/MONGODB_URI must start with/);
  });

  it('derives a safe extension from the validated MIME type', () => {
    expect(extensionForImageMimeType('image/jpeg')).toBe('.jpg');
    expect(extensionForImageMimeType('IMAGE/PNG')).toBe('.png');
    expect(extensionForImageMimeType('image/webp')).toBe('.webp');
    expect(extensionForImageMimeType('image/gif')).toBe('.gif');
    expect(extensionForImageMimeType('text/html')).toBeNull();
  });

  it('maps oversized uploads to a 400 upload error', () => {
    const res = createResponse();
    const error = Object.assign(new Error('File too large'), {
      name: 'MulterError',
      code: 'LIMIT_FILE_SIZE',
    });

    errorHandler(error, {} as Request, res, jest.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'UPLOAD_ERROR' })
    );
  });

  it('maps oversized JSON bodies to 413', () => {
    const res = createResponse();
    const error = Object.assign(new Error('too large'), {
      type: 'entity.too.large',
      status: 413,
    });

    errorHandler(error, {} as Request, res, jest.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'PAYLOAD_TOO_LARGE' })
    );
  });

  it('maps malformed JSON to 400', () => {
    const res = createResponse();
    const error = Object.assign(new Error('bad json'), { type: 'entity.parse.failed' });

    errorHandler(error, {} as Request, res, jest.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_JSON' })
    );
  });

  it('does not include stack traces in unknown error responses', () => {
    const { logger } = require('../../src/utils/logger');
    jest.spyOn(logger, 'error').mockImplementation();
    const res = createResponse();

    errorHandler(new Error('internal secret'), {} as Request, res, jest.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal Server Error',
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});
