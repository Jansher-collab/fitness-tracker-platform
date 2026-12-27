import { Router } from 'express';
import { supportController } from '../controllers/support.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import {
  createSupportSchema,
  createTicketSchema,
  replyTicketSchema,
  updateSupportSchema,
  updateTicketStatusSchema,
} from '../validators/support.validation';

export const supportRouter = Router();

supportRouter.get('/', authenticate, (req, res, next) => supportController.getAll(req, res, next));
supportRouter.get('/counters', authenticate, (req, res, next) =>
  supportController.getCounters(req, res, next)
);
supportRouter.post('/', authenticate, validate(createTicketSchema), (req, res, next) =>
  supportController.createTicket(req, res, next)
);
supportRouter.post('/legacy', authenticate, validate(createSupportSchema), (req, res, next) =>
  supportController.create(req, res, next)
);
supportRouter.get('/:id/replies', authenticate, (req, res, next) =>
  supportController.getReplies(req, res, next)
);
supportRouter.get('/:id', authenticate, (req, res, next) => supportController.getById(req, res, next));
supportRouter.post('/:id/replies', authenticate, validate(replyTicketSchema), (req, res, next) =>
  supportController.reply(req, res, next)
);
supportRouter.post('/:id/status', authenticate, validate(updateTicketStatusSchema), (req, res, next) =>
  supportController.setStatus(req, res, next)
);
supportRouter.post('/:id/read', authenticate, (req, res, next) => supportController.markRead(req, res, next));
supportRouter.patch('/:id', authenticate, validate(updateSupportSchema), (req, res, next) =>
  supportController.update(req, res, next)
);
supportRouter.delete('/:id', authenticate, (req, res, next) => supportController.remove(req, res, next));

export default supportRouter;
