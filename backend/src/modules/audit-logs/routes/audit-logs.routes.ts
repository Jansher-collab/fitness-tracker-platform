import { Router } from 'express';
import { auditLogsController } from '../controllers/audit-logs.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { createAuditLogsSchema, updateAuditLogsSchema } from '../validators/audit-logs.validation';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';

export const auditLogsRouter = Router();

auditLogsRouter.use(authenticate, requireRole('admin'));

auditLogsRouter.get('/', (req, res, next) => auditLogsController.getAll(req, res, next));
auditLogsRouter.get('/:id', (req, res, next) => auditLogsController.getById(req, res, next));
auditLogsRouter.post('/', validate(createAuditLogsSchema), (req, res, next) => auditLogsController.create(req, res, next));
auditLogsRouter.patch('/:id', validate(updateAuditLogsSchema), (req, res, next) => auditLogsController.update(req, res, next));
auditLogsRouter.delete('/:id', (req, res, next) => auditLogsController.remove(req, res, next));

export default auditLogsRouter;
