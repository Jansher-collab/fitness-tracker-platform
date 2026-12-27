import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import ChatbotWidget from '../ChatbotWidget';
import { chatbotService } from '../../../services/chatbotService';
import type { ChatbotReply } from '../../../services/chatbotService';
import { useAuthStore } from '../../../store/authStore';

vi.mock('../../../services/chatbotService', () => ({
  chatbotService: {
    ask: vi.fn(),
  },
}));

describe('ChatbotWidget', () => {
  beforeAll(() => {
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
  });

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it('opens a premium chat window with a welcome message', () => {
    render(<ChatbotWidget />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));

    expect(screen.getByRole('dialog', { name: /Fitness Tracker assistant/i })).toBeInTheDocument();
    expect(screen.getByText(/I can help with platform features/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Message the Fitness Tracker assistant/i)).toBeInTheDocument();
  });

  it('keeps send disabled for empty input', () => {
    render(<ChatbotWidget />);
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));

    const input = screen.getByLabelText(/Message the Fitness Tracker assistant/i);
    const send = screen.getByRole('button', { name: /Send message/i });

    expect(send).toBeDisabled();
    fireEvent.change(input, { target: { value: '   ' } });
    expect(send).toBeDisabled();
  });

  it('shows Thinking... while processing and renders the active-conversation reply', async () => {
    let resolveAsk: (value: ChatbotReply) => void = () => undefined;
    vi.mocked(chatbotService.ask).mockImplementationOnce(
      () => new Promise<ChatbotReply>((resolve) => { resolveAsk = resolve; })
    );

    render(<ChatbotWidget />);
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));
    fireEvent.change(screen.getByLabelText(/Message the Fitness Tracker assistant/i), {
      target: { value: 'How do I track water?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    expect(screen.getByText('Thinking...')).toBeInTheDocument();
    expect(chatbotService.ask).toHaveBeenCalledWith('How do I track water?');

    await act(async () => {
      resolveAsk({
        answer: 'You can log water intake from the water tracker.',
        topic: 'Water and hydration tracking',
        sources: [],
      });
    });

    expect(await screen.findByText(/You can log water intake/i)).toBeInTheDocument();
    expect(screen.queryByText('Thinking...')).not.toBeInTheDocument();
  });

  it('shows a safe message when the API fails', async () => {
    vi.mocked(chatbotService.ask).mockRejectedValueOnce(
      new Error('The assistant is temporarily unavailable. Please try again.')
    );

    render(<ChatbotWidget />);
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));
    fireEvent.change(screen.getByLabelText(/Message the Fitness Tracker assistant/i), {
      target: { value: 'How do I set a goal?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    expect(await screen.findByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText('Thinking...')).not.toBeInTheDocument();
  });

  it('closes the chat window with the close button', () => {
    render(<ChatbotWidget />);
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));
    fireEvent.click(screen.getByRole('button', { name: /Close assistant/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i })).toBeInTheDocument();
  });

  const navigationReply: ChatbotReply = {
    answer: 'Use the links below to open the right tutorial area.',
    topic: 'Fitness video tutorials',
    sources: [],
    links: [
      { label: 'Fitness tutorials', path: '/user/tutorials' },
      { label: 'Review video submissions', path: '/admin/tutorials' },
      { label: 'Public tutorials', path: '/tutorials' },
    ],
  };

  it('shows only guest-safe navigation links to signed-out visitors', async () => {
    vi.mocked(chatbotService.ask).mockResolvedValueOnce(navigationReply);
    render(<MemoryRouter><ChatbotWidget /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));
    fireEvent.change(screen.getByLabelText(/Message the Fitness Tracker assistant/i), {
      target: { value: 'Where are the fitness tutorials?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    expect(await screen.findByRole('link', { name: /Public tutorials/i })).toHaveAttribute('href', '/tutorials');
    expect(screen.queryByRole('link', { name: /Fitness tutorials/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Review video submissions/i })).not.toBeInTheDocument();
  });

  it('shows role-appropriate navigation links to signed-in users', async () => {
    useAuthStore.setState({
      user: { id: 'u1', email: 'member@example.com', role: 'user' },
      isAuthenticated: true,
    });
    vi.mocked(chatbotService.ask).mockResolvedValueOnce(navigationReply);
    render(<MemoryRouter><ChatbotWidget /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));
    fireEvent.change(screen.getByLabelText(/Message the Fitness Tracker assistant/i), {
      target: { value: 'Take me to my tutorials' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    expect(await screen.findByRole('link', { name: /Fitness tutorials/i })).toHaveAttribute('href', '/user/tutorials');
    expect(screen.getByRole('link', { name: /Public tutorials/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Review video submissions/i })).not.toBeInTheDocument();
  });

  it('hides role-specific links in existing history when the user logs out', async () => {
    useAuthStore.setState({
      user: { id: 'u1', email: 'member@example.com', role: 'user' },
      isAuthenticated: true,
    });
    vi.mocked(chatbotService.ask).mockResolvedValueOnce(navigationReply);
    render(<MemoryRouter><ChatbotWidget /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /Open Fitness Tracker assistant/i }));
    fireEvent.change(screen.getByLabelText(/Message the Fitness Tracker assistant/i), {
      target: { value: 'Take me to my tutorials' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    expect(await screen.findByRole('link', { name: /Fitness tutorials/i })).toBeInTheDocument();

    act(() => {
      useAuthStore.setState({ user: null, isAuthenticated: false });
    });

    expect(screen.queryByRole('link', { name: /Fitness tutorials/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Public tutorials/i })).toBeInTheDocument();
  });
});
