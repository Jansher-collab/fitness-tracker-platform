const fs = require('fs');
const path = require('path');

const modules = [
  { name: 'auth', collection: 'auth_tokens', desc: 'Authentication, tokens, and session management' },
  { name: 'users', collection: 'users', desc: 'User profiles, metrics, and accounts' },
  { name: 'admins', collection: 'admins', desc: 'Single authorized administrator account management' },
  { name: 'trainers', collection: 'trainers', desc: 'Certified fitness trainers, credentials, and approvals' },
  { name: 'workouts', collection: 'workouts', desc: 'Workouts, exercises routines, and workout plans' },
  { name: 'exercises', collection: 'exercises', desc: 'Master exercise directory and movement database' },
  { name: 'nutrition', collection: 'nutrition_logs', desc: 'Daily dietary intake, calories, and macros' },
  { name: 'food', collection: 'food_items', desc: 'Food nutritional database items' },
  { name: 'meals', collection: 'meal_plans', desc: 'Tailored weekly meal plans' },
  { name: 'water', collection: 'water_logs', desc: 'Daily water intake and hydration monitoring' },
  { name: 'sleep', collection: 'sleep_logs', desc: 'Sleep cycle records and quality analysis' },
  { name: 'progress', collection: 'progress_records', desc: 'Body measurements, photos, and weigh-ins' },
  { name: 'goals', collection: 'fitness_goals', desc: 'Target fitness milestones and goal tracking' },
  { name: 'analytics', collection: 'analytics_cache', desc: 'Fitness and nutrition analytics calculations' },
  { name: 'reports', collection: 'reports', desc: 'PDF/CSV exportable fitness reports' },
  { name: 'community', collection: 'posts', desc: 'Social community posts, comments, likes, and follows' },
  { name: 'challenges', collection: 'challenges', desc: 'System-wide fitness challenges and leaderboard' },
  { name: 'achievements', collection: 'achievements', desc: 'Earned user badges and milestone achievements' },
  { name: 'notifications', collection: 'notifications', desc: 'User alerts, reminders, and broadcast notifications' },
  { name: 'search', collection: 'search_history', desc: 'Global search and indexing functionality' },
  { name: 'subscriptions', collection: 'subscriptions', desc: 'Membership tiers and subscription plans' },
  { name: 'payments', collection: 'payments', desc: 'Simulated payment processing and transaction ledger' },
  { name: 'coupons', collection: 'coupons', desc: 'Discount vouchers and promo code redemption' },
  { name: 'referrals', collection: 'referrals', desc: 'User referral links, tracking, and bonus awards' },
  { name: 'appointments', collection: 'appointments', desc: 'Trainer consultation bookings and calendar scheduling' },
  { name: 'messages', collection: 'messages', desc: 'Real-time chat messaging between users and trainers' },
  { name: 'reviews', collection: 'reviews', desc: 'Client ratings, reviews, and testimonials' },
  { name: 'support', collection: 'support_tickets', desc: 'Customer support helpdesk inquiries and tickets' },
  { name: 'content', collection: 'content', desc: 'Fitness articles, platform announcements, and CMS content' },
  { name: 'roles', collection: 'roles', desc: 'System role definitions (User, Trainer, Admin)' },
  { name: 'permissions', collection: 'permissions', desc: 'Fine-grained RBAC permission matrix' },
  { name: 'settings', collection: 'system_settings', desc: 'System configuration and user preferences' },
  { name: 'activity-logs', collection: 'activity_logs', desc: 'User activity audit trails' },
  { name: 'audit-logs', collection: 'audit_logs', desc: 'Security audit events and administrative actions' },
  { name: 'backups', collection: 'backup_records', desc: 'Database backup records and snapshot metadata' },
];

function toPascal(str) {
  return str.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('');
}

