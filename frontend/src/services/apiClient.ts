import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/authStore';

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
).replace(/\/$/, '');

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

const SKIP_REFRESH_URLS = [
  '/auth/login',
  '/auth/trainer/login',
  '/auth/admin/login',
  '/auth/refresh',
  '/auth/register',
  '/auth/trainer/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/logout',
];

let refreshPromise: Promise<string> | null = null;

async function requestNewAccessToken(): Promise<string> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const res = await axios.post(`${apiBaseUrl}/auth/refresh`, { refreshToken });
  const result = res.data?.data;
  const tokens = result?.tokens;

  if (!tokens?.accessToken) {
    throw new Error('Refresh response did not contain an access token');
  }

  localStorage.setItem('accessToken', tokens.accessToken);
  if (tokens.refreshToken) {
    localStorage.setItem('refreshToken', tokens.refreshToken);
  }

  const store = useAuthStore.getState();

  if (result?.user) {
    store.setAuth(result.user, tokens);
  } else {
    if (tokens.refreshToken) {
      localStorage.setItem('refreshToken', tokens.refreshToken);
    }
    useAuthStore.setState({
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken || refreshToken,
      },
      isAuthenticated: true,
    });
  }

  return tokens.accessToken;
}

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (!original || error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    const requestUrl = original.url || '';
    if (SKIP_REFRESH_URLS.some((url) => requestUrl.includes(url))) {
      return Promise.reject(error);
    }

    if (!localStorage.getItem('refreshToken')) {
      useAuthStore.getState().clearAuth();
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = requestNewAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const accessToken = await refreshPromise;
      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${accessToken}`;

      return apiClient(original);
    } catch (refreshError) {
      const status = (refreshError as AxiosError)?.response?.status;
      if (status === 400 || status === 401 || status === 403) {
        useAuthStore.getState().clearAuth();
      }
      return Promise.reject(error);
    }
  }
);
