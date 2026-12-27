import { Router } from 'express';
import { permissionsController } from '../controllers/permissions.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { createPermissionsSchema, updatePermissionsSchema } from '../validators/permissions.validation';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';

export const permissionsRouter = Router();

permissionsRouter.use(authenticate, requireRole('admin'));

permissionsRouter.get('/', (req, res, next) => permissionsController.getAll(req, res, next));
permissionsRouter.get('/:id', (req, res, next) => permissionsController.getById(req, res, next));
permissionsRouter.post('/', validate(createPermissionsSchema), (req, res, next) => permissionsController.create(req, res, next));
permissionsRouter.patch('/:id', validate(updatePermissionsSchema), (req, res, next) => permissionsController.update(req, res, next));
permissionsRouter.delete('/:id', (req, res, next) => permissionsController.remove(req, res, next));

export default permissionsRouter;
