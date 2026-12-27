import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { TrainerLayout } from '../../../app/layouts/TrainerLayout';
import { EarningsPaymentsPage } from '../pages/EarningsPaymentsPage';
import { TrainerProfilePage } from '../pages/TrainerProfilePage';
import { TrainerSettingsPage } from '../pages/TrainerSettingsPage';
import { TrainerVerificationPage } from '../pages/TrainerVerificationPage';
import { ReviewsRatingsPage } from '../pages/ReviewsRatingsPage';
import { useAuthStore } from '../../../store/authStore';

// Mock Recharts to avoid jsdom SVG rendering errors
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  BarChart: ({ children }: { children: ReactNode }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  CartesianGrid: () => null,
}));

vi.mock('../../../services/trainerService', () => ({
  trainerService: {
    getProfile: vi.fn().mockResolvedValue({
      id: 'trainer-123',
      fullName: 'Coach Marcus Vance',
      email: 'trainer.marcus@fitnesstracker.local',
      role: 'trainer',
      title: 'CSCS - Strength & Hypertrophy Specialist',
      description: 'Elite Strength & Conditioning coach with collegiate athletes experience.',
      avatar: 'https://example.com/avatar.jpg',
      trainerStatus: 'approved',
    }),
    getTrainerRecord: vi.fn().mockResolvedValue({
      _id: 'record-123',
      name: 'Coach Marcus Vance',
      title: 'CSCS - Strength & Hypertrophy Specialist',
      metadata: {
        specialties: ['Hypertrophy', 'Biomechanics', 'Strength Optimization'],
        certifications: ['CSCS (NSCA)', 'USAW Level 2'],
        experienceYears: 9,
        hourlyRate: 65,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          startTime: '08:00 AM',
          endTime: '06:00 PM',
          sessionDurationMin: 60,
          bufferTimeMin: 15,
          autoConfirm: true,
          maxClients: 15,
          cancellationHours: 24,
        },
        notifications: {
          newBooking: true,
          clientMessage: true,
          dailyDigest: true,
          marketing: false,
        },
        verificationDocuments: [
          {
            id: 'doc-1',
            title: 'NSCA Certified Strength and Conditioning Specialist',
            category: 'Personal Training Certification',
            issuer: 'NSCA',
            credentialId: 'CSCS-72419401',
            issueDate: '2023-04-10',
            expiryDate: '2027-04-10',
            status: 'approved',
          },
        ],
      },
    }),
    getEarnings: vi.fn().mockResolvedValue([
      {
        _id: 'pay-1',
        name: '1-on-1 Consultation Payout - Test Client',
        title: 'Consultation Fee',
        amount: 65,
        status: 'paid',
        metadata: {
          clientName: 'Test Client',
          sessionType: '1-on-1 Consultation',
          grossAmount: 65,
          platformFee: 9.75,
          netAmount: 55.25,
          date: '2026-11-20T10:00:00Z',
          invoiceId: 'INV-1001',
        },
      },
    ]),
    getReviews: vi.fn().mockResolvedValue([
      {
        _id: 'rev-1',
        name: 'Great Coaching Session',
        title: '5 Star Review',
        description: 'Marcus helped fix my deadlift form.',
        metadata: {
          clientName: 'Test Client',
          rating: 5,
          comment: 'Marcus helped fix my deadlift form in one single session.',
          date: '2026-11-18T10:00:00Z',
          sessionVerified: true,
          trainerReply: 'Glad to help, Alex!',
          repliedAt: '2026-11-18T12:00:00Z',
        },
      },
    ]),
    saveTrainerRecord: vi.fn().mockResolvedValue({ _id: 'record-123' }),
    updateProfile: vi.fn().mockResolvedValue({ id: 'trainer-123', fullName: 'Coach Marcus' }),
    recordPayout: vi.fn().mockResolvedValue({ _id: 'payout-new', status: 'pending' }),
    changePassword: vi.fn().mockResolvedValue({ success: true }),
    exportToCSV: vi.fn(),
    exportToPDF: vi.fn(),
  },
}));

