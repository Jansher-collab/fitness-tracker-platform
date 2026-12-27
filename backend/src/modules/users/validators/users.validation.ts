import { z } from 'zod';

export const createUsersSchema = z.object({
  name: z.string().optional(),
  fullName: z.string().optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(['user', 'trainer', 'admin']).optional(),
  trainerStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  isEmailVerified: z.boolean().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().or(z.date()).optional(),
  height: z.number().optional(),
  weight: z.number().optional(),
  fitnessLevel: z.string().optional(),
  fitnessGoals: z.array(z.string()).optional(),
  avatar: z.string().optional(),
  termsConsent: z.boolean().optional(),
  privacyConsent: z.boolean().optional(),
  oldPassword: z.string().optional(),
  newPassword: z.string().min(8).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateUsersSchema = createUsersSchema.partial().passthrough();

