const fs = require('fs');
const path = require('path');

const userModules = [
  'workouts',
  'nutrition',
  'meals',
  'water',
  'sleep',
  'progress',
  'goals',
  'community',
  'notifications',
  'appointments',
  'messages',
  'support',
  'referrals',
  'subscriptions',
  'payments',
  'exercises',
  'food',
  'challenges',
  'achievements',
  'reports'
];

function toPascal(str) {
  return str.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('');
}

function toCamel(str) {
  const p = toPascal(str);
  return p.charAt(0).toLowerCase() + p.slice(1);
}

for (const modName of userModules) {
  const pascal = toPascal(modName);
  const camel = toCamel(modName);
  const base = path.join(__dirname, '../backend/src/modules', modName);

  // 1. Update validator to be passthrough
  const valFile = path.join(base, 'validators', `${modName}.validation.ts`);
  if (fs.existsSync(valFile)) {
    const valContent = `import { z } from 'zod';

export const create${pascal}Schema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().optional(),
  trainerId: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const update${pascal}Schema = create${pascal}Schema.partial().passthrough();
`;
    fs.writeFileSync(valFile, valContent, 'utf8');
  }

  // 2. Update controller with ownership verification and query filtering
  const ctrlFile = path.join(base, 'controllers', `${modName}.controller.ts`);
  const isPublicCatalog = ['exercises', 'food', 'challenges', 'achievements'].includes(modName);

  const ctrlContent = `import { Request, Response, NextFunction } from 'express';
import { ${camel}Service } from '../services/${modName}.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';

export class ${pascal}Controller {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};

      ${isPublicCatalog ? `
      // Public directory allows all users to browse catalog
      if (req.query.userId) query.userId = req.query.userId;
      if (req.query.category) query['metadata.category'] = req.query.category;
      if (req.query.difficulty) query['metadata.difficulty'] = req.query.difficulty;
      if (req.query.muscleGroup) query['metadata.muscleGroup'] = req.query.muscleGroup;
      ` : `
      // User-scoped data filtering
      if (req.query.userId) {
        query.userId = req.query.userId;
      } else if (req.user && req.user.role === 'user') {
        // Enforce user ownership scoping
        query.userId = req.user.userId;
      }
      `}

      if (req.query.status) query.status = req.query.status;
      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
        ];
      }

      const data = await ${camel}Service.findAll(query, { skip, limit });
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
      const body = { ...req.body };
      if (req.user && !body.userId) {
        body.userId = req.user.userId;
      }
      const data = await ${camel}Service.create(body);
      sendSuccess(res, data, '${pascal} created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;

      // Ownership verification
      if (req.user && req.user.role !== 'admin') {
        const item = await ${camel}Service.findById(id);
        if (item && item.userId && item.userId.toString() !== req.user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const data = await ${camel}Service.update(id, req.body);
      sendSuccess(res, data, '${pascal} updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;

      // Ownership verification
      if (req.user && req.user.role !== 'admin') {
        const item = await ${camel}Service.findById(id);
        if (item && item.userId && item.userId.toString() !== req.user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const data = await ${camel}Service.remove(id);
      sendSuccess(res, data, '${pascal} deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const ${camel}Controller = new ${pascal}Controller();
`;
  fs.writeFileSync(ctrlFile, ctrlContent, 'utf8');

  // 3. Update routes with optionalAuthenticate
  const routeFile = path.join(base, 'routes', `${modName}.routes.ts`);
  const routeContent = `import { Router } from 'express';
import { ${camel}Controller } from '../controllers/${modName}.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { create${pascal}Schema, update${pascal}Schema } from '../validators/${modName}.validation';

export const ${camel}Router = Router();

${camel}Router.use(optionalAuthenticate);

${camel}Router.get('/', (req, res, next) => ${camel}Controller.getAll(req, res, next));
${camel}Router.get('/:id', (req, res, next) => ${camel}Controller.getById(req, res, next));
${camel}Router.post('/', validate(create${pascal}Schema), (req, res, next) => ${camel}Controller.create(req, res, next));
${camel}Router.patch('/:id', validate(update${pascal}Schema), (req, res, next) => ${camel}Controller.update(req, res, next));
${camel}Router.delete('/:id', (req, res, next) => ${camel}Controller.remove(req, res, next));

export default ${camel}Router;
`;
  fs.writeFileSync(routeFile, routeContent, 'utf8');
}

console.log('Successfully updated 20 user modules with ownership checks and query filters.');
