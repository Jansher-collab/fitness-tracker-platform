import { UserRole } from '../constants/roles';
export type { UserRole };

export interface User {
  id: string;
  _id?: string;
  name?: string;
  fullName?: string;
  email: string;
  role: UserRole;
  gender?: string;
  dateOfBirth?: string;
  height?: number;
  weight?: number;
  fitnessLevel?: string;
  fitnessGoals?: string[];
  isEmailVerified?: boolean;
  trainerStatus?: 'pending' | 'approved' | 'rejected';
  avatar?: string;
  createdAt?: string;
  title?: string;
  metadata?: {
    bio?: string;
    phone?: string;
    city?: string;
    preferences?: Record<string, unknown>;
    settings?: {
      transformationComparison?: { beforeId?: string; afterId?: string };
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
}

export interface AuthResult {
  user: User;
  tokens: AuthTokens;
}

export interface RegisterResult {
  user: User;
  tokens?: AuthTokens;
  requiresEmailVerification?: boolean;
  emailNotifications?: unknown[];
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, tokens: AuthTokens) => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
}
