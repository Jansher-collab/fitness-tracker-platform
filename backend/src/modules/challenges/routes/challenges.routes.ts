import { Router } from 'express';
import { challengesController } from '../controllers/challenges.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createChallengesSchema, updateChallengesSchema } from '../validators/challenges.validation';

export const challengesRouter = Router();

challengesRouter.get('/', optionalAuthenticate, (req, res, next) => challengesController.getAll(req, res, next));
challengesRouter.get('/leaderboard', authenticate, (req, res, next) => challengesController.getLeaderboard(req, res, next));
challengesRouter.get('/:id', optionalAuthenticate, (req, res, next) => challengesController.getById(req, res, next));
challengesRouter.post('/:id/join', authenticate, (req, res, next) => challengesController.join(req, res, next));
challengesRouter.post('/:id/progress', authenticate, (req, res, next) => challengesController.logProgress(req, res, next));
challengesRouter.post('/', authenticate, requireRole('admin'), validate(createChallengesSchema), (req, res, next) => challengesController.create(req, res, next));
challengesRouter.patch('/:id', authenticate, requireRole('admin'), validate(updateChallengesSchema), (req, res, next) => challengesController.update(req, res, next));
challengesRouter.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => challengesController.remove(req, res, next));

export default challengesRouter;
