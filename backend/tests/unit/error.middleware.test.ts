import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { errorHandler } from '../../src/middlewares/error.middleware';
import { AppError } from '../../src/shared/errors/AppError';
import { logger } from '../../src/utils/logger';

function createResponse(): Response {
  const res = {
    status: jest.fn(),
    json: jest.fn(),
  };
  res.status.mockReturnValue(res);
  return res as unknown as Response;
}

describe('errorHandler', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('preserves AppError status and code', () => {
    const res = createResponse();

    errorHandler(
      new AppError('Forbidden', 403, true, 'FORBIDDEN'),
      {} as Request,
      res,
      jest.fn() as NextFunction
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Forbidden',
      code: 'FORBIDDEN',
    });
  });

  it('maps mongoose validation failures to 400', () => {
    const res = createResponse();

    errorHandler(
      new mongoose.Error.ValidationError(),
      {} as Request,
      res,
      jest.fn() as NextFunction
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'VALIDATION_ERROR' })
    );
  });

  it('maps duplicate key failures to 409 without leaking internals', () => {
    const res = createResponse();
    const duplicate = Object.assign(new Error('E11000 duplicate key'), { code: 11000 });

    errorHandler(duplicate, {} as Request, res, jest.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'A record with these unique fields already exists.',
      code: 'DUPLICATE_KEY',
    });
  });

  it('logs unknown failures and returns a generic 500', () => {
    const errorSpy = jest.spyOn(logger, 'error').mockImplementation();
    const res = createResponse();

    errorHandler(
      new Error('secret internal details'),
      {} as Request,
      res,
      jest.fn() as NextFunction
    );

    expect(errorSpy).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal Server Error',
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});
