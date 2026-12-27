import { create } from 'zustand';
import { AuthState, User, AuthTokens } from '../types/auth.types';

const getInitialUser = (): User | null => {
  try {
    const raw = localStorage.getItem('authUser');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const getInitialToken = (): string | null => {
  return localStorage.getItem('accessToken');
};

const getInitialRefreshToken = (): string | null => {
  return localStorage.getItem('refreshToken');
};

const initialToken = getInitialToken();
const initialRefreshToken = getInitialRefreshToken();
const initialUser = getInitialUser();

export const useAuthStore = create<AuthState>((set) => ({
  user: initialUser,
  tokens: initialToken
    ? {
        accessToken: initialToken,
        ...(initialRefreshToken ? { refreshToken: initialRefreshToken } : {}),
      }
    : null,
  isAuthenticated: Boolean(initialToken && initialUser),
  isLoading: false,

  setAuth: (user: User, tokens: AuthTokens) => {
    localStorage.setItem('accessToken', tokens.accessToken);
    if (tokens.refreshToken) {
      localStorage.setItem('refreshToken', tokens.refreshToken);
    }
    localStorage.setItem('authUser', JSON.stringify(user));
    set({ user, tokens, isAuthenticated: true, isLoading: false });
  },

  setUser: (user: User) => {
    localStorage.setItem('authUser', JSON.stringify(user));
    set({ user });
  },

  setLoading: (isLoading: boolean) => {
    set({ isLoading });
  },

  clearAuth: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('authUser');
    set({ user: null, tokens: null, isAuthenticated: false, isLoading: false });
  },
}));
