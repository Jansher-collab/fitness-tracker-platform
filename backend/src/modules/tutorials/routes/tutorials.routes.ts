import { Router } from 'express';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { validate } from '../../../middlewares/validate.middleware';
import { tutorialsController } from '../controllers/tutorials.controller';
import { createTutorialSchema, reviewTutorialSchema, updateTutorialSchema } from '../validators/tutorials.validation';

export const tutorialsRouter = Router();

// Public catalog and approved fitness videos. Unpublished/pending/rejected
// records are only reachable through the admin-restricted routes below.
tutorialsRouter.get('/', optionalAuthenticate, (req, res, next) => tutorialsController.getAll(req, res, next));
tutorialsRouter.get('/pending', authenticate, requireRole('admin'), (req, res, next) =>
  tutorialsController.getPending(req, res, next)
);
tutorialsRouter.get('/:id', optionalAuthenticate, (req, res, next) => tutorialsController.getById(req, res, next));

tutorialsRouter.post(
  '/',
  authenticate,
  requireRole('admin', 'trainer'),
  validate(createTutorialSchema),
  (req, res, next) => tutorialsController.create(req, res, next)
);
tutorialsRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate(updateTutorialSchema),
  (req, res, next) => tutorialsController.update(req, res, next)
);
tutorialsRouter.post(
  '/:id/review',
  authenticate,
  requireRole('admin'),
  validate(reviewTutorialSchema),
  (req, res, next) => tutorialsController.review(req, res, next)
);
tutorialsRouter.delete('/:id', authenticate, requireRole('admin'), (req, res, next) =>
  tutorialsController.remove(req, res, next)
);

export default tutorialsRouter;
