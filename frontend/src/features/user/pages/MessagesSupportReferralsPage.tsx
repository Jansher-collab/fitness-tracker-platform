import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Copy,
  Gift,
  HelpCircle,
  LifeBuoy,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Send,
} from 'lucide-react';
import { userService } from '../../../services/userService';
import { socketService } from '../../../services/socketService';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';

interface ConversationParticipant {
  id: string;
  name: string;
  role: string;
}

interface ConversationSummary {
  conversationId: string;
  participant: ConversationParticipant;
  lastMessage?: { body?: string; createdAt?: string };
  messageCount: number;
  unreadCount: number;
}

interface ChatMessage {
  _id: string;
  conversationId: string;
  senderId?: string;
  recipientId?: string;
  body?: string;
  description?: string;
  createdAt?: string;
  readAt?: string;
}

interface TrainerOption {
  _id: string;
  name?: string;
  fullName?: string;
  title?: string;
  email?: string;
}

interface SupportReply {
  authorName?: string;
  role?: string;
  message?: string;
  text?: string;
  timestamp?: string;
  readByRequester?: boolean;
}

interface SupportTicketRecord {
  _id: string;
  ticketNumber?: string;
  title?: string;
  name?: string;
  description?: string;
  status?: string;
  category?: string;
  priority?: string;
  createdAt?: string;
  unreadReplies?: number;
  metadata?: {
    requesterName?: string;
    requesterEmail?: string;
    priority?: string;
    category?: string;
    conversation?: SupportReply[];
  };
}

interface SupportCounters {
  total?: number;
  open?: number;
  closed?: number;
  unreadReplies?: number;
}

interface ReferralInvitation {
  id?: string;
  email?: string;
  createdAt?: string;
  error?: string;
  status?: string;
  [key: string]: unknown;
}

interface ReferralSummary {
  referralCode?: string;
  referralLink?: string;
  invitations?: ReferralInvitation[];
  stats?: { invitationsSent?: number; joinedMembers?: number; eligibleRewards?: number };
}

interface ReferralRecord {
  _id: string;
  referralCode?: string;
  rewardStatus?: string;
  invitationStatus?: string;
  createdAt?: string;
  metadata?: { referralCode?: string; [key: string]: unknown };
}

type Tab = 'chat' | 'support' | 'referrals';

const errorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as { response?: { data?: { message?: string } }; message?: string };
    return candidate.response?.data?.message || candidate.message || fallback;
  }
  return fallback;
};

const formatDate = (value?: string): string => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
};

const statusClass = (status?: string): string => {
  if (['open', 'active', 'pending'].includes(String(status || '').toLowerCase())) {
    return 'bg-[#EBF7F1] text-[#159B65]';
  }
  if (['closed', 'rejected', 'blocked'].includes(String(status || '').toLowerCase())) {
    return 'bg-[#F4F8F6] text-[#26332D]';
  }
  return 'bg-[#F4F8F6] text-[#26332D]';
};

