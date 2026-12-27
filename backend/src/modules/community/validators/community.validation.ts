import { z } from 'zod';

export const createCommunitySchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().optional(),
  trainerId: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateCommunitySchema = createCommunitySchema.partial().passthrough();

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment content is required.').max(2000),
});

export const reportCommunitySchema = z.object({
  reason: z.string().trim().min(1, 'A report reason is required.').max(500),
});
