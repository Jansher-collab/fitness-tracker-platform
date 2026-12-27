import { apiClient } from './apiClient';
import { ApiResponse } from '../types/common.types';
import type { AuthResult, RegisterResult } from '../types/auth.types';

export const authService = {
  register: async (userData: Record<string, unknown>): Promise<ApiResponse<RegisterResult>> => {
    const res = await apiClient.post('/auth/register', userData);
    return res.data;
  },

  trainerRegister: async (trainerData: Record<string, unknown>): Promise<ApiResponse<RegisterResult>> => {
    const res = await apiClient.post('/auth/trainer/register', trainerData);
    return res.data;
  },

  login: async (credentials: { email: string; password: string; rememberMe?: boolean }): Promise<ApiResponse<AuthResult>> => {
    const res = await apiClient.post('/auth/login', credentials);
    return res.data;
  },

  trainerLogin: async (credentials: { email: string; password: string }): Promise<ApiResponse<AuthResult>> => {
    const res = await apiClient.post('/auth/trainer/login', credentials);
    return res.data;
  },

  adminLogin: async (credentials: { email: string; password: string }): Promise<ApiResponse<AuthResult>> => {
    const res = await apiClient.post('/auth/admin/login', credentials);
    return res.data;
  },

  forgotPassword: async (data: { email: string }): Promise<ApiResponse> => {
    const res = await apiClient.post('/auth/forgot-password', data);
    return res.data;
  },

  resetPassword: async (data: { token: string; newPassword: string; confirmPassword: string }): Promise<ApiResponse> => {
    const res = await apiClient.post('/auth/reset-password', data);
    return res.data;
  },

  verifyEmail: async (token: string): Promise<ApiResponse> => {
    const res = await apiClient.get(`/auth/verify-email/${token}`);
    return res.data;
  },

  resendVerification: async (email: string): Promise<ApiResponse> => {
    const res = await apiClient.post('/auth/resend-verification', { email });
    return res.data;
  },

  refreshToken: async (refreshToken: string): Promise<ApiResponse> => {
    const res = await apiClient.post('/auth/refresh', { refreshToken });
    return res.data;
  },

  logout: async (): Promise<ApiResponse> => {
    const refreshToken = localStorage.getItem('refreshToken');
    const res = await apiClient.post('/auth/logout', refreshToken ? { refreshToken } : {});
    return res.data;
  },

  getMe: async (): Promise<ApiResponse> => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
};
