import { Router } from 'express';
import { achievementsController } from '../controllers/achievements.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createAchievementsSchema, updateAchievementsSchema } from '../validators/achievements.validation';

export const achievementsRouter = Router();

achievementsRouter.use(authenticate);

achievementsRouter.get('/', (req, res, next) => achievementsController.getAll(req, res, next));
achievementsRouter.get('/:id', (req, res, next) => achievementsController.getById(req, res, next));
achievementsRouter.post('/', requireRole('admin'), validate(createAchievementsSchema), (req, res, next) => achievementsController.create(req, res, next));
achievementsRouter.patch('/:id', requireRole('admin'), validate(updateAchievementsSchema), (req, res, next) => achievementsController.update(req, res, next));
achievementsRouter.delete('/:id', requireRole('admin'), (req, res, next) => achievementsController.remove(req, res, next));

export default achievementsRouter;
