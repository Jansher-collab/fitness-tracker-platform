import { z } from 'zod';

export const createMessagesSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().optional(),
  trainerId: z.string().optional(),
  conversationId: z.string().optional(),
  recipientId: z.string().optional(),
  body: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateMessagesSchema = createMessagesSchema.partial().passthrough();

export const sendMessageSchema = z.object({
  recipientId: z.string().trim().min(1),
  body: z.string().trim().min(1).max(2000),
}).strict();

export const markConversationReadSchema = z.object({
  conversationId: z.string().trim().min(1),
}).strict();
