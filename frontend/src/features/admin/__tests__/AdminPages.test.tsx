import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { UserManagementPage } from '../pages/UserManagementPage';
import { TrainerApprovalPage } from '../pages/TrainerApprovalPage';
import { RolesPermissionManagementPage } from '../pages/RolesPermissionManagementPage';
import { AdminLayout } from '../../../app/layouts/AdminLayout';
import { adminService } from '../../../services/adminService';
import { useAuthStore } from '../../../store/authStore';

type MockChartProps = { children?: ReactNode };

// Mock Recharts to avoid jsdom SVG rendering errors
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: MockChartProps) => <div>{children}</div>,
  LineChart: ({ children }: MockChartProps) => <div data-testid="line-chart">{children}</div>,
  Line: () => null,
  BarChart: ({ children }: MockChartProps) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => null,
  AreaChart: ({ children }: MockChartProps) => <svg data-testid="area-chart">{children}</svg>,
  Area: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  CartesianGrid: () => null,
}));

vi.mock('../../../services/adminService', () => ({
  adminService: {
    getDashboardOverview: vi.fn().mockResolvedValue({
      totalUsers: 48,
      totalTrainers: 12,
      pendingTrainers: 3,
      activeSubscriptions: 29,
      totalRevenue: 14250.75,
      openTickets: 4,
      totalWorkouts: 85,
      totalExercises: 140,
      recentActivity: [
        {
          _id: 'act-1',
          title: 'System Deployment',
          description: 'Platform version 2.0 deployed successfully',
          status: 'completed',
          createdAt: new Date().toISOString(),
        },
      ],
      recentPayments: [
        {
          _id: 'pay-1',
          name: 'Pro Coaching Membership',
          status: 'completed',
          metadata: { amount: 149.99 },
          createdAt: new Date().toISOString(),
        },
      ],
      systemHealth: {
        status: 'healthy',
        nodeVersion: 'v20.0.0',
        uptimeSeconds: 86400,
        memoryUsageMb: 128,
        databaseStatus: 'connected',
        timestamp: new Date().toISOString(),
      },
    }),
    getUsers: vi.fn().mockResolvedValue([
      {
        _id: 'user-001',
        fullName: 'Eleanor Vance',
        email: 'eleanor@example.com',
        role: 'user',
        status: 'active',
        fitnessLevel: 'intermediate',
        createdAt: new Date().toISOString(),
      },
    ]),
    getTrainers: vi.fn().mockResolvedValue([
      {
        _id: 'trainer-001',
        fullName: 'Coach Marcus Vance',
        email: 'marcus@fitnesstracker.local',
        role: 'trainer',
        status: 'active',
        trainerStatus: 'pending',
        title: 'CSCS Strength Coach',
        description: 'Elite conditioning coach',
        createdAt: new Date().toISOString(),
      },
    ]),
    approveTrainer: vi.fn().mockResolvedValue({
      _id: 'trainer-001',
      trainerStatus: 'approved',
    }),
    rejectTrainer: vi.fn().mockResolvedValue({
      _id: 'trainer-001',
      trainerStatus: 'rejected',
    }),
    exportToPDF: vi.fn(),
    exportToCSV: vi.fn(),
  },
}));

describe('Phase 3: Admin Panel Frontend & Governance Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: {
        id: 'admin-root',
        fullName: 'System Administrator',
        email: 'admin@fitnesstracker.local',
        role: 'admin',
      },
      tokens: {
        accessToken: 'mock-admin-access-token',
        refreshToken: 'mock-admin-refresh-token',
      },
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it('renders AdminLayout with sidebar navigation and admin role status', () => {
    render(
      <MemoryRouter>
        <AdminLayout />
      </MemoryRouter>
    );

    expect(screen.getByText('FitnessTracker')).toBeInTheDocument();
    expect(screen.getByText('Admin Station')).toBeInTheDocument();
    expect(screen.getByText('User Directory')).toBeInTheDocument();
    expect(screen.getByText('Trainer Accreditation')).toBeInTheDocument();
  });

  it('renders AdminDashboardPage with KPI metrics cards and system health', async () => {
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Administrative Control Station')).toBeInTheDocument();
    expect(adminService.getDashboardOverview).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('$14,250.75')).toBeInTheDocument();
  });

  it('renders UserManagementPage with user accounts directory table', async () => {
    render(
      <MemoryRouter>
        <UserManagementPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Platform User Directory')).toBeInTheDocument();
    expect(adminService.getUsers).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('eleanor@example.com')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter by role')).toBeInTheDocument();
  });

  it('renders TrainerApprovalPage with accreditation queue and pending candidate', async () => {
    render(
      <MemoryRouter>
        <TrainerApprovalPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Trainer Accreditation Queue')).toBeInTheDocument();
    expect(adminService.getTrainers).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('marcus@fitnesstracker.local')).toBeInTheDocument();
  });

  it('renders RolesPermissionManagementPage enforcing 3 roles and single admin account', () => {
    render(
      <MemoryRouter>
        <RolesPermissionManagementPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Roles & RBAC Governance')).toBeInTheDocument();
    expect(screen.getByText('Single Authorized Account')).toBeInTheDocument();
    expect(screen.getByText('Architectural Role Protection Guardrails Enforced')).toBeInTheDocument();
  });
});
