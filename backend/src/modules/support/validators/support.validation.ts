import { z } from 'zod';

export const createSupportSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().optional(),
  trainerId: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateSupportSchema = createSupportSchema.partial().passthrough();

export const createTicketSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(4000),
  category: z.string().trim().min(1).max(80).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
}).strict();

export const replyTicketSchema = z.object({
  message: z.string().trim().min(1).max(2000),
}).strict();

export const updateTicketStatusSchema = z.object({
  status: z.enum(['open', 'pending', 'closed']),
  note: z.string().trim().max(300).optional(),
}).strict();
