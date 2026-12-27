import { Router } from 'express';
import { foodController } from '../controllers/food.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { createFoodSchema, updateFoodSchema } from '../validators/food.validation';

export const foodRouter = Router();

foodRouter.get('/', optionalAuthenticate, (req, res, next) => foodController.getAll(req, res, next));
foodRouter.get('/:id', optionalAuthenticate, (req, res, next) => foodController.getById(req, res, next));
foodRouter.post('/', authenticate, validate(createFoodSchema), (req, res, next) => foodController.create(req, res, next));
foodRouter.patch('/:id', authenticate, validate(updateFoodSchema), (req, res, next) => foodController.update(req, res, next));
foodRouter.delete('/:id', authenticate, (req, res, next) => foodController.remove(req, res, next));

export default foodRouter;
