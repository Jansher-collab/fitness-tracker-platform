import { Router } from 'express';
import { exercisesController } from '../controllers/exercises.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { createExercisesSchema, updateExercisesSchema } from '../validators/exercises.validation';

export const exercisesRouter = Router();

exercisesRouter.get('/', optionalAuthenticate, (req, res, next) => exercisesController.getAll(req, res, next));
exercisesRouter.get('/:id', optionalAuthenticate, (req, res, next) => exercisesController.getById(req, res, next));
exercisesRouter.post('/', authenticate, validate(createExercisesSchema), (req, res, next) => exercisesController.create(req, res, next));
exercisesRouter.patch('/:id', authenticate, validate(updateExercisesSchema), (req, res, next) => exercisesController.update(req, res, next));
exercisesRouter.delete('/:id', authenticate, (req, res, next) => exercisesController.remove(req, res, next));

export default exercisesRouter;
