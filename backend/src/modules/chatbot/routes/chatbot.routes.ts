import { Router } from 'express';
import { chatbotController } from '../controllers/chatbot.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { chatbotRateLimiter } from '../../../middlewares/rateLimit.middleware';
import { optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { chatMessageSchema } from '../validators/chatbot.validation';

export const chatbotRouter = Router();

chatbotRouter.post(
  '/message',
  chatbotRateLimiter,
  optionalAuthenticate,
  validate(chatMessageSchema),
  (req, res, next) => chatbotController.ask(req, res, next)
);

export default chatbotRouter;
