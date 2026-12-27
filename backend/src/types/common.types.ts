export type UserRole = 'user' | 'trainer' | 'admin';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  isEmailVerified?: boolean;
  jti?: string;
}

export interface RefreshTokenPayload extends JwtPayload {
  jti: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
