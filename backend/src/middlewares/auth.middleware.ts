import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { verifyAccessToken } from '../utils/token';
import { AppError } from '../shared/errors/AppError';
import { UsersModel } from '../modules/users/models/users.model';
import { isDatabaseReady } from '../database/mongodb';

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Missing Bearer token.', 401);
  }

  const token = authHeader.split(' ')[1];
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError('Invalid or expired authentication token', 401);
  }

  if (payload.role === 'user' && payload.isEmailVerified === false) {
    throw new AppError(
      'Your email address has not been verified. Please verify your email before accessing this resource.',
      403,
      true,
      'EMAIL_NOT_VERIFIED'
    );
  }

  // In unit tests without an active database connection, preserve synchronous pass-through.
  if (!isDatabaseReady()) {
    req.user = payload;
    next();
    return;
  }

  UsersModel.findById(payload.userId)
    .select('role status trainerStatus isEmailVerified email')
    .lean()
    .then((account) => {
      if (!account) {
        next(new AppError('Invalid or expired authentication token', 401));
        return;
      }

      const status = String(account.status || 'active').trim().toLowerCase();
      if (status !== '' && status !== 'active') {
        next(
          new AppError(
            `Your account is not active (status: ${status}).`,
            403,
            true,
            'ACCOUNT_NOT_ACTIVE'
          )
        );
        return;
      }

      if (account.role === 'user' && !account.isEmailVerified) {
        next(
          new AppError(
            'Your email address has not been verified. Please verify your email before accessing this resource.',
            403,
            true,
            'EMAIL_NOT_VERIFIED'
          )
        );
        return;
      }

      if (account.role === 'trainer' && account.trainerStatus !== 'approved') {
        next(
          new AppError(
            'Your trainer account does not currently hold active accreditation.',
            403,
            true,
            'TRAINER_NOT_APPROVED'
          )
        );
        return;
      }

      req.user = {
        ...payload,
        role: account.role as any,
        email: account.email || payload.email,
        isEmailVerified: Boolean(account.isEmailVerified),
      };
      next();
    })
    .catch((err) => next(err));
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.split(' ')[1];
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    next();
    return;
  }

  if (!isDatabaseReady()) {
    req.user = payload;
    next();
    return;
  }

  UsersModel.findById(payload.userId)
    .select('role status trainerStatus isEmailVerified email')
    .lean()
    .then((account) => {
      if (!account) {
        next();
        return;
      }
      const status = String(account.status || 'active').trim().toLowerCase();
      if (status !== '' && status !== 'active') {
        next();
        return;
      }
      if (account.role === 'user' && !account.isEmailVerified) {
        next();
        return;
      }
      if (account.role === 'trainer' && account.trainerStatus !== 'approved') {
        next();
        return;
      }
      req.user = {
        ...payload,
        role: account.role as any,
        email: account.email || payload.email,
        isEmailVerified: Boolean(account.isEmailVerified),
      };
      next();
    })
    .catch(() => {
      next();
    });
}

