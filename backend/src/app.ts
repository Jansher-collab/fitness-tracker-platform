import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import path from 'path';
import { corsOptions } from './config/cors';
import { ENV } from './config/env';
import { generalRateLimiter } from './middlewares/rateLimit.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { requestLogger } from './middlewares/requestLogger.middleware';
import { requireDatabaseReady } from './middlewares/databaseReady.middleware';
import { getDatabaseStatus } from './database/mongodb';
import { AppError } from './shared/errors/AppError';
import { authRouter } from './modules/auth/routes/auth.routes';
import { usersRouter } from './modules/users/routes/users.routes';
import { adminsRouter } from './modules/admins/routes/admins.routes';
import { trainersRouter } from './modules/trainers/routes/trainers.routes';
import { workoutsRouter } from './modules/workouts/routes/workouts.routes';
import { exercisesRouter } from './modules/exercises/routes/exercises.routes';
import { nutritionRouter } from './modules/nutrition/routes/nutrition.routes';
import { foodRouter } from './modules/food/routes/food.routes';
import { mealsRouter } from './modules/meals/routes/meals.routes';
import { waterRouter } from './modules/water/routes/water.routes';
import { sleepRouter } from './modules/sleep/routes/sleep.routes';
import { progressRouter } from './modules/progress/routes/progress.routes';
import { goalsRouter } from './modules/goals/routes/goals.routes';
import { uploadsRouter } from './modules/uploads/routes/uploads.routes';
import { analyticsRouter } from './modules/analytics/routes/analytics.routes';
import { reportsRouter } from './modules/reports/routes/reports.routes';
import { communityRouter } from './modules/community/routes/community.routes';
import { challengesRouter } from './modules/challenges/routes/challenges.routes';
import { achievementsRouter } from './modules/achievements/routes/achievements.routes';
import { notificationsRouter } from './modules/notifications/routes/notifications.routes';
import { searchRouter } from './modules/search/routes/search.routes';
import { subscriptionsRouter } from './modules/subscriptions/routes/subscriptions.routes';
import { paymentsRouter } from './modules/payments/routes/payments.routes';
import { couponsRouter } from './modules/coupons/routes/coupons.routes';
import { referralsRouter } from './modules/referrals/routes/referrals.routes';
import { appointmentsRouter } from './modules/appointments/routes/appointments.routes';
import { messagesRouter } from './modules/messages/routes/messages.routes';
import { reviewsRouter } from './modules/reviews/routes/reviews.routes';
import { supportRouter } from './modules/support/routes/support.routes';
import { contentRouter } from './modules/content/routes/content.routes';
import { rolesRouter } from './modules/roles/routes/roles.routes';
import { permissionsRouter } from './modules/permissions/routes/permissions.routes';
import { settingsRouter } from './modules/settings/routes/settings.routes';
import { activityLogsRouter } from './modules/activity-logs/routes/activity-logs.routes';
import { auditLogsRouter } from './modules/audit-logs/routes/audit-logs.routes';
import { backupsRouter } from './modules/backups/routes/backups.routes';
import { chatbotRouter } from './modules/chatbot/routes/chatbot.routes';
import { tutorialsRouter } from './modules/tutorials/routes/tutorials.routes';


export function createApp(): Application {
  const app: Application = express();

  // Honour proxy headers only when explicitly configured. This keeps client IP
  // based rate limiting correct behind a reverse proxy/load balancer without
  // trusting spoofed X-Forwarded-For headers in direct deployments.
  app.set('trust proxy', ENV.TRUST_PROXY);

  // Security and utilities middleware
  app.use(
    helmet({
      // Public uploads and the split-origin SPA are served from a different
      // origin than the API in development and some deployments.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(requestLogger);
  app.use(cors(corsOptions));
  app.use(generalRateLimiter);
  app.use(cookieParser());
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Static uploads directory. Filenames are unique per upload, so aggressive
  // immutable caching is safe and avoids repeated image downloads.
  app.use(
    '/uploads',
    express.static(path.resolve(ENV.UPLOAD_DIRECTORY), {
      dotfiles: 'deny',
      index: false,
      maxAge: '7d',
      immutable: true,
    })
  );

  // Health check endpoint. This is intentionally independent of the API
  // database-readiness guard so orchestrators can observe dependency state.
  app.get('/health', (_req: Request, res: Response) => {
    const databaseStatus = getDatabaseStatus();
    const isHealthy = databaseStatus === 'connected';

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'UP' : 'DOWN',
      timestamp: new Date().toISOString(),
      service: 'Fitness Tracker API',
      version: '1.0.0',
      uptimeSeconds: Math.floor(process.uptime()),
      app: {
        status: 'UP',
      },
      database: {
        status: databaseStatus,
      },
    });
  });

  // API v1 feature routes (All 35 Modules)
  const apiRouter = express.Router();

  apiRouter.use('/auth', authRouter);
  apiRouter.use('/users', usersRouter);
  apiRouter.use('/admins', adminsRouter);
  apiRouter.use('/trainers', trainersRouter);
  apiRouter.use('/workouts', workoutsRouter);
  apiRouter.use('/exercises', exercisesRouter);
  apiRouter.use('/nutrition', nutritionRouter);
  apiRouter.use('/food', foodRouter);
  apiRouter.use('/meals', mealsRouter);
  apiRouter.use('/water', waterRouter);
  apiRouter.use('/sleep', sleepRouter);
  apiRouter.use('/progress', progressRouter);
  apiRouter.use('/goals', goalsRouter);
  apiRouter.use('/uploads', uploadsRouter);
  apiRouter.use('/analytics', analyticsRouter);
  apiRouter.use('/reports', reportsRouter);
  apiRouter.use('/community', communityRouter);
  apiRouter.use('/challenges', challengesRouter);
  apiRouter.use('/achievements', achievementsRouter);
  apiRouter.use('/notifications', notificationsRouter);
  apiRouter.use('/search', searchRouter);
  apiRouter.use('/subscriptions', subscriptionsRouter);
  apiRouter.use('/payments', paymentsRouter);
  apiRouter.use('/coupons', couponsRouter);
  apiRouter.use('/referrals', referralsRouter);
  apiRouter.use('/appointments', appointmentsRouter);
  apiRouter.use('/messages', messagesRouter);
  apiRouter.use('/reviews', reviewsRouter);
  apiRouter.use('/support', supportRouter);
  apiRouter.use('/content', contentRouter);
  apiRouter.use('/roles', rolesRouter);
  apiRouter.use('/permissions', permissionsRouter);
  apiRouter.use('/settings', settingsRouter);
  apiRouter.use('/activity-logs', activityLogsRouter);
  apiRouter.use('/audit-logs', auditLogsRouter);
  apiRouter.use('/backups', backupsRouter);
  apiRouter.use('/chatbot', chatbotRouter);
  apiRouter.use('/tutorials', tutorialsRouter);

  app.use('/api/v1', requireDatabaseReady, apiRouter);

  // 404 Route handler
  app.use((req: Request, _res: Response, next) => {
    next(new AppError(`Resource not found: ${req.method} ${req.originalUrl}`, 404));
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
