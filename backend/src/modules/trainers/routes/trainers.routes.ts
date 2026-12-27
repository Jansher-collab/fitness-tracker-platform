import { Router } from 'express';
import { trainersController } from '../controllers/trainers.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { createTrainersSchema, updateTrainersSchema } from '../validators/trainers.validation';

export const trainersRouter = Router();

trainersRouter.get('/', optionalAuthenticate, (req, res, next) => trainersController.getAll(req, res, next));
trainersRouter.get('/:id', optionalAuthenticate, (req, res, next) => trainersController.getById(req, res, next));
trainersRouter.post('/', authenticate, validate(createTrainersSchema), (req, res, next) => trainersController.create(req, res, next));
trainersRouter.patch('/:id', authenticate, validate(updateTrainersSchema), (req, res, next) => trainersController.update(req, res, next));
trainersRouter.delete('/:id', authenticate, (req, res, next) => trainersController.remove(req, res, next));

export default trainersRouter;
