import { NextFunction, Request, Response } from 'express';
import { chatbotService } from '../services/chatbot.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { AppError } from '../../../shared/errors/AppError';

export class ChatbotController {
  async ask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = chatbotService.answer(req.body.message, req.user?.role);
      sendSuccess(res, result, 'Assistant response generated');
    } catch {
      next(new AppError('Chatbot is temporarily unavailable. Please try again.', 503));
    }
  }
}

export const chatbotController = new ChatbotController();
