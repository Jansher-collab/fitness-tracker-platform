import { z } from 'zod';

export const createNotificationsSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().optional(),
  trainerId: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateNotificationsSchema = createNotificationsSchema.partial().passthrough();
