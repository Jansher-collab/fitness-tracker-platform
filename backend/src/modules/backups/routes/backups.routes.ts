import { Router } from 'express';
import { backupsController } from '../controllers/backups.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { createBackupsSchema, updateBackupsSchema } from '../validators/backups.validation';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';

export const backupsRouter = Router();

backupsRouter.use(authenticate, requireRole('admin'));

backupsRouter.get('/', (req, res, next) => backupsController.getAll(req, res, next));
backupsRouter.post('/snapshot', (req, res, next) => backupsController.createSnapshot(req, res, next));
backupsRouter.get('/:id/download', (req, res, next) => backupsController.download(req, res, next));
backupsRouter.get('/:id', (req, res, next) => backupsController.getById(req, res, next));
backupsRouter.post('/', validate(createBackupsSchema), (req, res, next) => backupsController.create(req, res, next));
backupsRouter.patch('/:id', validate(updateBackupsSchema), (req, res, next) => backupsController.update(req, res, next));
backupsRouter.delete('/:id', (req, res, next) => backupsController.remove(req, res, next));

export default backupsRouter;
