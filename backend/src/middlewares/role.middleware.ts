import { Request, Response, NextFunction } from 'express';
import { AppError } from '../shared/errors/AppError';
import { UserRole } from '../types/common.types';

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Unauthorized access', 401);
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(`Forbidden: requires one of roles [${allowedRoles.join(', ')}]`, 403);
    }
    next();
  };
}
