import { z } from 'zod';

export const createReferralsSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().optional(),
  trainerId: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateReferralsSchema = createReferralsSchema.partial().passthrough();

export const referralInviteSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
}).strict();

export const redeemReferralSchema = z.object({
  code: z.string().trim().min(4).max(40),
}).strict();
