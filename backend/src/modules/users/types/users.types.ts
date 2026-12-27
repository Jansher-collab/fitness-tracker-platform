export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'athlete';
export type TrainerStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = 'user' | 'trainer' | 'admin';

export interface IUsers {
  id?: string;
  name?: string;
  fullName?: string;
  email?: string;
  password?: string;
  role?: UserRole;
  gender?: Gender;
  dateOfBirth?: Date | string;
  height?: number; // in cm
  weight?: number; // in kg
  fitnessLevel?: FitnessLevel;
  fitnessGoals?: string[];
  termsConsent?: boolean;
  privacyConsent?: boolean;
  isEmailVerified?: boolean;
  verificationToken?: string | null;
  verificationTokenExpires?: Date | null;
  resetPasswordToken?: string | null;
  resetPasswordExpires?: Date | null;
  trainerStatus?: TrainerStatus;
  loginAttempts?: number;
  lockUntil?: Date | null;
  avatar?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  adminId?: string;
  status?: string;
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}
