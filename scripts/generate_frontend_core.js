const fs = require('fs');

// 1. Roles
fs.writeFileSync('frontend/src/constants/roles.ts', `export const ROLES = {
  USER: 'user',
  TRAINER: 'trainer',
  ADMIN: 'admin',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];
`);

// 2. Types
fs.writeFileSync('frontend/src/types/common.types.ts', `export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: any;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
`);

fs.writeFileSync('frontend/src/types/auth.types.ts', `import { UserRole } from '../constants/roles';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, tokens: AuthTokens) => void;
  clearAuth: () => void;
}
`);

fs.writeFileSync('frontend/src/types/user.types.ts', `export interface UserProfile {
  id: string;
  userId: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  height?: number; // cm
  weight?: number; // kg
  targetWeight?: number;
  fitnessLevel?: 'beginner' | 'intermediate' | 'advanced';
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  dietaryPreference?: string;
}
`);

fs.writeFileSync('frontend/src/types/trainer.types.ts', `export interface TrainerProfile {
  id: string;
  userId: string;
  specialties: string[];
  certifications: {
    title: string;
    issuingOrganization: string;
    issueDate: string;
    documentUrl?: string;
    verified: boolean;
  }[];
  experienceYears: number;
  hourlyRate: number;
  bio: string;
  isVerified: boolean;
}
`);

// 3. Constants
fs.writeFileSync('frontend/src/constants/measurements.ts', `export const MEASUREMENT_UNITS = {
  WEIGHT: {
    KG: 'kg',
    LBS: 'lbs',
  },
  HEIGHT: {
    CM: 'cm',
    FT_IN: 'ft/in',
  },
  WATER: {
    ML: 'ml',
    L: 'l',
    OZ: 'fl oz',
  },
  DISTANCE: {
    KM: 'km',
    MILES: 'miles',
  },
} as const;
`);

fs.writeFileSync('frontend/src/constants/routes.ts', `export { ROUTE_PATHS } from '../app/router/routePaths';
`);

// 4. Utils
fs.writeFileSync('frontend/src/utils/formatDate.ts', `export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
`);

fs.writeFileSync('frontend/src/utils/formatNumber.ts', `export function formatNumber(value: number, decimals: number = 2): string {
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}
`);

fs.writeFileSync('frontend/src/utils/validators.ts', `import { z } from 'zod';

export const emailSchema = z.string().email('Please enter a valid email address');
export const passwordSchema = z.string().min(8, 'Password must be at least 8 characters');
`);

// 5. Services & Store
fs.writeFileSync('frontend/src/services/apiClient.ts', `import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = \`Bearer \${token}\`;
  }
  return config;
});
`);

fs.writeFileSync('frontend/src/services/authService.ts', `import { apiClient } from './apiClient';
import { ApiResponse } from '../types/common.types';

export const authService = {
  login: async (credentials: any): Promise<ApiResponse> => {
    const res = await apiClient.post('/auth/login', credentials);
    return res.data;
  },
  register: async (userData: any): Promise<ApiResponse> => {
    const res = await apiClient.post('/auth/register', userData);
    return res.data;
  },
  logout: async (): Promise<ApiResponse> => {
    const res = await apiClient.post('/auth/logout');
    return res.data;
  },
};
`);

fs.writeFileSync('frontend/src/services/notificationService.ts', `import { apiClient } from './apiClient';

export const notificationService = {
  getAll: async () => (await apiClient.get('/notifications')).data,
  markAsRead: async (id: string) => (await apiClient.patch(\`/notifications/\${id}/read\`)).data,
};
`);

fs.writeFileSync('frontend/src/services/uploadService.ts', `import { apiClient } from './apiClient';

export const uploadService = {
  uploadFile: async (formData: FormData) => {
    const res = await apiClient.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};
`);

fs.writeFileSync('frontend/src/store/authStore.ts', `import { create } from 'zustand';
import { AuthState, User, AuthTokens } from '../types/auth.types';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: false,
  setAuth: (user: User, tokens: AuthTokens) => {
    localStorage.setItem('accessToken', tokens.accessToken);
    set({ user, tokens, isAuthenticated: true });
  },
  clearAuth: () => {
    localStorage.removeItem('accessToken');
    set({ user: null, tokens: null, isAuthenticated: false });
  },
}));
`);

fs.writeFileSync('frontend/src/store/notificationStore.ts', `import { create } from 'zustand';

interface NotificationItem {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

interface NotificationState {
  notifications: NotificationItem[];
  addNotification: (notification: Omit<NotificationItem, 'id'>) => void;
  removeNotification: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  addNotification: (n) =>
    set((state) => ({
      notifications: [...state.notifications, { ...n, id: Math.random().toString(36).substring(7) }],
    })),
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((item) => item.id !== id),
    })),
}));
`);

// 6. Hooks
fs.writeFileSync('frontend/src/hooks/useAuth.ts', `import { useAuthStore } from '../store/authStore';

export const useAuth = () => {
  return useAuthStore();
};
`);

fs.writeFileSync('frontend/src/hooks/useDebounce.ts', `import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
`);

fs.writeFileSync('frontend/src/hooks/usePagination.ts', `import { useState } from 'react';

export function usePagination(initialPage: number = 1, initialLimit: number = 10) {
  const [page, setPage] = useState<number>(initialPage);
  const [limit, setLimit] = useState<number>(initialLimit);

  return {
    page,
    limit,
    setPage,
    setLimit,
    nextPage: () => setPage((p) => p + 1),
    prevPage: () => setPage((p) => Math.max(1, p - 1)),
  };
}
`);