describe('Phase 3: Trainer Panel Frontend Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: {
        id: 'trainer-123',
        fullName: 'Coach Marcus Vance',
        email: 'trainer.marcus@fitnesstracker.local',
        role: 'trainer',
        trainerStatus: 'approved',
      },
      isAuthenticated: true,
      tokens: { accessToken: 'token-abc' },
      isLoading: false,
    });
  });

  describe('TrainerLayout', () => {
    it('renders all dedicated navigation sections and trainer branding', () => {
      render(
        <MemoryRouter>
          <TrainerLayout />
        </MemoryRouter>
      );

      // Portal branding
      expect(screen.getAllByText(/FitnessTracker/i)[0]).toBeInTheDocument();
      expect(screen.getByText(/Trainer Portal/i)).toBeInTheDocument();

      // Navigation groups
      expect(screen.getByText(/Main Station/i)).toBeInTheDocument();
      expect(screen.getByText(/Coaching & Programs/i)).toBeInTheDocument();
      expect(screen.getByText(/Client Engagement/i)).toBeInTheDocument();
      expect(screen.getByText(/Business & Account/i)).toBeInTheDocument();

      // Specific core links
      expect(screen.getByText(/Trainer Dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/Assigned Clients/i)).toBeInTheDocument();
      expect(screen.getByText(/Workout Plans/i)).toBeInTheDocument();
      expect(screen.getByText(/Diet Plans/i)).toBeInTheDocument();
      expect(screen.getByText(/Earnings & Payouts/i)).toBeInTheDocument();
    });
  });

  describe('EarningsPaymentsPage', () => {
    it('renders financial KPI cards and payout history', async () => {
      render(
        <MemoryRouter>
          <EarningsPaymentsPage />
        </MemoryRouter>
      );

      expect(screen.getByText(/Earnings & Payments/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Gross Revenue/i)).toBeInTheDocument();
      expect(screen.getByText(/Net Cleared Payout/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Request Payout/i })).toBeInTheDocument();
    });
  });

  describe('TrainerProfilePage', () => {
    it('renders profile configuration and professional headline', async () => {
      render(
        <MemoryRouter>
          <TrainerProfilePage />
        </MemoryRouter>
      );

      expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.getByText(/Professional Bio & Headline/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Save Profile Changes/i })).toBeInTheDocument();
    });
  });

  describe('TrainerSettingsPage', () => {
    it('renders weekly consultation availability and working hours', async () => {
      render(
        <MemoryRouter>
          <TrainerSettingsPage />
        </MemoryRouter>
      );

      expect(await screen.findByText(/Trainer Settings/i)).toBeInTheDocument();
      expect(screen.getByText(/Weekly Consultation Days/i)).toBeInTheDocument();
      expect(screen.getByText(/Working Hours & Session Rules/i)).toBeInTheDocument();
    });
  });

  describe('TrainerVerificationPage', () => {
    it('renders compliance overview checklist and accreditation records', async () => {
      render(
        <MemoryRouter>
          <TrainerVerificationPage />
        </MemoryRouter>
      );

      expect(await screen.findByText(/Trainer Verification & Credentials/i)).toBeInTheDocument();
      expect(screen.getByText(/Account Accredited/i)).toBeInTheDocument();
      expect(screen.getByText(/Primary Certification/i)).toBeInTheDocument();
      expect(screen.getByText(/NSCA Certified Strength and Conditioning Specialist/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Submit Credential/i })).toBeInTheDocument();
    });
  });

  describe('ReviewsRatingsPage', () => {
    it('renders rating metrics and feedback cards', async () => {
      render(
        <MemoryRouter>
          <ReviewsRatingsPage />
        </MemoryRouter>
      );

      expect(await screen.findByRole('heading', { name: /Reviews & Ratings/i })).toBeInTheDocument();
      expect(screen.getByText(/Overall Score/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Testimonials/i)).toBeInTheDocument();
    });
  });
});
