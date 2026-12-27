import { Router } from 'express';
import { rolesController } from '../controllers/roles.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { createRolesSchema, updateRolesSchema } from '../validators/roles.validation';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';

export const rolesRouter = Router();

rolesRouter.use(authenticate, requireRole('admin'));

rolesRouter.get('/', (req, res, next) => rolesController.getAll(req, res, next));
rolesRouter.get('/:id', (req, res, next) => rolesController.getById(req, res, next));
rolesRouter.post('/', validate(createRolesSchema), (req, res, next) => rolesController.create(req, res, next));
rolesRouter.patch('/:id', validate(updateRolesSchema), (req, res, next) => rolesController.update(req, res, next));
rolesRouter.delete('/:id', (req, res, next) => rolesController.remove(req, res, next));

export default rolesRouter;
