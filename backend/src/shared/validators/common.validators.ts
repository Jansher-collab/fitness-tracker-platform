import { z } from 'zod';

export const mongoIdValidator = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

export const paginationValidator = z.object({
  page: z.string().optional().transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
  limit: z.string().optional().transform((val) => (val ? Math.max(1, Math.min(100, parseInt(val, 10))) : 10)),
  search: z.string().optional(),
});
