import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import {
  trainerService,
  TrainerMessage,
  ClientProfile,
} from '../../../services/trainerService';
import { socketService } from '../../../services/socketService';
import {
  MessageSquare,
  Send,
  Search,
  Calendar,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Dumbbell,
} from 'lucide-react';

export interface TrainerMessageWithBody extends TrainerMessage {
  senderId?: string;
  recipientId?: string;
  conversationId?: string;
  body?: string;
}

const sortMessagesChronologically = (list: TrainerMessageWithBody[]): TrainerMessageWithBody[] =>
  [...list].sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return ta - tb;
  });

export const MessagesCommunicationPage: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [conversationIdsByClient, setConversationIdsByClient] = useState<Record<string, string>>({});
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [messages, setMessages] = useState<TrainerMessageWithBody[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedClientIdRef = useRef<string>('');
  const trainerId = user?.id || user?._id || '';

  useEffect(() => {
    selectedClientIdRef.current = selectedClientId;
  }, [selectedClientId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchThreadForClient = useCallback(
    async (clientId: string, convMap: Record<string, string>) => {
      const convId = convMap[clientId];
      if (convId) {
        try {
          const conv = await trainerService.getConversation(convId);
          if (Array.isArray(conv?.messages)) {
            return sortMessagesChronologically(conv.messages as TrainerMessageWithBody[]);
          }
        } catch {
          // Fall back to scoped messages query below if conversation lookup fails.
        }
      }
      const allMessages = await trainerService.getMessages({ trainerId, userId: clientId });
      return sortMessagesChronologically((allMessages || []) as TrainerMessageWithBody[]);
    },
    [trainerId]
  );

  const loadData = useCallback(() => {
    Promise.all([
      trainerService.getClients({ trainerId }),
      trainerService.getMessages({ trainerId }),
      trainerService.getConversations(),
    ])
      .then(async ([clientsData, allMessages, conversationsData]) => {
        const mergedClients: ClientProfile[] = [...(clientsData || [])];
        const knownIds = new Set(mergedClients.map((c) => c._id));
        const convMap: Record<string, string> = {};

        for (const conv of conversationsData || []) {
          const participant = conv?.participant;
          const participantId = participant?.id ? String(participant.id) : '';
          if (participantId && conv?.conversationId) {
            convMap[participantId] = String(conv.conversationId);
          }
          if (participantId && !knownIds.has(participantId)) {
            knownIds.add(participantId);
            mergedClients.push({
              _id: participantId,
              name: participant.name || 'Athlete',
              fullName: participant.name || 'Athlete',
              email: participant.email || '',
              role: 'user',
            });
          }
        }
        setClients(mergedClients);
        setConversationIdsByClient(convMap);

        const queryClientId = searchParams.get('clientId');
        const initialClient =
          mergedClients.find((c: ClientProfile) => c._id === queryClientId) || mergedClients[0];

        if (initialClient) {
          setSelectedClientId(initialClient._id);
          if (convMap[initialClient._id]) {
            const thread = await fetchThreadForClient(initialClient._id, convMap);
            setMessages(thread);
          } else {
            const clientMsgs = (allMessages || []).filter(
              (m: TrainerMessage) => m.userId === initialClient._id
            );
            setMessages(sortMessagesChronologically(clientMsgs as TrainerMessageWithBody[]));
          }
        }
      })
      .catch(() => setToast({ type: 'error', message: 'Failed to load messages feed.' }))
      .finally(() => setLoading(false));
  }, [trainerId, searchParams, fetchThreadForClient]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const socket = socketService.connect(trainerId);
    if (!socket) return;
    const handleIncoming = (payload: Record<string, unknown>) => {
      const conversationId = String(payload?.conversationId || '');
      const senderId = String(payload?.senderId || '');
      const activeClient = selectedClientIdRef.current;
      if (activeClient && (senderId === activeClient || (conversationId && conversationId.includes(activeClient)))) {
        void trainerService
          .getConversation(conversationId)
          .then((conv) => {
            if (Array.isArray(conv?.messages)) {
              setMessages(sortMessagesChronologically(conv.messages as TrainerMessageWithBody[]));
            }
          })
          .catch(() => undefined);
      } else {
        loadData();
      }
    };
    socketService.onMessage(handleIncoming);
    return () => socketService.offMessage(handleIncoming);
  }, [trainerId, loadData]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSelectConversation = async (clientId: string) => {
    setSelectedClientId(clientId);
    try {
      const thread = await fetchThreadForClient(clientId, conversationIdsByClient);
      setMessages(thread);
    } catch {
      setToast({ type: 'error', message: 'Could not load conversation history.' });
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || !selectedClientId) return;

    const currentClient = clients.find((c) => c._id === selectedClientId);
    setIsSending(true);

    const payload = {
      title: `Message to ${currentClient?.fullName || 'Client'}`,
      description: text,
      userId: selectedClientId,
      trainerId,
      status: 'active',
      metadata: {
        senderRole: 'trainer' as const,
        senderName: user?.fullName || user?.name || 'Coach',
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: true,
      },
    };

    try {
      const created = (await trainerService.sendMessage(payload)) as TrainerMessageWithBody;
      if (created?.conversationId) {
        setConversationIdsByClient((prev) => ({
          ...prev,
          [selectedClientId]: String(created.conversationId),
        }));
      }
      setMessages((prev) => sortMessagesChronologically([...prev, created]));
      setInputText('');
    } catch {
      setToast({ type: 'error', message: 'Failed to deliver message.' });
    } finally {
      setIsSending(false);
    }
  };

  const quickReplies = [
    'How did recovery feel after your heavy squat workout?',
    "Don't forget to hit your 180g protein target today!",
    'Technique on your bench video looked super solid and controlled.',
    "Let's review your progress in our scheduled 1-on-1 call.",
  ];

  const currentClient = clients.find((c) => c._id === selectedClientId) || clients[0];
  const filteredClients = clients.filter((c) =>
    (c.fullName || c.name || c.email).toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs font-semibold underline ml-4 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-2.5 py-0.5 rounded-full">
            Direct Messaging
          </span>
          <h1 className="text-2xl font-extrabold text-[#26332D] mt-1">Client Communication Station</h1>
          <p className="text-xs text-[#4A5B53] mt-0.5">
            Instant check-ins, routine feedback, and movement video analysis with your roster athletes.
          </p>
        </div>

        {currentClient && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/trainer/client-progress?clientId=${currentClient._id}`)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DDE7E2] text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
            >
              <TrendingUp className="w-3.5 h-3.5 text-[#159B65]" />
              <span>Athlete Progress</span>
            </button>
            <button
              onClick={() => navigate(`/trainer/workout-plans?clientId=${currentClient._id}`)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DDE7E2] text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
            >
              <Dumbbell className="w-3.5 h-3.5 text-[#159B65]" />
              <span>View Plan</span>
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[350px]">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mb-3" />
          <p className="text-xs font-semibold text-[#4A5B53]">Loading communication station...</p>
        </div>
      ) : (
        /* Two-Pane Messaging Interface */
        <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[550px] max-h-[750px]">
          {/* Left Column: Conversations List */}
          <div className="w-full md:w-80 border-r border-[#DDE7E2] flex flex-col bg-white">
            <div className="p-3.5 border-b border-[#DDE7E2]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#4A5B53] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search athletes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#DDE7E2]/60">
              {filteredClients.map((client) => {
                const isSelected = client._id === selectedClientId;
                return (
                  <button
                    key={client._id}
                    onClick={() => handleSelectConversation(client._id)}
                    className={`w-full p-3.5 text-left flex items-center gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[#EBF7F1]/80 border-l-4 border-l-[#159B65]'
                        : 'hover:bg-[#F4F8F6]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#159B65] text-white font-bold flex items-center justify-center text-sm shrink-0">
                      {client.fullName?.charAt(0) || client.name?.charAt(0) || 'C'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#26332D] truncate">
                          {client.fullName || client.name || 'Athlete'}
                        </p>
                        <span className="text-[10px] text-[#4A5B53]">Active</span>
                      </div>
                      <p className="text-[11px] text-[#4A5B53] truncate mt-0.5">
                        {client.fitnessGoals?.[0] || client.email}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Active Conversation Stream */}
          <div className="flex-1 flex flex-col bg-[#F4F8F6]/30">
            {currentClient ? (
              <>
                {/* Active Chat Header */}
                <div className="p-4 bg-white border-b border-[#DDE7E2] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#159B65] text-white font-bold flex items-center justify-center text-sm shadow-xs">
                      {currentClient.fullName?.charAt(0) || currentClient.name?.charAt(0) || 'A'}
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#26332D]">
                        {currentClient.fullName || currentClient.name || 'Athlete'}
                      </h3>
                      <p className="text-[11px] text-[#4A5B53]">
                        {currentClient.fitnessLevel || 'Intermediate'} Athlete {currentClient.email ? `• ${currentClient.email}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate(`/trainer/appointments?clientId=${currentClient._id}`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#EBF7F1] text-[#159B65] hover:bg-[#159B65] hover:text-white transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Book Session</span>
                  </button>
                </div>

                {/* Message Stream */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                  {messages.length === 0 ? (
                    <div className="py-12 text-center text-[#4A5B53]">
                      <MessageSquare className="w-8 h-8 mx-auto text-[#DDE7E2] mb-2" />
                      <p className="text-xs font-semibold text-[#26332D]">No messages yet with this athlete</p>
                      <p className="text-[11px] text-[#4A5B53] mt-1">
                        Send a message or click one of the quick check-in prompts below.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg, idx) => {
                      const isTrainer =
                        msg.metadata?.senderRole === 'trainer' ||
                        (Boolean(msg.senderId) && String(msg.senderId) === String(trainerId));
                      const messageText = msg.body || msg.metadata?.text || msg.description || '';
                      const timestampLabel =
                        msg.metadata?.timestamp ||
                        (msg.createdAt ? new Date(msg.createdAt).toLocaleString() : 'Recently');
                      return (
                        <div
                          key={msg._id || idx}
                          className={`flex flex-col ${isTrainer ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-md rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-xs ${
                              isTrainer
                                ? 'bg-[#159B65] text-white rounded-tr-none'
                                : 'bg-white text-[#26332D] border border-[#DDE7E2] rounded-tl-none'
                            }`}
                          >
                            <p className="font-semibold text-[10px] opacity-80 mb-0.5">
                              {msg.metadata?.senderName ||
                                (isTrainer ? 'You' : currentClient.fullName || currentClient.name || 'Athlete')}
                            </p>
                            <p>{messageText}</p>
                          </div>
                          <span className="text-[10px] text-[#4A5B53] mt-1 px-1">
                            {timestampLabel}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Replies Bar */}
                <div className="px-4 py-2 bg-white border-t border-[#DDE7E2] overflow-x-auto flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase text-[#4A5B53] shrink-0 mr-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#159B65]" />
                    Prompts:
                  </span>
                  {quickReplies.map((reply, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(reply)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-[#F4F8F6] hover:bg-[#EBF7F1] text-[#26332D] hover:text-[#159B65] border border-[#DDE7E2] shrink-0 transition-colors"
                    >
                      {reply}
                    </button>
                  ))}
                </div>

                {/* Message Input Box */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="p-3 bg-white border-t border-[#DDE7E2] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={`Message ${currentClient.fullName || currentClient.name}...`}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    disabled={isSending || !inputText.trim()}
                    className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#159B65] text-white hover:bg-[#159B65] disabled:opacity-50 transition-colors shrink-0 shadow-sm"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-[#4A5B53]">
                Select an athlete from the directory to start messaging.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagesCommunicationPage;
