import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';
import { useAuthStore } from '../../../store/authStore';

describe('ProtectedRoute RBAC Component', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
  });

  it('redirects unauthenticated user to /login for user role', () => {
    render(
      <MemoryRouter initialEntries={['/user/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['user']} />}>
            <Route path="/user/dashboard" element={<div>User Dashboard Content</div>} />
          </Route>
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects unauthenticated user to /admin/login when allowedRoles is admin', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<div>Admin Dashboard Content</div>} />
          </Route>
          <Route path="/admin/login" element={<div>Admin Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Login Page')).toBeInTheDocument();
  });

  it('redirects unauthenticated user to /trainer/login when allowedRoles is trainer', () => {
    render(
      <MemoryRouter initialEntries={['/trainer/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['trainer']} />}>
            <Route path="/trainer/dashboard" element={<div>Trainer Dashboard Content</div>} />
          </Route>
          <Route path="/trainer/login" element={<div>Trainer Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Trainer Login Page')).toBeInTheDocument();
  });

  it('renders protected child content when user has matching role', () => {
    useAuthStore.getState().setAuth(
      {
        id: '123',
        fullName: 'Test User',
        email: 'user@test.local',
        role: 'user',
      },
      { accessToken: 'mock-token' }
    );

    render(
      <MemoryRouter initialEntries={['/user/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['user']} />}>
            <Route path="/user/dashboard" element={<div>User Dashboard Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('User Dashboard Content')).toBeInTheDocument();
  });

  it('displays Access Restricted banner when user has role mismatch', () => {
    useAuthStore.getState().setAuth(
      {
        id: '123',
        fullName: 'Regular User',
        email: 'user@test.local',
        role: 'user',
      },
      { accessToken: 'mock-token' }
    );

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<div>Admin Dashboard Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.getByText(/does not have authorization/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Return to My Dashboard/i })).toBeInTheDocument();
  });

  it('blocks unapproved pending trainer from trainer operational routes and offers verification link', () => {
    useAuthStore.getState().setAuth(
      {
        id: 't-pending',
        fullName: 'Pending Trainer',
        email: 'pending.trainer@test.local',
        role: 'trainer',
        trainerStatus: 'pending',
      },
      { accessToken: 'mock-token' }
    );

    render(
      <MemoryRouter initialEntries={['/trainer/clients']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['trainer']} />}>
            <Route path="/trainer/clients" element={<div>Trainer Clients</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Trainer Accreditation Pending')).toBeInTheDocument();
    expect(screen.queryByText('Trainer Clients')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View Verification Status/i })).toHaveAttribute(
      'href',
      '/trainer/verification'
    );
  });

  it('allows pending trainer to access /trainer/verification status route', () => {
    useAuthStore.getState().setAuth(
      {
        id: 't-pending',
        fullName: 'Pending Trainer',
        email: 'pending.trainer@test.local',
        role: 'trainer',
        trainerStatus: 'pending',
      },
      { accessToken: 'mock-token' }
    );

    render(
      <MemoryRouter initialEntries={['/trainer/verification']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['trainer']} />}>
            <Route path="/trainer/verification" element={<div>Verification Status Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Verification Status Content')).toBeInTheDocument();
  });
});
