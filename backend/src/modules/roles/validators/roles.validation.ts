import { z } from 'zod';

export const createRolesSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateRolesSchema = createRolesSchema.partial().passthrough();