// 7. Common Components
fs.writeFileSync('frontend/src/components/common/PageLoader.tsx', `import React from 'react';

export const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center min-h-[50vh]">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
  </div>
);

export default PageLoader;
`);

fs.writeFileSync('frontend/src/components/common/EmptyState.tsx', `import React from 'react';

interface EmptyStateProps {
  title?: string;
  message?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No Data Found',
  message = 'There is currently no data to display.',
}) => (
  <div className="text-center py-12 px-4">
    <div className="text-gray-400 mb-2 font-semibold">{title}</div>
    <div className="text-gray-500 text-sm">{message}</div>
  </div>
);

export default EmptyState;
`);

fs.writeFileSync('frontend/src/components/common/ErrorBoundary.tsx', `import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center">
          <h2 className="text-xl font-bold text-red-600">Something went wrong</h2>
          <p className="text-gray-600 mt-2">{this.state.error?.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
`);

fs.writeFileSync('frontend/src/components/common/ProtectedRoute.tsx', `import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
`);

fs.writeFileSync('frontend/src/components/common/RoleGuard.tsx', `import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { UserRole } from '../../constants/roles';

interface RoleGuardProps {
  allowedRoles: UserRole[];
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles }) => {
  const { user } = useAuthStore();

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default RoleGuard;
`);

// 8. Layouts
fs.writeFileSync('frontend/src/app/layouts/PublicLayout.tsx', `import React from 'react';
import { Outlet, Link } from 'react-router-dom';

export const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-blue-600 flex items-center gap-2">
            FitnessTracker
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium text-gray-700">
            <Link to="/" className="hover:text-blue-600">Home</Link>
            <Link to="/about" className="hover:text-blue-600">About</Link>
            <Link to="/features" className="hover:text-blue-600">Features</Link>
            <Link to="/pricing" className="hover:text-blue-600">Pricing</Link>
            <Link to="/contact" className="hover:text-blue-600">Contact</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-blue-600">Sign In</Link>
            <Link to="/register" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Get Started</Link>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="bg-white border-t border-gray-200 py-6 text-center text-sm text-gray-500">
        Fitness Tracker & Management Platform © 2026. Academic Demonstration.
      </footer>
    </div>
  );
};

export default PublicLayout;
`);

fs.writeFileSync('frontend/src/app/layouts/AuthLayout.tsx', `import React from 'react';
import { Outlet, Link } from 'react-router-dom';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gray-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <Link to="/" className="text-2xl font-black text-blue-600 tracking-tight">FitnessTracker</Link>
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-xl sm:px-10 border border-gray-100">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
`);

fs.writeFileSync('frontend/src/app/layouts/UserLayout.tsx', `import React from 'react';
import { Outlet, Link } from 'react-router-dom';

export const UserLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <span className="font-bold text-lg text-blue-600">User Portal</span>
        </div>
        <nav className="flex-1 p-4 space-y-1 text-sm font-medium text-gray-600">
          <Link to="/user/dashboard" className="block px-3 py-2 rounded-lg hover:bg-blue-50 hover:text-blue-600">Dashboard</Link>
          <Link to="/user/workouts" className="block px-3 py-2 rounded-lg hover:bg-blue-50 hover:text-blue-600">Workouts</Link>
          <Link to="/user/nutrition" className="block px-3 py-2 rounded-lg hover:bg-blue-50 hover:text-blue-600">Nutrition</Link>
          <Link to="/user/progress" className="block px-3 py-2 rounded-lg hover:bg-blue-50 hover:text-blue-600">Progress</Link>
          <Link to="/user/community" className="block px-3 py-2 rounded-lg hover:bg-blue-50 hover:text-blue-600">Community</Link>
          <Link to="/user/profile" className="block px-3 py-2 rounded-lg hover:bg-blue-50 hover:text-blue-600">Profile</Link>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default UserLayout;
`);

fs.writeFileSync('frontend/src/app/layouts/TrainerLayout.tsx', `import React from 'react';
import { Outlet, Link } from 'react-router-dom';

export const TrainerLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <span className="font-bold text-lg text-emerald-600">Trainer Portal</span>
        </div>
        <nav className="flex-1 p-4 space-y-1 text-sm font-medium text-gray-600">
          <Link to="/trainer/dashboard" className="block px-3 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600">Dashboard</Link>
          <Link to="/trainer/clients" className="block px-3 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600">Clients</Link>
          <Link to="/trainer/workout-plans" className="block px-3 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600">Workout Plans</Link>
          <Link to="/trainer/diet-plans" className="block px-3 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600">Diet Plans</Link>
          <Link to="/trainer/appointments" className="block px-3 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600">Appointments</Link>
          <Link to="/trainer/profile" className="block px-3 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600">Profile</Link>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default TrainerLayout;
`);

fs.writeFileSync('frontend/src/app/layouts/AdminLayout.tsx', `import React from 'react';
import { Outlet, Link } from 'react-router-dom';

export const AdminLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <span className="font-bold text-lg text-white">Admin Console</span>
        </div>
        <nav className="flex-1 p-4 space-y-1 text-sm font-medium text-slate-300">
          <Link to="/admin/dashboard" className="block px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white">Dashboard</Link>
          <Link to="/admin/users" className="block px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white">Users</Link>
          <Link to="/admin/trainers" className="block px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white">Trainers</Link>
          <Link to="/admin/subscriptions" className="block px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white">Subscriptions</Link>
          <Link to="/admin/reports" className="block px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white">Reports</Link>
          <Link to="/admin/roles-permissions" className="block px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white">RBAC</Link>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
`);

console.log('Frontend core supporting files written successfully.');
