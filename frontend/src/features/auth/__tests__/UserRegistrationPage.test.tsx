import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { UserRegistrationPage } from '../pages/UserRegistrationPage';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../store/authStore';

vi.mock('../../../services/authService', () => ({
  authService: {
    register: vi.fn(),
  },
}));

describe('UserRegistrationPage Multi-Step Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clearAuth();
  });

  it('renders Step 1 account essentials', () => {
    render(
      <MemoryRouter>
        <UserRegistrationPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Step 1 of 3/i)).toBeInTheDocument();
    expect(screen.getByText(/Account Credentials/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. Sarah Jenkins/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/sarah@example\.com/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue/i })).toBeInTheDocument();
  });

  it('validates Step 1 required fields when Continue is clicked without input', () => {
    render(
      <MemoryRouter>
        <UserRegistrationPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    expect(screen.getByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Please provide a valid email address/i)).toBeInTheDocument();
  });

  it('advances from Step 1 to Step 2 when valid data is entered', () => {
    render(
      <MemoryRouter>
        <UserRegistrationPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Sarah Jenkins/i), {
      target: { value: 'Sarah Jenkins' },
    });
    fireEvent.change(screen.getByPlaceholderText(/sarah@example\.com/i), {
      target: { value: 'sarah@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Minimum 8 characters/i), {
      target: { value: 'SecurePass123!' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Re-enter your chosen password/i), {
      target: { value: 'SecurePass123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();
    expect(screen.getByText(/Biometrics & Body Metrics/i)).toBeInTheDocument();
  });

  it('completes multi-step registration successfully', async () => {
    vi.mocked(authService.register).mockResolvedValueOnce({
      success: true,
      message: 'Account created successfully',
      data: {
        user: { id: 'user-1', email: 'sarah@example.com', role: 'user', fullName: 'Sarah Jenkins' },
        requiresEmailVerification: true,
        emailNotifications: [],
      },
    });

    render(
      <MemoryRouter>
        <UserRegistrationPage />
      </MemoryRouter>
    );

    // Step 1
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Sarah Jenkins/i), {
      target: { value: 'Sarah Jenkins' },
    });
    fireEvent.change(screen.getByPlaceholderText(/sarah@example\.com/i), {
      target: { value: 'sarah@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Minimum 8 characters/i), {
      target: { value: 'SecurePass123!' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Re-enter your chosen password/i), {
      target: { value: 'SecurePass123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2
    expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 3
    expect(screen.getByText(/Step 3 of 3/i)).toBeInTheDocument();

    // Check consents
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);

    fireEvent.click(screen.getByRole('button', { name: /Complete Registration/i }));

    await waitFor(() => {
      expect(authService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Sarah Jenkins',
          email: 'sarah@example.com',
          termsConsent: true,
          privacyConsent: true,
        })
      );
    });

    const confirmationHeadings = await screen.findAllByText(
      /Check Your Email to Verify Your Account/i
    );
    expect(confirmationHeadings.length).toBeGreaterThan(0);
  });
});
