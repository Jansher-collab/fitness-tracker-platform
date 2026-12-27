import { Router } from 'express';
import { paymentsController } from '../controllers/payments.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createPaymentsSchema, updatePaymentsSchema } from '../validators/payments.validation';

export const paymentsRouter = Router();

paymentsRouter.use(authenticate);

paymentsRouter.get('/', (req, res, next) => paymentsController.getAll(req, res, next));
paymentsRouter.get('/:id', (req, res, next) => paymentsController.getById(req, res, next));
paymentsRouter.post('/', validate(createPaymentsSchema), (req, res, next) => paymentsController.create(req, res, next));
paymentsRouter.patch('/:id', validate(updatePaymentsSchema), (req, res, next) => paymentsController.update(req, res, next));
paymentsRouter.delete('/:id', (req, res, next) => paymentsController.remove(req, res, next));

export default paymentsRouter;
