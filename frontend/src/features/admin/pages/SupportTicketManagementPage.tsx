import React, { useState, useEffect } from 'react';
import { adminService, AdminSupportRecord } from '../../../services/adminService';
import {
  LifeBuoy,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  MessageSquare,
  Send,
  RefreshCw,
  FileDown,
  Clock,
  ShieldAlert,
} from 'lucide-react';

export const SupportTicketManagementPage: React.FC = () => {
  const [tickets, setTickets] = useState<AdminSupportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [activeTicket, setActiveTicket] = useState<AdminSupportRecord | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [replyStatus, setReplyStatus] = useState('in_progress');
  const [actionLoading, setActionLoading] = useState(false);

  const loadTickets = () => {
    adminService
      .getSupportTickets()
      .then((data) => setTickets(data))
      .catch(() => setToast({ type: 'error', message: 'Failed to retrieve helpdesk support tickets.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    if (!replyMessage.trim()) {
      setToast({ type: 'error', message: 'Please enter a reply message.' });
      return;
    }

    setActionLoading(true);
    try {
      const updated = await adminService.replyToSupportTicket(
        activeTicket._id,
        replyMessage.trim(),
        replyStatus
      );

      setToast({ type: 'success', message: 'Support reply dispatched to customer.' });
      setReplyMessage('');
      // Update local state
      setTickets((prev) =>
        prev.map((t) => (t._id === activeTicket._id ? { ...t, status: replyStatus } : t))
      );
      if (updated) {
        setActiveTicket(updated);
      } else {
        setActiveTicket(null);
      }
      loadTickets();
    } catch {
      setToast({ type: 'error', message: 'Failed to dispatch reply.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = tickets.map((t) => ({
      TicketID: t._id,
      Requester: t.metadata?.requesterName || t.name || 'Athlete',
      Email: t.metadata?.requesterEmail || 'user@platform.local',
      Subject: t.title || t.name,
      Priority: t.metadata?.priority || 'medium',
      Status: t.status,
      Created: t.createdAt ? new Date(t.createdAt).toLocaleString() : 'N/A',
    }));
    adminService.exportToCSV('platform-support-tickets', exportData);
  };

  // Filter & Search
  const filteredTickets = tickets.filter((t) => {
    const title = t.title || t.name || '';
    const desc = t.description || '';
    const name = t.metadata?.requesterName || '';
    const email = t.metadata?.requesterEmail || '';
    const matchesSearch =
      title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.toLowerCase().includes(searchTerm.toLowerCase());

    const status = String(t.status || '').toLowerCase();
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'open' ? ['open', 'active'].includes(status) : status === statusFilter.toLowerCase());

    const priority = (t.metadata?.priority || 'medium').toLowerCase();
    const matchesPriority =
      priorityFilter === 'all' || priority === priorityFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const openCount = tickets.filter((t) =>
    ['open', 'active', 'pending', 'in_progress'].includes(String(t.status || '').toLowerCase())
  ).length;
  const urgentCount = tickets.filter((t) => t.metadata?.priority === 'urgent' || t.metadata?.priority === 'high').length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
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
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Customer Support Helpdesk</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Resolve athlete billing issues, coach inquiry tickets and platform bug reports.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={loadTickets}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#4A5B53] transition shadow-sm"
            title="Reload tickets"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Open Queue</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{openCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#26332D] flex items-center justify-center font-bold">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Urgent Attention</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{urgentCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Resolved Closed</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{resolvedCount}</div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tickets by subject, requester, message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open / Active</option>
            <option value="active">Active</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden text-xs">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53]">Loading helpdesk tickets...</p>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="p-12 text-center">
            <LifeBuoy className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No support tickets found</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              All member support inquiries are currently resolved.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8F6]/60 border-b border-[#DDE7E2]">
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Subject & Details</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Requester</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Priority</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Status</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Logged Date</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {filteredTickets.map((t) => {
                  const priority = t.metadata?.priority || 'medium';
                  const isOpen = ['open', 'active', 'pending', 'in_progress'].includes(String(t.status || '').toLowerCase());

                  return (
                    <tr key={t._id} className="hover:bg-[#F4F8F6]/50 transition">
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-semibold text-[#26332D] line-clamp-1">
                          {t.title || t.name}
                        </div>
                        <div className="text-[11px] text-[#4A5B53] line-clamp-1">
                          {t.description || 'Support ticket message body.'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#26332D]">
                          {t.metadata?.requesterName || 'Athlete'}
                        </div>
                        <div className="text-[11px] text-[#4A5B53]">
                          {t.metadata?.requesterEmail || 'user@platform.local'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            priority === 'urgent'
                              ? 'bg-[#26332D] text-white'
                              : priority === 'high'
                              ? 'bg-[#DDE7E2] text-[#26332D]'
                              : 'bg-[#EBF7F1] text-[#159B65]'
                          }`}
                        >
                          {priority}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isOpen
                              ? 'bg-[#DDE7E2] text-[#26332D]'
                              : 'bg-[#EBF7F1] text-[#159B65]'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#4A5B53]">
                        {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setActiveTicket(t)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#26332D] font-semibold transition"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#159B65]" />
                            <span>Reply / View</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View & Reply to Ticket */}
      {activeTicket && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-lg w-full p-6 shadow-xl animate-in fade-in duration-150 max-h-[85vh] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
                <div>
                  <h3 className="text-sm font-bold text-[#26332D] leading-tight">
                    {activeTicket.title || activeTicket.name}
                  </h3>
                  <p className="text-[11px] text-[#4A5B53] mt-0.5">
                    From: {activeTicket.metadata?.requesterName || 'Athlete'} ({activeTicket.metadata?.requesterEmail || 'user@platform.local'})
                  </p>
                </div>
                <button onClick={() => setActiveTicket(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Conversation History */}
              <div className="py-4 space-y-3 overflow-y-auto max-h-64 text-xs pr-1">
                {/* Initial Ticket Message */}
                <div className="p-3 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2]">
                  <div className="flex justify-between items-center text-[10px] text-[#4A5B53] mb-1">
                    <span className="font-bold text-[#26332D]">
                      {activeTicket.metadata?.requesterName || 'Requester'}
                    </span>
                    <span>{activeTicket.createdAt ? new Date(activeTicket.createdAt).toLocaleDateString() : 'Initial'}</span>
                  </div>
                  <p className="text-[#26332D] leading-relaxed">
                    {activeTicket.description || 'Support request description.'}
                  </p>
                </div>

                {/* Followup Thread messages */}
                {(activeTicket.metadata?.conversation || [])
                  .filter((msg, idx) => {
                    const isInitialCopy =
                      idx === 0 &&
                      !msg.role?.includes('admin') &&
                      String(msg.message || msg.text || '').trim() ===
                        String(activeTicket.description || '').trim();
                    return !isInitialCopy && Boolean(msg.message || msg.text);
                  })
                  .map((msg, idx) => {
                    const isAdmin = String(msg.role || '').toLowerCase() === 'admin';
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border text-xs ${
                          isAdmin
                            ? 'bg-[#EBF7F1] border-[#159B65]/30 ml-4'
                            : 'bg-[#F4F8F6] border-[#DDE7E2] mr-4'
                        }`}
                      >
                        <div className="flex justify-between items-center text-[10px] text-[#4A5B53] mb-1">
                          <span className={`font-bold ${isAdmin ? 'text-[#159B65]' : 'text-[#26332D]'}`}>
                            {isAdmin ? 'System Administrator' : msg.sender || 'Member'}
                          </span>
                          <span>
                            {msg.timestamp
                              ? new Date(msg.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </span>
                        </div>
                        <p className="text-[#26332D] leading-relaxed">{msg.message || msg.text}</p>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Reply Form */}
            <form onSubmit={handleReplySubmit} className="pt-3 border-t border-[#DDE7E2] space-y-3 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Send Official Reply</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Draft resolution or reply message..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[#4A5B53] font-medium">Update Status:</span>
                  <select
                    value={replyStatus}
                    onChange={(e) => setReplyStatus(e.target.value)}
                    className="px-2 py-1 rounded-lg border border-[#DDE7E2] focus:border-[#159B65] outline-none font-semibold text-xs"
                  >
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTicket(null)}
                    className="px-3 py-1.5 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#159B65] text-white font-semibold hover:bg-[#159B65] disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{actionLoading ? 'Sending...' : 'Send Reply'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportTicketManagementPage;
