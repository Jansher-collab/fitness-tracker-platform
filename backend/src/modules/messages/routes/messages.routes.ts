import { Router } from 'express';
import { messagesController } from '../controllers/messages.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import {
  createMessagesSchema,
  sendMessageSchema,
  updateMessagesSchema,
} from '../validators/messages.validation';

export const messagesRouter = Router();

messagesRouter.use(authenticate);

messagesRouter.get('/conversations', (req, res, next) =>
  messagesController.getConversations(req, res, next)
);
messagesRouter.get('/conversations/:conversationId', (req, res, next) =>
  messagesController.getConversation(req, res, next)
);
messagesRouter.post('/conversations/:conversationId/read', (req, res, next) =>
  messagesController.markConversationRead(req, res, next)
);
messagesRouter.post('/send', validate(sendMessageSchema), (req, res, next) =>
  messagesController.send(req, res, next)
);
messagesRouter.get('/', (req, res, next) => messagesController.getAll(req, res, next));
messagesRouter.get('/:id', (req, res, next) => messagesController.getById(req, res, next));
messagesRouter.post('/', validate(createMessagesSchema), (req, res, next) =>
  messagesController.create(req, res, next)
);
messagesRouter.patch('/:id', validate(updateMessagesSchema), (req, res, next) =>
  messagesController.update(req, res, next)
);
messagesRouter.delete('/:id', (req, res, next) => messagesController.remove(req, res, next));

export default messagesRouter;
