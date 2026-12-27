import { Router } from 'express';
import { appointmentsController } from '../controllers/appointments.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import {
  availabilityUpdateSchema,
  bookAppointmentSchema,
  cancelAppointmentSchema,
  createAppointmentsSchema,
  rescheduleAppointmentSchema,
  updateAppointmentsSchema,
} from '../validators/appointments.validation';

export const appointmentsRouter = Router();

appointmentsRouter.use(authenticate);

appointmentsRouter.get('/availability/:trainerId', (req, res, next) =>
  appointmentsController.getAvailability(req, res, next)
);
appointmentsRouter.patch('/availability', validate(availabilityUpdateSchema), (req, res, next) =>
  appointmentsController.updateAvailability(req, res, next)
);
appointmentsRouter.post('/book', validate(bookAppointmentSchema), (req, res, next) =>
  appointmentsController.book(req, res, next)
);
appointmentsRouter.get('/', (req, res, next) => appointmentsController.getAll(req, res, next));
appointmentsRouter.get('/:id', (req, res, next) => appointmentsController.getById(req, res, next));
appointmentsRouter.post('/', validate(createAppointmentsSchema), (req, res, next) =>
  appointmentsController.create(req, res, next)
);
appointmentsRouter.post('/:id/reschedule', validate(rescheduleAppointmentSchema), (req, res, next) =>
  appointmentsController.reschedule(req, res, next)
);
appointmentsRouter.post('/:id/cancel', validate(cancelAppointmentSchema), (req, res, next) =>
  appointmentsController.cancel(req, res, next)
);
appointmentsRouter.patch('/:id', validate(updateAppointmentsSchema), (req, res, next) =>
  appointmentsController.update(req, res, next)
);
appointmentsRouter.delete('/:id', (req, res, next) => appointmentsController.remove(req, res, next));

export default appointmentsRouter;
