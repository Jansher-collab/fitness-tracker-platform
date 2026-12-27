import { z } from 'zod';

export const createActivityLogsSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateActivityLogsSchema = createActivityLogsSchema.partial().passthrough();
