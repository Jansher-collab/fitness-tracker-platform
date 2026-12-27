import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { UserLoginPage } from '../pages/UserLoginPage';
import { AdminLoginPage } from '../pages/AdminLoginPage';
import { TrainerLoginPage } from '../pages/TrainerLoginPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { EmailVerificationPage } from '../pages/EmailVerificationPage';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../store/authStore';

vi.mock('../../../services/authService', () => ({
  authService: {
    login: vi.fn(),
    adminLogin: vi.fn(),
    trainerLogin: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    logout: vi.fn(),
    getMe: vi.fn(),
  },
}));

describe('Authentication Pages Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clearAuth();
  });

  describe('UserLoginPage', () => {
    it('renders login form inputs and brand messaging', () => {
      render(
        <MemoryRouter>
          <UserLoginPage />
        </MemoryRouter>
      );

      expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Sign In$/i })).toBeInTheDocument();
      expect(screen.getByText(/Your daily fitness consistency starts here/i)).toBeInTheDocument();
    });

    it('submits login credentials successfully', async () => {
      vi.mocked(authService.login).mockResolvedValueOnce({
        success: true,
        message: 'Success',
        data: {
          user: { id: '1', email: 'test@local.com', role: 'user', fullName: 'Tester' },
          tokens: { accessToken: 'token123' },
        },
      });

      render(
        <MemoryRouter>
          <UserLoginPage />
        </MemoryRouter>
      );

      fireEvent.change(screen.getByLabelText(/Email Address/i), {
        target: { value: 'test@local.com' },
      });
      fireEvent.change(screen.getByLabelText(/^Password$/i), {
        target: { value: 'Password123!' },
      });
      fireEvent.click(screen.getByRole('button', { name: /^Sign In$/i }));

      await waitFor(() => {
        expect(authService.login).toHaveBeenCalledWith({
          email: 'test@local.com',
          password: 'Password123!',
          rememberMe: false,
        });
      });
    });
  });

  describe('AdminLoginPage', () => {
    it('renders admin console badge and single admin policy note', () => {
      render(
        <MemoryRouter>
          <AdminLoginPage />
        </MemoryRouter>
      );

      expect(screen.getByText(/Administrative Management Console/i)).toBeInTheDocument();
      expect(screen.getByText(/Single Administrator Policy/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Authenticate Admin/i })).toBeInTheDocument();
    });
  });

  describe('TrainerLoginPage', () => {
    it('renders trainer portal sign in', () => {
      render(
        <MemoryRouter>
          <TrainerLoginPage />
        </MemoryRouter>
      );

      expect(screen.getByText(/Trainer Coaching & Consultation Station/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sign In as Trainer/i })).toBeInTheDocument();
    });

    it('displays pending notice when trainer status is pending (403)', async () => {
      vi.mocked(authService.trainerLogin).mockRejectedValueOnce({
        response: {
          status: 403,
          data: {
            message: 'Your trainer application is currently pending administrator verification.',
          },
        },
      });

      render(
        <MemoryRouter>
          <TrainerLoginPage />
        </MemoryRouter>
      );

      fireEvent.change(screen.getByLabelText(/Trainer Email Address/i), {
        target: { value: 'trainer@test.local' },
      });
      fireEvent.change(screen.getByLabelText(/^Trainer Password$/i), {
        target: { value: 'TrainerPass123!' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Sign In as Trainer/i }));

      await waitFor(() => {
        expect(screen.getByText(/Trainer Verification Pending/i)).toBeInTheDocument();
      });
    });
  });

  describe('ForgotPasswordPage', () => {
    it('renders forgot password interface and submits email', async () => {
      vi.mocked(authService.forgotPassword).mockResolvedValueOnce({
        success: true,
        message: 'Password reset link dispatched.',
      });

      render(
        <MemoryRouter>
          <ForgotPasswordPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { name: /Forgot Password/i })).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText(/Account Email Address/i), {
        target: { value: 'user@test.local' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));

      await waitFor(() => {
        expect(authService.forgotPassword).toHaveBeenCalledWith({ email: 'user@test.local' });
      });
    });
  });

  describe('ResetPasswordPage', () => {
    it('renders password reset form and validation rules', () => {
      render(
        <MemoryRouter initialEntries={['/reset-password?token=sample-token']}>
          <ResetPasswordPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { name: /Create New Password/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/^New Password$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Confirm New Password/i)).toBeInTheDocument();
    });
  });

  describe('EmailVerificationPage', () => {
    it('verifies token and displays confirmation', async () => {
      vi.mocked(authService.verifyEmail).mockResolvedValueOnce({
        success: true,
        message: 'Email verified successfully',
      });

      render(
        <MemoryRouter initialEntries={['/verify-email?token=valid-token-123']}>
          <EmailVerificationPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Account Successfully Verified!/i)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Proceed to Sign In/i })).toBeInTheDocument();
      });
    });
  });
});
