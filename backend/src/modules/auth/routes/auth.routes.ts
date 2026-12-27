import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { authRateLimiter } from '../../../middlewares/rateLimit.middleware';
import {
  registerSchema,
  trainerRegisterSchema,
  loginSchema,
  trainerLoginSchema,
  adminLoginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  resendVerificationSchema,
  refreshTokenSchema,
  logoutSchema,
} from '../validators/auth.validation';

export const authRouter = Router();

// Registration & Authentication. The strict limiter is applied only to
// credential/token endpoints so authenticated profile polling (`/me`) cannot
// exhaust a legitimate user's login budget.
authRouter.post('/register', authRateLimiter, validate(registerSchema), (req, res, next) => authController.register(req, res, next));
authRouter.post('/trainer/register', authRateLimiter, validate(trainerRegisterSchema), (req, res, next) => authController.trainerRegister(req, res, next));
authRouter.post('/login', authRateLimiter, validate(loginSchema), (req, res, next) => authController.login(req, res, next));
authRouter.post('/trainer/login', authRateLimiter, validate(trainerLoginSchema), (req, res, next) => authController.trainerLogin(req, res, next));
authRouter.post('/admin/login', authRateLimiter, validate(adminLoginSchema), (req, res, next) => authController.adminLogin(req, res, next));
authRouter.post('/refresh', authRateLimiter, validate(refreshTokenSchema), (req, res, next) => authController.refresh(req, res, next));

// Password Management
authRouter.post('/forgot-password', authRateLimiter, validate(forgotPasswordSchema), (req, res, next) => authController.forgotPassword(req, res, next));
authRouter.post('/reset-password', authRateLimiter, validate(resetPasswordSchema), (req, res, next) => authController.resetPassword(req, res, next));

// Email Verification
authRouter.get('/verify-email/:token', authRateLimiter, (req, res, next) => authController.verifyEmail(req, res, next));
authRouter.get('/verify-email', authRateLimiter, (req, res, next) => authController.verifyEmail(req, res, next));
authRouter.post('/resend-verification', authRateLimiter, validate(resendVerificationSchema), (req, res, next) => authController.resendVerification(req, res, next));

// Session & Current Profile
authRouter.post('/logout', validate(logoutSchema), (req, res, next) => authController.logout(req, res, next));
authRouter.get('/me', authenticate, (req, res, next) => authController.getMe(req, res, next));

// Legacy compatibility (restricted to admin)
authRouter.get('/', authenticate, requireRole('admin'), (req, res, next) => authController.getAll(req, res, next));
authRouter.get('/:id', authenticate, requireRole('admin'), (req, res, next) => authController.getById(req, res, next));

export default authRouter;
