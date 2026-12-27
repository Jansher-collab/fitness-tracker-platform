import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class AuthController {
  private getTokenContext(req: Request): { ip?: string; userAgent?: string } {
    return {
      ip: req.ip,
      userAgent: req.get('user-agent') || undefined,
    };
  }

  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.register(req.body);
      sendSuccess(
        res,
        result,
        'Account created successfully. Please verify your email address before signing in.',
        201
      );
    } catch (error) {
      next(error);
    }
  }

  async trainerRegister(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.trainerRegister(req.body);
      sendSuccess(res, result, result.message, 201);
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, rememberMe } = req.body;
      const result = await authService.login(email, password, rememberMe, this.getTokenContext(req));
      sendSuccess(res, result, 'User logged in successfully');
    } catch (error) {
      next(error);
    }
  }

  async trainerLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.trainerLogin(email, password, this.getTokenContext(req));
      sendSuccess(res, result, 'Trainer logged in successfully');
    } catch (error) {
      next(error);
    }
  }

  async adminLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.adminLogin(email, password, this.getTokenContext(req));
      sendSuccess(res, result, 'Admin logged in successfully');
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body;
      const result = await authService.forgotPassword(email);
      sendSuccess(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, newPassword } = req.body;
      const result = await authService.resetPassword(token, newPassword);
      sendSuccess(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }

  async verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = String(req.params.token || req.query.token || '');
      const result = await authService.verifyEmail(token);
      sendSuccess(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }

  async resendVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body;
      const result = await authService.resendVerification(email);
      sendSuccess(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken = String(req.body?.refreshToken || '');
      const result = await authService.refresh(refreshToken, this.getTokenContext(req));
      sendSuccess(res, result, 'Session refreshed successfully');
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken = req.body?.refreshToken ? String(req.body.refreshToken) : undefined;
      const result = await authService.logout(refreshToken);
      sendSuccess(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.getMe(req.user!.userId);
      sendSuccess(res, user, 'Current user profile retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  // Legacy compatibility
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await authService.findAll({}, { skip, limit });
      sendSuccess(res, data, 'Auth records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await authService.findById(id);
      sendSuccess(res, data, 'Auth retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await authService.create(req.body);
      sendSuccess(res, data, 'Auth created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await authService.update(id, req.body);
      sendSuccess(res, data, 'Auth updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await authService.remove(id);
      sendSuccess(res, data, 'Auth deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