for (const mod of modules) {
  const modName = mod.name;
  const pascal = toPascal(modName);
  const camel = toCamel(modName);
  const base = path.join('backend/src/modules', modName);

  // 1. types
  const typesContent = `export interface I${pascal} {
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  adminId?: string;
  status?: string;
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}
`;
  fs.writeFileSync(path.join(base, 'types', `${modName}.types.ts`), typesContent, 'utf8');

  // 2. validators
  const valContent = `import { z } from 'zod';

export const create${pascal}Schema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const update${pascal}Schema = create${pascal}Schema.partial();
`;
  fs.writeFileSync(path.join(base, 'validators', `${modName}.validation.ts`), valContent, 'utf8');

  // 3. model
  const modelContent = `import mongoose, { Schema, Document } from 'mongoose';
import { I${pascal} } from '../types/${modName}.types';

export interface ${pascal}Document extends I${pascal}, Document {}

const ${pascal}Schema = new Schema<${pascal}Document>(
  {
    name: { type: String, trim: true },
    title: { type: String, trim: true },
    description: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, default: 'active', index: true },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: '${mod.collection}',
  }
);

${pascal}Schema.index({ createdAt: -1 });

export const ${pascal}Model = mongoose.model<${pascal}Document>('${pascal}', ${pascal}Schema);
`;
  fs.writeFileSync(path.join(base, 'models', `${modName}.model.ts`), modelContent, 'utf8');

  // 4. service
  const serviceContent = `import { ${pascal}Model } from '../models/${modName}.model';
import { I${pascal} } from '../types/${modName}.types';
import { AppError } from '../../../shared/errors/AppError';

export class ${pascal}Service {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ${pascal}Model.find(query).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ${pascal}Model.findById(id).exec();
    if (!item) {
      throw new AppError('${pascal} record not found', 404);
    }
    return item;
  }

  async create(data: Partial<I${pascal}>) {
    return ${pascal}Model.create(data);
  }

  async update(id: string, data: Partial<I${pascal}>) {
    const item = await ${pascal}Model.findByIdAndUpdate(id, data, { new: true }).exec();
    if (!item) {
      throw new AppError('${pascal} record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ${pascal}Model.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('${pascal} record not found to delete', 404);
    }
    return item;
  }
}

export const ${camel}Service = new ${pascal}Service();
`;
  fs.writeFileSync(path.join(base, 'services', `${modName}.service.ts`), serviceContent, 'utf8');

  // 5. controller
  const controllerContent = `import { Request, Response, NextFunction } from 'express';
import { ${camel}Service } from '../services/${modName}.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class ${pascal}Controller {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await ${camel}Service.findAll({}, { skip, limit });
      sendSuccess(res, data, '${pascal} records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await ${camel}Service.findById(id);
      sendSuccess(res, data, '${pascal} retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await ${camel}Service.create(req.body);
      sendSuccess(res, data, '${pascal} created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await ${camel}Service.update(id, req.body);
      sendSuccess(res, data, '${pascal} updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await ${camel}Service.remove(id);
      sendSuccess(res, data, '${pascal} deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const ${camel}Controller = new ${pascal}Controller();
`;
  fs.writeFileSync(path.join(base, 'controllers', `${modName}.controller.ts`), controllerContent, 'utf8');

  // 6. routes
  const routesContent = `import { Router } from 'express';
import { ${camel}Controller } from '../controllers/${modName}.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { create${pascal}Schema, update${pascal}Schema } from '../validators/${modName}.validation';

export const ${camel}Router = Router();

${camel}Router.get('/', (req, res, next) => ${camel}Controller.getAll(req, res, next));
${camel}Router.get('/:id', (req, res, next) => ${camel}Controller.getById(req, res, next));
${camel}Router.post('/', validate(create${pascal}Schema), (req, res, next) => ${camel}Controller.create(req, res, next));
${camel}Router.patch('/:id', validate(update${pascal}Schema), (req, res, next) => ${camel}Controller.update(req, res, next));
${camel}Router.delete('/:id', (req, res, next) => ${camel}Controller.remove(req, res, next));

export default ${camel}Router;
`;
  fs.writeFileSync(path.join(base, 'routes', `${modName}.routes.ts`), routesContent, 'utf8');
}

function toCamel(str) {
  const p = toPascal(str);
  return p.charAt(0).toLowerCase() + p.slice(1);
}

console.log('All 35 modules generated successfully.');

// Now generate backend/src/app.ts
let appImports = `import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import path from 'path';
import { corsOptions } from './config/cors';
import { ENV } from './config/env';
import { generalRateLimiter } from './middlewares/rateLimit.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { AppError } from './shared/errors/AppError';
`;

for (const mod of modules) {
  const routerName = `${toCamel(mod.name)}Router`;
  appImports += `import { ${routerName} } from './modules/${mod.name}/routes/${mod.name}.routes';\n`;
}

let appContent = `${appImports}

export function createApp(): Application {
  const app: Application = express();

  // Security and utilities middleware
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(generalRateLimiter);
  app.use(cookieParser());
  app.use(compression());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Static uploads directory
  app.use('/uploads', express.static(path.resolve(ENV.UPLOAD_DIRECTORY)));

  // Health check endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'UP',
      timestamp: new Date().toISOString(),
      service: 'Fitness Tracker API',
      version: '1.0.0',
    });
  });

  // API v1 feature routes (All 35 Modules)
  const apiRouter = express.Router();

`;

for (const mod of modules) {
  const routerName = `${toCamel(mod.name)}Router`;
  appContent += `  apiRouter.use('/${mod.name}', ${routerName});\n`;
}

appContent += `
  app.use('/api/v1', apiRouter);

  // 404 Route handler
  app.use((req: Request, _res: Response, next) => {
    next(new AppError(\`Resource not found: \${req.method} \${req.originalUrl}\`, 404));
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
`;

fs.writeFileSync('backend/src/app.ts', appContent, 'utf8');

// Now generate backend/src/server.ts
const serverContent = `import http from 'http';
import { app } from './app';
import { ENV } from './config/env';
import { connectDatabase } from './database/mongodb';
import { initDatabaseIndexes } from './database/indexes';
import { initializeSockets } from './sockets/socket';
import { logger } from './utils/logger';

async function bootstrap() {
  await connectDatabase();
  await initDatabaseIndexes();

  const server = http.createServer(app);
  const io = initializeSockets(server);

  server.listen(ENV.PORT, () => {
    logger.info(\`[Server] Fitness Tracker Platform running on port \${ENV.PORT} (\${ENV.NODE_ENV})\`);
    logger.info(\`[Server] Client Origin: \${ENV.CLIENT_URL}\`);
  });

  const shutdown = async (signal: string) => {
    logger.info(\`[Server] Received \${signal}. Shutting down gracefully...\`);
    server.close(() => {
      logger.info('[Server] HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

if (process.env.NODE_ENV !== 'test') {
  bootstrap().catch((err) => {
    logger.error('[Server] Fatal startup error:', err);
    process.exit(1);
  });
}
`;

fs.writeFileSync('backend/src/server.ts', serverContent, 'utf8');
console.log('backend/src/app.ts and backend/src/server.ts generated successfully.');
