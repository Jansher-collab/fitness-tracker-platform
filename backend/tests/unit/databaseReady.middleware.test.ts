import { NextFunction, Request, Response } from 'express';
import * as mongodb from '../../src/database/mongodb';
import { requireDatabaseReady } from '../../src/middlewares/databaseReady.middleware';
import { AppError } from '../../src/shared/errors/AppError';

describe('requireDatabaseReady', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('passes through when MongoDB is connected', () => {
    jest.spyOn(mongodb, 'isDatabaseReady').mockReturnValue(true);
    const next = jest.fn() as NextFunction;

    requireDatabaseReady({} as Request, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('returns a 503 AppError when MongoDB is unavailable', () => {
    jest.spyOn(mongodb, 'isDatabaseReady').mockReturnValue(false);
    const next = jest.fn() as NextFunction;

    requireDatabaseReady({} as Request, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    const error = (next as jest.Mock).mock.calls[0][0];
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(503);
    expect(error.code).toBe('DATABASE_UNAVAILABLE');
  });
});
