import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, MessageCircle, Send, ShieldCheck, Sparkles, User, X } from 'lucide-react';
import { chatbotService, type ChatbotLink } from '../../services/chatbotService';
import { useAuthStore } from '../../store/authStore';
import type { UserRole } from '../../types/auth.types';
import { getErrorMessage } from '../../utils/errorMessage';

interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  text: string;
  links?: ChatbotLink[];
}

const GUEST_AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/admin/login',
  '/trainer/login',
  '/trainer/register',
]);

/** Second-line role check: never render a route the active role cannot open. */
function allowedLinks(links: ChatbotLink[] | undefined, role?: UserRole): ChatbotLink[] {
  return (links || []).filter((link) => {
    const path = link.path;
    if (path.startsWith('/user/')) return role === 'user';
    if (path.startsWith('/trainer/')) return role === 'trainer';
    if (path.startsWith('/admin/')) return role === 'admin';
    if (GUEST_AUTH_PATHS.has(path)) return !role;
    return true;
  });
}

const WELCOME_MESSAGE =
  "Hi! I'm the Fitness Tracker assistant. I can help with platform features, workouts, nutrition, tracking, bookings, and your user, trainer or admin panels. What would you like to know?";

export const ChatbotWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, role: 'assistant', text: WELCOME_MESSAGE },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const role = useAuthStore((state) => state.user?.role);

  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else if (wasOpenRef.current) {
      launcherRef.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const handleSend = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { id: nextId.current++, role: 'user', text }]);
    setInput('');
    setLoading(true);

    try {
      const reply = await chatbotService.ask(text);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: 'assistant',
          text: reply.answer,
          links: allowedLinks(reply.links, role),
        },
      ]);
    } catch (err) {
      const safeMessage =
        err instanceof Error && err.message
          ? err.message
          : getErrorMessage(err, 'I could not answer that right now. Please try again.');
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: 'assistant',
          text: safeMessage,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Fitness Tracker assistant"
          aria-expanded={false}
          className="fixed bottom-5 right-5 z-[100] group flex items-center gap-2.5 rounded-full bg-[#159B65] px-4 py-3.5 text-white shadow-lg shadow-[#159B65]/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#118052] focus:outline-none focus:ring-4 focus:ring-[#159B65]/20 sm:px-5"
        >
          <span className="relative flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
            <span className="absolute -right-0.5 -top-0.5 w-2 h-2 rounded-full bg-white ring-2 ring-[#159B65]" />
          </span>
          <span className="hidden text-xs font-bold tracking-wide sm:inline">Ask Assistant</span>
          <Sparkles className="hidden w-3.5 h-3.5 text-white/80 sm:inline" />
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Fitness Tracker assistant"
          className="chatbot-enter fixed inset-x-4 bottom-4 z-[100] flex h-[min(560px,calc(100vh-2rem))] w-auto flex-col overflow-hidden rounded-2xl border border-[#DDE7E2] bg-white shadow-2xl shadow-[#26332D]/15 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[min(560px,calc(100vh-7rem))] sm:w-[380px]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[#DDE7E2] bg-[#F4F8F6] px-4 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 shrink-0 rounded-xl bg-[#159B65] text-white flex items-center justify-center shadow-sm">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-extrabold text-[#26332D]">
                  Fitness Tracker Assistant
                </h2>
                <p className="truncate text-[11px] font-medium text-[#4A5B53]">
                  Platform guidance · Active conversation
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="w-8 h-8 shrink-0 rounded-lg text-[#4A5B53] hover:bg-white hover:text-[#26332D] transition-colors flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#159B65]/30"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start gap-2.5 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.role === 'assistant' && (
                  <div className="w-7 h-7 shrink-0 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    message.role === 'user'
                      ? 'bg-[#159B65] text-white rounded-br-md'
                      : 'bg-[#F4F8F6] border border-[#DDE7E2] text-[#26332D] rounded-bl-md'
                  }`}
                >
                  <p>{message.text}</p>
                  {(() => {
                    const visibleLinks =
                      message.role === 'assistant' ? allowedLinks(message.links, role) : [];
                    if (visibleLinks.length === 0) return null;
                    return (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#DDE7E2]/70 pt-2">
                        {visibleLinks.map((link) => (
                          <Link
                            key={`${link.path}-${link.label}`}
                            to={link.path}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-[#159B65] shadow-sm ring-1 ring-[#159B65]/20 transition-colors hover:bg-[#159B65] hover:text-white"
                          >
                            {link.label}
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                {message.role === 'user' && (
                  <div className="w-7 h-7 shrink-0 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-2.5" aria-live="polite">
                <div className="w-7 h-7 shrink-0 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="max-w-[82%] rounded-2xl rounded-bl-md border border-[#DDE7E2] bg-[#F4F8F6] px-3.5 py-2.5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <span className="chatbot-dot w-1.5 h-1.5 rounded-full bg-[#159B65]" />
                      <span className="chatbot-dot w-1.5 h-1.5 rounded-full bg-[#159B65]" />
                      <span className="chatbot-dot w-1.5 h-1.5 rounded-full bg-[#159B65]" />
                    </span>
                    <span className="text-[11px] font-semibold text-[#4A5B53]">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="border-t border-[#DDE7E2] bg-white p-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] p-1.5 focus-within:border-[#159B65] focus-within:ring-2 focus-within:ring-[#159B65]/10 transition-all">
              <label htmlFor="chatbot-input" className="sr-only">
                Message the Fitness Tracker assistant
              </label>
              <input
                id="chatbot-input"
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about the platform..."
                maxLength={1000}
                disabled={loading}
                className="min-w-0 flex-1 bg-transparent px-2 text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="w-9 h-9 shrink-0 rounded-lg bg-[#159B65] text-white flex items-center justify-center shadow-sm transition-all hover:bg-[#118052] disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[#159B65]/30"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-center gap-1.5 text-[10px] font-medium text-[#4A5B53]">
              <ShieldCheck className="w-3 h-3 text-[#159B65]" />
              <span>Fitness Tracker topics only · No personal data shared</span>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatbotWidget;
