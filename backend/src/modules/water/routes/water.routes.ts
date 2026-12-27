import { Router } from 'express';
import { waterController } from '../controllers/water.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createWaterSchema, updateWaterSchema } from '../validators/water.validation';

export const waterRouter = Router();

waterRouter.use(authenticate);

waterRouter.get('/', (req, res, next) => waterController.getAll(req, res, next));
waterRouter.get('/:id', (req, res, next) => waterController.getById(req, res, next));
waterRouter.post('/', validate(createWaterSchema), (req, res, next) => waterController.create(req, res, next));
waterRouter.patch('/:id', validate(updateWaterSchema), (req, res, next) => waterController.update(req, res, next));
waterRouter.delete('/:id', (req, res, next) => waterController.remove(req, res, next));

export default waterRouter;
