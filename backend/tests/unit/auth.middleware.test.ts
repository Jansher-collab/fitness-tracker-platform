import { Request, Response, NextFunction } from 'express';
import { authenticate } from '../../src/middlewares/auth.middleware';
import { requireRole } from '../../src/middlewares/role.middleware';
import { generateAccessToken } from '../../src/utils/token';
import { AppError } from '../../src/shared/errors/AppError';
import { JwtPayload } from '../../src/types/common.types';

describe('Auth & RBAC Middleware Suite', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  beforeEach(() => {
    mockRequest = {
      headers: {},
    };
    mockResponse = {};
    nextFunction = jest.fn();
  });

  describe('authenticate middleware', () => {
    it('should reject request without Authorization header (401)', () => {
      expect(() => {
        authenticate(mockRequest as Request, mockResponse as Response, nextFunction);
      }).toThrow(AppError);
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should reject request with malformed Authorization header (401)', () => {
      mockRequest.headers = { authorization: 'Basic token123' };
      expect(() => {
        authenticate(mockRequest as Request, mockResponse as Response, nextFunction);
      }).toThrow(AppError);
    });

    it('should attach user payload and call next with valid Bearer token', () => {
      const payload: JwtPayload = {
        userId: '60d0fe4f5311236168a109cb',
        email: 'auth.test@fitness.local',
        role: 'user',
      };
      const token = generateAccessToken(payload);
      mockRequest.headers = { authorization: `Bearer ${token}` };

      authenticate(mockRequest as Request, mockResponse as Response, nextFunction);
      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
      expect(mockRequest.user?.userId).toBe(payload.userId);
      expect(mockRequest.user?.role).toBe('user');
    });
  });

  describe('requireRole middleware', () => {
    it('should throw 401 if request has no authenticated user', () => {
      const middleware = requireRole('admin');
      expect(() => {
        middleware(mockRequest as Request, mockResponse as Response, nextFunction);
      }).toThrow(AppError);
    });

    it('should throw 403 Forbidden when user role does not match allowed roles', () => {
      mockRequest.user = {
        userId: '123',
        email: 'user@fitness.local',
        role: 'user',
      };
      const middleware = requireRole('admin');
      expect(() => {
        middleware(mockRequest as Request, mockResponse as Response, nextFunction);
      }).toThrow(AppError);
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should allow access and call next when user role matches allowed roles', () => {
      mockRequest.user = {
        userId: '123',
        email: 'admin@fitness.local',
        role: 'admin',
      };
      const middleware = requireRole('admin');
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);
      expect(nextFunction).toHaveBeenCalled();
    });

    it('should allow multiple allowed roles', () => {
      mockRequest.user = {
        userId: '123',
        email: 'trainer@fitness.local',
        role: 'trainer',
      };
      const middleware = requireRole('admin', 'trainer');
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);
      expect(nextFunction).toHaveBeenCalled();
    });
  });
});
