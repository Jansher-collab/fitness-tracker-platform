import { Router } from 'express';
import { contentController } from '../controllers/content.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createContentSchema, updateContentSchema } from '../validators/content.validation';

export const contentRouter = Router();

contentRouter.get('/', optionalAuthenticate, (req, res, next) => contentController.getAll(req, res, next));
contentRouter.get('/:id', optionalAuthenticate, (req, res, next) => contentController.getById(req, res, next));
contentRouter.post('/', authenticate, requireRole('admin'), validate(createContentSchema), (req, res, next) => contentController.create(req, res, next));
contentRouter.patch('/:id', authenticate, requireRole('admin'), validate(updateContentSchema), (req, res, next) => contentController.update(req, res, next));
contentRouter.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => contentController.remove(req, res, next));

export default contentRouter;