export const MessagesSupportReferralsPage: React.FC = () => {
  const { user } = useAuthStore();
  const notify = useNotificationStore((state) => state.addNotification);
  const [activeTab, setActiveTab] = useState<Tab>('chat');

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [approvedTrainers, setApprovedTrainers] = useState<TrainerOption[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(true);
  const [chatSending, setChatSending] = useState(false);
  const activeConversationRef = useRef<string | null>(null);

  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [counters, setCounters] = useState<SupportCounters>({});
  const [ticketLoading, setTicketLoading] = useState(true);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Technical');
  const [ticketPriority, setTicketPriority] = useState('medium');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [ticketReplies, setTicketReplies] = useState<Record<string, SupportReply[]>>({});
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [replyLoading, setReplyLoading] = useState(false);

  const [referralSummary, setReferralSummary] = useState<ReferralSummary>({});
  const [referralInvitations, setReferralInvitations] = useState<ReferralInvitation[]>([]);
  const [referralHistory, setReferralHistory] = useState<ReferralRecord[]>([]);
  const [referralLoading, setReferralLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [redeemCode, setRedeemCode] = useState('');
  const [referralSubmitting, setReferralSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    activeConversationRef.current = activeConversationId;
  }, [activeConversationId]);

  const fetchConversationData = useCallback(
    () =>
      Promise.all([
        userService.getConversations(),
        userService.getTrainers({ limit: 100 }).catch(() => [] as TrainerOption[]),
      ]),
    []
  );

  const loadConversations = useCallback(async () => {
    setChatLoading(true);
    try {
      const [conversationData, trainerData] = await fetchConversationData();
      setConversations(Array.isArray(conversationData) ? conversationData : []);
      setApprovedTrainers(Array.isArray(trainerData) ? trainerData : []);
    } catch (error) {
      setConversations([]);
      notify({ type: 'error', message: errorMessage(error, 'Your conversations could not be loaded.') });
    } finally {
      setChatLoading(false);
    }
  }, [fetchConversationData, notify]);

  const openConversation = useCallback(async (conversationId: string) => {
    setActiveConversationId(conversationId);
    activeConversationRef.current = conversationId;
    setChatLoading(true);
    try {
      const data = await userService.getConversation(conversationId);
      setMessages(Array.isArray(data?.messages) ? data.messages : []);
      setSelectedTrainerId(String(data?.participant?.id || ''));
    } catch (error) {
      setMessages([]);
      notify({ type: 'error', message: errorMessage(error, 'That conversation could not be opened.') });
    } finally {
      setChatLoading(false);
    }
  }, [notify]);

  const fetchTicketData = useCallback(
    () =>
      Promise.all([
        userService.getSupportTickets({ limit: 100 }),
        userService.getSupportCounters().catch(() => ({})),
      ]),
    []
  );

  const loadTickets = useCallback(async () => {
    setTicketLoading(true);
    try {
      const [ticketData, counterData] = await fetchTicketData();
      setTickets(Array.isArray(ticketData) ? ticketData : []);
      setCounters(counterData || {});
    } catch (error) {
      setTickets([]);
      notify({ type: 'error', message: errorMessage(error, 'Support tickets could not be loaded.') });
    } finally {
      setTicketLoading(false);
    }
  }, [fetchTicketData, notify]);

  const fetchReferralData = useCallback(
    () =>
      Promise.all([
        userService.getReferralSummary().catch(() => ({})),
        userService.getReferralInvitations().catch(() => [] as ReferralInvitation[]),
        userService.getReferralHistory().catch(() => [] as ReferralRecord[]),
      ]),
    []
  );

  const loadReferrals = useCallback(async () => {
    setReferralLoading(true);
    try {
      const [summary, invitations, history] = await fetchReferralData();
      setReferralSummary(summary || {});
      setReferralInvitations(Array.isArray(invitations) ? invitations : []);
      setReferralHistory(Array.isArray(history) ? history : []);
    } finally {
      setReferralLoading(false);
    }
  }, [fetchReferralData]);

  useEffect(() => {
    let active = true;
    fetchConversationData()
      .then(([conversationData, trainerData]) => {
        if (!active) return;
        setConversations(Array.isArray(conversationData) ? conversationData : []);
        setApprovedTrainers(Array.isArray(trainerData) ? trainerData : []);
      })
      .catch((error: unknown) => {
        if (active) {
          setConversations([]);
          notify({ type: 'error', message: errorMessage(error, 'Your conversations could not be loaded.') });
        }
      })
      .finally(() => {
        if (active) setChatLoading(false);
      });
    fetchTicketData()
      .then(([ticketData, counterData]) => {
        if (!active) return;
        setTickets(Array.isArray(ticketData) ? ticketData : []);
        setCounters(counterData || {});
      })
      .catch((error: unknown) => {
        if (active) {
          setTickets([]);
          notify({ type: 'error', message: errorMessage(error, 'Support tickets could not be loaded.') });
        }
      })
      .finally(() => {
        if (active) setTicketLoading(false);
      });
    fetchReferralData()
      .then(([summary, invitations, history]) => {
        if (!active) return;
        setReferralSummary(summary || {});
        setReferralInvitations(Array.isArray(invitations) ? invitations : []);
        setReferralHistory(Array.isArray(history) ? history : []);
      })
      .finally(() => {
        if (active) setReferralLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchConversationData, fetchTicketData, fetchReferralData, notify]);

  useEffect(() => {
    const socket = socketService.connect(user?.id);
    if (!socket) return;
    const handleMessage = (payload: Record<string, unknown>) => {
      const conversationId = String(payload?.conversationId || '');
      if (conversationId && conversationId === activeConversationRef.current) {
        void openConversation(conversationId);
      } else {
        void loadConversations();
      }
    };
    socketService.onMessage(handleMessage);
    return () => socketService.offMessage(handleMessage);
  }, [user?.id, loadConversations, openConversation]);

  const startNewChat = (trainerId: string) => {
    setSelectedTrainerId(trainerId);
    setActiveConversationId(null);
    activeConversationRef.current = null;
    setMessages([]);
  };

  const handleSendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = chatInput.trim();
    const recipientId = selectedTrainerId;
    if (!body || !recipientId) return;

    setChatSending(true);
    try {
      const sent = await userService.sendMessage({ recipientId, body });
      setChatInput('');
      const conversationId = String(sent?.conversationId || activeConversationId || '');
      await loadConversations();
      if (conversationId) await openConversation(conversationId);
      notify({ type: 'success', message: 'Message delivered to the conversation.' });
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Your message could not be sent.') });
    } finally {
      setChatSending(false);
    }
  };

  const toggleTicket = async (ticketId: string) => {
    if (expandedTicketId === ticketId) {
      setExpandedTicketId(null);
      return;
    }
    setExpandedTicketId(ticketId);
    setReplyLoading(true);
    try {
      const replies = await userService.getSupportReplies(ticketId);
      setTicketReplies((previous) => ({ ...previous, [ticketId]: Array.isArray(replies) ? replies : [] }));
      await loadTickets();
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Ticket conversation could not be loaded.') });
    } finally {
      setReplyLoading(false);
    }
  };

  const handleTicketReply = async (ticketId: string) => {
    const message = (replyInputs[ticketId] || '').trim();
    if (!message) return;
    setReplyLoading(true);
    try {
      await userService.replyToSupportTicket(ticketId, message);
      setReplyInputs((previous) => ({ ...previous, [ticketId]: '' }));
      const replies = await userService.getSupportReplies(ticketId);
      setTicketReplies((previous) => ({ ...previous, [ticketId]: Array.isArray(replies) ? replies : [] }));
      await loadTickets();
      notify({ type: 'success', message: 'Reply added. The helpdesk can now respond.' });
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Your reply could not be saved.') });
    } finally {
      setReplyLoading(false);
    }
  };

  const handleTicketStatus = async (ticketId: string, status: string) => {
    try {
      await userService.updateSupportTicketStatus(ticketId, status);
      await loadTickets();
      notify({ type: 'success', message: `Ticket marked as ${status}.` });
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Ticket status could not be updated.') });
    }
  };

  const handleCreateTicket = async () => {
    if (ticketSubject.trim().length < 3 || ticketDescription.trim().length < 10) return;
    setTicketSubmitting(true);
    try {
      await userService.createSupportTicket({
        title: ticketSubject.trim(),
        description: ticketDescription.trim(),
        category: ticketCategory,
        priority: ticketPriority,
      });
      setTicketSubject('');
      setTicketDescription('');
      setShowTicketModal(false);
      await loadTickets();
      notify({ type: 'success', message: 'Support ticket created and synchronized with the Helpdesk.' });
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Your ticket could not be created.') });
    } finally {
      setTicketSubmitting(false);
    }
  };

  const handleCreateReferral = async (event: React.FormEvent) => {
    event.preventDefault();
    const email = inviteEmail.trim();
    if (!email) return;
    setReferralSubmitting(true);
    try {
      const result = await userService.createReferral({ email });
      setInviteEmail('');
      if (result?.classification === 'BLOCKED' || result?.status === 'CONFIGURATION REQUIRED') {
        notify({
          type: 'warning',
          message: 'Invitation recorded, but email delivery is BLOCKED: SMTP configuration required.',
        });
      } else {
        notify({ type: 'success', message: 'Referral invitation sent.' });
      }
      await loadReferrals();
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'The referral could not be recorded.') });
    } finally {
      setReferralSubmitting(false);
    }
  };

  const handleRedeemReferral = async (event: React.FormEvent) => {
    event.preventDefault();
    const code = redeemCode.trim();
    if (code.length < 4) return;
    setReferralSubmitting(true);
    try {
      const result = await userService.redeemReferral(code);
      setRedeemCode('');
      notify({
        type: 'success',
        message: result?.rewardStatus === 'eligible'
          ? 'Referral code redeemed; your reward is marked eligible.'
          : 'Referral code applied.',
      });
      await loadReferrals();
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'That referral code could not be redeemed.') });
    } finally {
      setReferralSubmitting(false);
    }
  };

  const copyReferral = async (value: string | undefined, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
      notify({ type: 'success', message: `${label} copied.` });
    } catch {
      notify({ type: 'error', message: `${label} could not be copied.` });
    }
  };

  const trainerOptions = useMemo(() => {
    const ids = new Set(conversations.map((item) => item.participant.id).filter(Boolean));
    return approvedTrainers.filter((trainer) => !ids.has(trainer._id));
  }, [approvedTrainers, conversations]);

  const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: 'chat', label: `Coach Messages (${conversations.length})`, icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'support', label: `Support (${counters.open ?? tickets.length})`, icon: <HelpCircle className="h-4 w-4" /> },
    {
      id: 'referrals',
      label: `Referrals (${referralSummary.stats?.invitationsSent ?? referralInvitations.length})`,
      icon: <Gift className="h-4 w-4" />,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12">
      <div className="rounded-3xl bg-[#26332D] p-8 text-white">
        <h1 className="text-3xl font-extrabold tracking-tight">Messages, Support &amp; Referrals</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#DDE7E2]">
          Two-way coaching conversations, live helpdesk tickets, and server-managed referral rewards.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-[#DDE7E2] pb-3" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
              activeTab === tab.id
                ? 'bg-[#159B65] text-white'
                : 'border border-[#DDE7E2] bg-white text-[#4A5B53] hover:bg-[#F4F8F6]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="space-y-4 rounded-2xl border border-[#DDE7E2] bg-white p-4">
            <div>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#4A5B53]">Your Conversations</h2>
              {chatLoading && conversations.length === 0 ? (
                <p className="text-xs text-[#4A5B53]">Loading conversations…</p>
              ) : conversations.length === 0 ? (
                <p className="text-xs text-[#4A5B53]">No conversations yet. Start one below.</p>
              ) : (
                <div className="space-y-2">
                  {conversations.map((conversation) => (
                    <button
                      key={conversation.conversationId}
                      type="button"
                      onClick={() => void openConversation(conversation.conversationId)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        activeConversationId === conversation.conversationId
                          ? 'border-[#159B65] bg-[#EBF7F1]'
                          : 'border-[#DDE7E2] hover:bg-[#F4F8F6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#26332D]">
                          {conversation.participant?.name || 'Coach'}
                        </p>
                        {conversation.unreadCount > 0 && (
                          <span className="rounded-full bg-[#159B65] px-2 py-0.5 text-[10px] font-bold text-white">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-1 text-[11px] text-[#4A5B53]">
                        {conversation.lastMessage?.body || 'Open conversation'}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#DDE7E2] pt-4">
              <label htmlFor="new-chat-trainer" className="mb-2 block text-xs font-bold text-[#4A5B53]">
                Start a conversation
              </label>
              <select
                id="new-chat-trainer"
                value={selectedTrainerId}
                onChange={(event) => startNewChat(event.target.value)}
                className="w-full rounded-xl border border-[#DDE7E2] bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#159B65]"
              >
                <option value="">Choose an approved trainer</option>
                {[...approvedTrainers].map((trainer) => (
                  <option key={trainer._id} value={trainer._id}>
                    {trainer.fullName || trainer.name || trainer.title || 'Trainer'}
                  </option>
                ))}
              </select>
              {trainerOptions.length === 0 && approvedTrainers.length > 0 && (
                <p className="mt-2 text-[11px] text-[#4A5B53]">You have a conversation with every approved trainer.</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => void loadConversations()}
              className="inline-flex items-center gap-2 text-xs font-bold text-[#159B65] hover:underline"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh conversations
            </button>
          </div>

          <div className="flex min-h-[420px] flex-col rounded-2xl border border-[#DDE7E2] bg-white p-5 md:col-span-2">
            <div className="mb-4 flex items-center justify-between border-b border-[#DDE7E2] pb-3">
              <h2 className="text-sm font-bold text-[#26332D]">
                {activeConversationId ? 'Conversation' : 'New Message'}
              </h2>
              {selectedTrainerId && (
                <span className="text-[11px] font-semibold text-[#159B65]">
                  To: {approvedTrainers.find((trainer) => trainer._id === selectedTrainerId)?.fullName
                    || approvedTrainers.find((trainer) => trainer._id === selectedTrainerId)?.name
                    || conversations.find((item) => item.participant.id === selectedTrainerId)?.participant.name
                    || 'Coach'}
                </span>
              )}
            </div>
            <div className="max-h-80 flex-1 space-y-3 overflow-y-auto pr-1">
              {chatLoading ? (
                <p className="text-xs text-[#4A5B53]">Loading messages…</p>
              ) : messages.length === 0 ? (
                <p className="text-xs text-[#4A5B53]">
                  {selectedTrainerId
                    ? 'No messages yet. Send the first message to your coach.'
                    : 'Select a conversation or an approved trainer to begin.'}
                </p>
              ) : (
                messages.map((message) => {
                  const isMine = String(message.senderId || '') === String(user?.id || '');
                  return (
                    <div
                      key={message._id}
                      className={`max-w-[85%] rounded-xl border p-3 text-xs ${
                        isMine
                          ? 'ml-auto border-[#159B65]/30 bg-[#EBF7F1]'
                          : 'mr-auto border-[#DDE7E2] bg-[#F4F8F6]'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-3 text-[10px] text-[#4A5B53]">
                        <span className="font-bold text-[#26332D]">{isMine ? 'You' : 'Coach'}</span>
                        <span>{formatDate(message.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-line text-[#26332D]">{message.body || message.description || ''}</p>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={handleSendMessage} className="mt-4 flex gap-2 border-t border-[#DDE7E2] pt-4">
              <input
                type="text"
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                placeholder={selectedTrainerId ? 'Write a message…' : 'Select a trainer first'}
                disabled={!selectedTrainerId || chatSending}
                className="flex-1 rounded-xl border border-[#DDE7E2] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#159B65] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!selectedTrainerId || !chatInput.trim() || chatSending}
                className="inline-flex items-center gap-2 rounded-xl bg-[#159B65] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              <span className="rounded-lg bg-[#EBF7F1] px-3 py-1.5 text-[#159B65]">Open: {counters.open ?? 0}</span>
              <span className="rounded-lg bg-[#F4F8F6] px-3 py-1.5 text-[#26332D]">Total: {counters.total ?? tickets.length}</span>
              <span className="rounded-lg bg-[#F4F8F6] px-3 py-1.5 text-[#26332D]">
                Unread replies: {counters.unreadReplies ?? 0}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowTicketModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#159B65] px-4 py-2.5 text-xs font-bold text-white"
            >
              <PlusCircle className="h-4 w-4" />
              New Support Ticket
            </button>
          </div>

          {ticketLoading ? (
            <div className="rounded-2xl border border-[#DDE7E2] bg-white p-12 text-center text-sm text-[#4A5B53]">
              Loading support tickets…
            </div>
          ) : tickets.length === 0 ? (
            <div className="rounded-2xl border border-[#DDE7E2] bg-white p-12 text-center">
              <LifeBuoy className="mx-auto mb-3 h-10 w-10 text-[#159B65]" />
              <p className="text-sm font-bold text-[#26332D]">No support tickets yet</p>
              <p className="mt-1 text-xs text-[#4A5B53]">Create a ticket if you need assistance.</p>
            </div>
          ) : (
            tickets.map((ticket) => {
              const isExpanded = expandedTicketId === ticket._id;
              const replies = ticketReplies[ticket._id] || ticket.metadata?.conversation || [];
              return (
                <div key={ticket._id} className="rounded-2xl border border-[#DDE7E2] bg-white p-5 shadow-sm">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#26332D]">{ticket.title || ticket.name}</h3>
                        {ticket.ticketNumber && (
                          <span className="text-[11px] font-semibold text-[#4A5B53]">{ticket.ticketNumber}</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#4A5B53]">{ticket.description}</p>
                      <p className="mt-2 text-[11px] text-[#4A5B53]">{formatDate(ticket.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase ${statusClass(ticket.status)}`}>
                        {ticket.status || 'open'}
                      </span>
                      <span className="rounded-lg bg-[#F4F8F6] px-2 py-1 text-[10px] font-bold uppercase text-[#4A5B53]">
                        {ticket.priority || ticket.metadata?.priority || 'medium'}
                      </span>
                      {ticket.status !== 'closed' && (
                        <button
                          type="button"
                          onClick={() => void handleTicketStatus(ticket._id, 'closed')}
                          className="rounded-lg border border-[#DDE7E2] px-2 py-1 text-[10px] font-bold text-[#26332D] hover:bg-[#F4F8F6]"
                        >
                          Close
                        </button>
                      )}
                      {ticket.status === 'closed' && (
                        <button
                          type="button"
                          onClick={() => void handleTicketStatus(ticket._id, 'open')}
                          className="rounded-lg border border-[#DDE7E2] px-2 py-1 text-[10px] font-bold text-[#26332D] hover:bg-[#F4F8F6]"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleTicket(ticket._id)}
                    className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#159B65] hover:underline"
                  >
                    <MessageSquare className="h-4 w-4" />
                    {isExpanded ? 'Hide conversation' : `View conversation (${replies.length})`}
                  </button>
                  {isExpanded && (
                    <div className="mt-4 space-y-3 border-t border-[#DDE7E2] pt-4">
                      {replyLoading ? (
                        <p className="text-xs text-[#4A5B53]">Loading replies…</p>
                      ) : replies.length === 0 ? (
                        <p className="text-xs text-[#4A5B53]">No replies yet.</p>
                      ) : (
                        replies.map((entry, index) => {
                          const isTeam = String(entry.role || '').toLowerCase() === 'admin';
                          return (
                            <div
                              key={`${entry.timestamp || 'reply'}-${index}`}
                              className={`rounded-xl border p-3 text-xs ${
                                isTeam
                                  ? 'ml-4 border-[#159B65]/30 bg-[#EBF7F1]'
                                  : 'mr-4 border-[#DDE7E2] bg-[#F4F8F6]'
                              }`}
                            >
                              <div className="mb-1 flex justify-between text-[10px] text-[#4A5B53]">
                                <span className="font-bold text-[#26332D]">
                                  {entry.authorName || (isTeam ? 'Support Team' : 'You')}
                                </span>
                                <span>{formatDate(entry.timestamp)}</span>
                              </div>
                              <p className="whitespace-pre-line text-[#26332D]">{entry.message || entry.text}</p>
                            </div>
                          );
                        })
                      )}
                      <div className="flex gap-2 border-t border-[#DDE7E2] pt-4">
                        <input
                          type="text"
                          value={replyInputs[ticket._id] || ''}
                          onChange={(event) =>
                            setReplyInputs((previous) => ({ ...previous, [ticket._id]: event.target.value }))
                          }
                          placeholder="Write a reply…"
                          className="flex-1 rounded-xl border border-[#DDE7E2] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#159B65]"
                        />
                        <button
                          type="button"
                          disabled={!(replyInputs[ticket._id] || '').trim() || replyLoading}
                          onClick={() => void handleTicketReply(ticket._id)}
                          className="rounded-xl bg-[#159B65] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'referrals' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#DDE7E2] bg-white p-5">
            <h2 className="text-sm font-bold text-[#26332D]">Invite a Friend</h2>
            <p className="mt-1 text-xs text-[#4A5B53]">
              Codes, invitations and rewards are generated by the server.
            </p>
            {referralSummary.referralCode && (
              <div className="mt-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] p-3">
                <p className="text-[10px] font-bold uppercase text-[#4A5B53]">Your referral code</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#26332D]">{referralSummary.referralCode}</span>
                  <button
                    type="button"
                    onClick={() => void copyReferral(referralSummary.referralCode, 'Referral code')}
                    className="rounded-lg p-1.5 text-[#159B65] hover:bg-[#EBF7F1]"
                    aria-label="Copy referral code"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                {referralSummary.referralLink && (
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#DDE7E2] pt-2">
                    <span className="line-clamp-1 text-[10px] text-[#4A5B53]">{referralSummary.referralLink}</span>
                    <button
                      type="button"
                      onClick={() => void copyReferral(referralSummary.referralLink, 'Referral link')}
                      className="rounded-lg p-1.5 text-[#159B65] hover:bg-[#EBF7F1]"
                      aria-label="Copy referral link"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                )}
                {copied && <p className="mt-1 text-[10px] text-[#159B65]">Copied.</p>}
              </div>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#EBF7F1] p-2">
                <p className="text-sm font-bold text-[#159B65]">{referralSummary.stats?.invitationsSent ?? 0}</p>
                <p className="text-[10px] text-[#4A5B53]">Invited</p>
              </div>
              <div className="rounded-xl bg-[#F4F8F6] p-2">
                <p className="text-sm font-bold text-[#26332D]">{referralSummary.stats?.joinedMembers ?? 0}</p>
                <p className="text-[10px] text-[#4A5B53]">Joined</p>
              </div>
              <div className="rounded-xl bg-[#F4F8F6] p-2">
                <p className="text-sm font-bold text-[#26332D]">{referralSummary.stats?.eligibleRewards ?? 0}</p>
                <p className="text-[10px] text-[#4A5B53]">Rewards</p>
              </div>
            </div>
            <form onSubmit={handleCreateReferral} className="mt-4 space-y-3">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="Friend's email address"
                className="w-full rounded-xl border border-[#DDE7E2] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#159B65]"
              />
              <button
                type="submit"
                disabled={referralSubmitting}
                className="w-full rounded-xl bg-[#159B65] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Record Invitation
              </button>
            </form>
            <form onSubmit={handleRedeemReferral} className="mt-4 space-y-3 border-t border-[#DDE7E2] pt-4">
              <label htmlFor="redeem-code" className="block text-xs font-bold text-[#26332D]">
                Have a referral code?
              </label>
              <input
                id="redeem-code"
                type="text"
                value={redeemCode}
                onChange={(event) => setRedeemCode(event.target.value)}
                placeholder="FIT-XXXXXX-XXXX"
                className="w-full rounded-xl border border-[#DDE7E2] px-3 py-2 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-[#159B65]"
              />
              <button
                type="submit"
                disabled={referralSubmitting || redeemCode.trim().length < 4}
                className="w-full rounded-xl border border-[#159B65] px-4 py-2 text-xs font-bold text-[#159B65] hover:bg-[#EBF7F1] disabled:opacity-50"
              >
                Redeem Code
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#DDE7E2] bg-white p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between border-b border-[#DDE7E2] pb-3">
              <h2 className="text-sm font-bold text-[#26332D]">Referral History</h2>
              <button
                type="button"
                onClick={() => void loadReferrals()}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#159B65] hover:underline"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>
            {referralLoading ? (
              <p className="text-xs text-[#4A5B53]">Loading referrals…</p>
            ) : (
              <div className="space-y-3">
                {referralInvitations.length === 0 && referralHistory.length === 0 && (
                  <p className="text-xs text-[#4A5B53]">No referral invitations recorded yet.</p>
                )}
                {referralInvitations.map((invitation, index) => (
                  <div
                    key={String(invitation.id || `invite-${index}`)}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] p-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#26332D]">{String(invitation.email || 'Invitation')}</p>
                      <p className="text-[11px] text-[#4A5B53]">{formatDate(invitation.createdAt)}</p>
                      {invitation.error && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-[#26332D]">
                          <AlertCircle className="h-3.5 w-3.5" /> {String(invitation.error)}
                        </p>
                      )}
                    </div>
                    <span className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase ${statusClass(invitation.status)}`}>
                      {String(invitation.status || 'recorded').replaceAll('_', ' ')}
                    </span>
                  </div>
                ))}
                {referralHistory.map((record) => (
                  <div
                    key={record._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE7E2] bg-white p-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#26332D]">
                        {record.referralCode || record.metadata?.referralCode || 'Referral activity'}
                      </p>
                      <p className="text-[11px] text-[#4A5B53]">{formatDate(record.createdAt)}</p>
                    </div>
                    <span className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase ${statusClass(record.rewardStatus || record.invitationStatus)}`}>
                      {String(record.rewardStatus || record.invitationStatus || 'active')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showTicketModal}
        title="Create Support Ticket"
        description="Your identity is taken from the signed-in session. The helpdesk receives the same ticket record."
        icon={null}
        confirmLabel="Submit Ticket"
        loading={ticketSubmitting}
        disableConfirm={ticketSubject.trim().length < 3 || ticketDescription.trim().length < 10}
        onCancel={() => setShowTicketModal(false)}
        onConfirm={handleCreateTicket}
      >
        <div className="space-y-4 text-xs">
          <div>
            <label htmlFor="ticket-subject" className="mb-1 block font-bold text-[#26332D]">
              Subject
            </label>
            <input
              id="ticket-subject"
              type="text"
              value={ticketSubject}
              onChange={(event) => setTicketSubject(event.target.value)}
              placeholder="Brief subject"
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>
          <div>
            <label htmlFor="ticket-description" className="mb-1 block font-bold text-[#26332D]">
              Description
            </label>
            <textarea
              id="ticket-description"
              rows={4}
              value={ticketDescription}
              onChange={(event) => setTicketDescription(event.target.value)}
              placeholder="Describe the issue (at least 10 characters)"
              className="w-full resize-none rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ticket-category" className="mb-1 block font-bold text-[#26332D]">
                Category
              </label>
              <select
                id="ticket-category"
                value={ticketCategory}
                onChange={(event) => setTicketCategory(event.target.value)}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
              >
                {['Technical', 'Billing', 'Workout Program', 'Nutrition', 'Account'].map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ticket-priority" className="mb-1 block font-bold text-[#26332D]">
                Priority
              </label>
              <select
                id="ticket-priority"
                value={ticketPriority}
                onChange={(event) => setTicketPriority(event.target.value)}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
              >
                {['low', 'medium', 'high'].map((priority) => (
                  <option key={priority} value={priority}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </ConfirmDialog>

      <div className="sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </div>
    </div>
  );
};

export default MessagesSupportReferralsPage;
