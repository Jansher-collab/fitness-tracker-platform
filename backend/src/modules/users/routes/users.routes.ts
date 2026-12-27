import { Router } from 'express';
import { usersController } from '../controllers/users.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createUsersSchema, updateUsersSchema } from '../validators/users.validation';
import { upload } from '../../../middlewares/upload.middleware';

export const usersRouter = Router();

usersRouter.get('/', optionalAuthenticate, (req, res, next) => usersController.getAll(req, res, next));
usersRouter.get('/:id', authenticate, (req, res, next) => usersController.getById(req, res, next));
usersRouter.post('/', authenticate, requireRole('admin'), validate(createUsersSchema), (req, res, next) => usersController.create(req, res, next));
usersRouter.post('/:id/accreditation', authenticate, requireRole('admin'), (req, res, next) => usersController.accreditTrainer(req, res, next));
usersRouter.post('/:id/avatar', authenticate, upload.single('avatar'), (req, res, next) => usersController.uploadAvatar(req, res, next));
usersRouter.patch('/:id', authenticate, validate(updateUsersSchema), (req, res, next) => usersController.update(req, res, next));
usersRouter.delete('/:id', authenticate, (req, res, next) => usersController.remove(req, res, next));

export default usersRouter;

