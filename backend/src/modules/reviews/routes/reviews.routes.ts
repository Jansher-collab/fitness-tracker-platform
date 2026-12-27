import { Router } from 'express';
import { reviewsController } from '../controllers/reviews.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { createReviewsSchema, updateReviewsSchema } from '../validators/reviews.validation';

export const reviewsRouter = Router();

reviewsRouter.get('/', optionalAuthenticate, (req, res, next) => reviewsController.getAll(req, res, next));
reviewsRouter.get('/:id', optionalAuthenticate, (req, res, next) => reviewsController.getById(req, res, next));
reviewsRouter.post('/', authenticate, validate(createReviewsSchema), (req, res, next) => reviewsController.create(req, res, next));
reviewsRouter.patch('/:id', authenticate, validate(updateReviewsSchema), (req, res, next) => reviewsController.update(req, res, next));
reviewsRouter.delete('/:id', authenticate, (req, res, next) => reviewsController.remove(req, res, next));

export default reviewsRouter;
