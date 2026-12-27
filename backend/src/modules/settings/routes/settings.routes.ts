import { Router } from 'express';
import { settingsController } from '../controllers/settings.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createSettingsSchema, updateSettingsSchema } from '../validators/settings.validation';

export const settingsRouter = Router();

settingsRouter.get('/', optionalAuthenticate, (req, res, next) => settingsController.getAll(req, res, next));
settingsRouter.get('/:id', optionalAuthenticate, (req, res, next) => settingsController.getById(req, res, next));
settingsRouter.post('/', authenticate, requireRole('admin'), validate(createSettingsSchema), (req, res, next) => settingsController.create(req, res, next));
settingsRouter.patch('/:id', authenticate, requireRole('admin'), validate(updateSettingsSchema), (req, res, next) => settingsController.update(req, res, next));
settingsRouter.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => settingsController.remove(req, res, next));

export default settingsRouter;
