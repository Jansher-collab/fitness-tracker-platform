import { z } from 'zod';

export const createAuditLogsSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const updateAuditLogsSchema = createAuditLogsSchema.partial();
