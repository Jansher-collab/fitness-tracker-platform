import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    email: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password cannot exceed 100 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Password must contain at least one uppercase letter, one lowercase letter, and one number'
      ),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']),
    dateOfBirth: z.string().optional(),
    height: z.number().positive('Height must be a positive number').optional(),
    weight: z.number().positive('Weight must be a positive number').optional(),
    fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced', 'athlete']),
    fitnessGoals: z.array(z.string()).min(1, 'Please select at least one fitness goal'),
    termsConsent: z.literal(true),
    privacyConsent: z.literal(true),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export const trainerLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid trainer email')
    .toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid admin email')
    .toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, 'Refresh token is required'),
});

export const logoutSchema = z
  .object({
    refreshToken: z.string().trim().min(1).optional(),
  })
  .optional();

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Token is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password cannot exceed 100 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Password must contain at least one uppercase letter, one lowercase letter, and one number'
      ),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const resendVerificationSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .toLowerCase(),
});

export const trainerRegisterSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    email: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password cannot exceed 100 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Password must contain at least one uppercase letter, one lowercase letter, and one number'
      ),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    specialty: z.string().trim().min(2, 'Specialty or coaching title is required').max(120),
    yearsExperience: z.coerce.number().min(0, 'Years of experience cannot be negative').max(60),
    certifications: z.string().trim().min(2, 'Certifications or credentials are required').max(500),
    bio: z.string().trim().min(20, 'Professional bio must be at least 20 characters').max(2000),
    hourlyRate: z.coerce.number().min(0).optional(),
    termsConsent: z.literal(true),
    privacyConsent: z.literal(true),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

// Legacy schema compatibility
export const createAuthSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});
export const updateAuthSchema = createAuthSchema.partial();
