import { isAxiosError } from 'axios';
import { apiClient } from './apiClient';

export interface ChatbotLink {
  label: string;
  path: string;
}

export interface ChatbotReply {
  answer: string;
  topic: string;
  sources: string[];
  links?: ChatbotLink[];
}

export const chatbotService = {
  ask: async (message: string): Promise<ChatbotReply> => {
    try {
      const res = await apiClient.post('/chatbot/message', { message });
      return res.data.data;
    } catch (err) {
      const message = isAxiosError(err)
        ? err.response?.data?.message ||
          (err.request && !err.response
            ? 'The assistant could not be reached. Check your connection and try again.'
            : 'The assistant is temporarily unavailable. Please try again.')
        : 'The assistant is temporarily unavailable. Please try again.';
      throw new Error(message, { cause: err });
    }
  },
};
