import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MessagesCommunicationPage } from '../pages/MessagesCommunicationPage';
import { trainerService } from '../../../services/trainerService';
import { useAuthStore } from '../../../store/authStore';

vi.mock('../../../services/socketService', () => ({
  socketService: {
    connect: vi.fn(() => null),
    onMessage: vi.fn(),
    offMessage: vi.fn(),
  },
}));

vi.mock('../../../services/trainerService', () => ({
  trainerService: {
    getClients: vi.fn(),
    getMessages: vi.fn(),
    getConversations: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
  },
}));

describe('MessagesCommunicationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
    useAuthStore.setState({
      user: {
        id: 'trainer-1',
        fullName: 'Coach Marcus',
        email: 'trainer@fitnesstracker.local',
        role: 'trainer',
        trainerStatus: 'approved',
      },
      isAuthenticated: true,
      tokens: { accessToken: 'token' },
      isLoading: false,
    });
  });

  it('loads and displays messages from a conversation initiated by a non-assigned user', async () => {
    vi.mocked(trainerService.getClients).mockResolvedValue([]);
    vi.mocked(trainerService.getMessages).mockResolvedValue([]);
    vi.mocked(trainerService.getConversations).mockResolvedValue([
      {
        conversationId: 'trainer-1:user-99',
        participant: { id: 'user-99', name: 'Alex Member', email: 'alex@example.com', role: 'user' },
      },
    ]);
    vi.mocked(trainerService.getConversation).mockResolvedValue({
      conversationId: 'trainer-1:user-99',
      participant: { id: 'user-99', name: 'Alex Member', role: 'user' },
      messages: [
        {
          _id: 'm1',
          senderId: 'user-99',
          recipientId: 'trainer-1',
          body: 'Hello coach, looking to start training!',
          createdAt: '2026-12-14T10:00:00.000Z',
          metadata: { senderRole: 'user' },
        },
      ],
    });
    vi.mocked(trainerService.sendMessage).mockResolvedValue({
      _id: 'm2',
      userId: 'user-99',
      trainerId: 'trainer-1',
      senderId: 'trainer-1',
      conversationId: 'trainer-1:user-99',
      body: 'Welcome aboard, Alex!',
      createdAt: '2026-12-14T10:05:00.000Z',
      metadata: { senderRole: 'trainer', senderName: 'Coach Marcus', text: 'Welcome aboard, Alex!' },
    });

    render(
      <MemoryRouter>
        <MessagesCommunicationPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Hello coach, looking to start training!')).toBeInTheDocument();
    expect(trainerService.getConversation).toHaveBeenCalledWith('trainer-1:user-99');

    fireEvent.change(screen.getByPlaceholderText(/Message Alex Member/i), {
      target: { value: 'Welcome aboard, Alex!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    expect(await screen.findByText('Welcome aboard, Alex!')).toBeInTheDocument();
  });
});
