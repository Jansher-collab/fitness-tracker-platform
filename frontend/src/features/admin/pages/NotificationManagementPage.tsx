import React, { useState, useEffect } from 'react';
import { adminService } from '../../../services/adminService';
import {
  Bell,
  Send,
  Search,
  FileDown,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Radio,
} from 'lucide-react';

interface BroadcastRecord {
  _id: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
  metadata?: {
    targetRole?: string;
    recipientCount?: number;
    priority?: string;
    dispatchedAt?: string;
  };
  createdAt?: string;
}

export const NotificationManagementPage: React.FC = () => {
  const [notifications, setNotifications] = useState<BroadcastRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Broadcast form state
  const [broadcastForm, setBroadcastForm] = useState({
    title: '',
    description: '',
    targetRole: 'all' as 'all' | 'user' | 'trainer',
    priority: 'normal',
  });

  const loadNotifications = () => {
    adminService
      .getNotifications({
        broadcastsOnly: 'true',
        status: 'all',
        limit: 200,
      })
      .then((data) => setNotifications(Array.isArray(data) ? data : []))
      .catch(() => setToast({ type: 'error', message: 'Failed to retrieve notification records.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastForm.title.trim() || !broadcastForm.description.trim()) {
      setToast({ type: 'error', message: 'Please provide both headline and message body.' });
      return;
    }

    setActionLoading(true);
    try {
      const result = await adminService.sendBroadcastNotification({
        title: broadcastForm.title,
        description: broadcastForm.description,
        targetRole: broadcastForm.targetRole,
        priority: broadcastForm.priority,
      });
      const recipientCount = Number(result?.metadata?.recipientCount);
      setToast({
        type: 'success',
        message: Number.isFinite(recipientCount)
          ? `Broadcast delivered to ${recipientCount} recipient${recipientCount === 1 ? '' : 's'}.`
          : 'Broadcast notification successfully dispatched.',
      });
      setBroadcastForm({
        title: '',
        description: '',
        targetRole: 'all',
        priority: 'normal',
      });
      loadNotifications();
    } catch {
      setToast({ type: 'error', message: 'Failed to dispatch broadcast alert.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = notifications.map((n) => ({
      ID: n._id,
      Title: n.title || n.name,
      Target: n.metadata?.targetRole || 'all',
      Recipients: Number(n.metadata?.recipientCount ?? 0),
      Priority: n.metadata?.priority || 'normal',
      SentAt: n.metadata?.dispatchedAt || (n.createdAt ? new Date(n.createdAt).toLocaleString() : 'N/A'),
      Status: n.status || 'sent',
    }));
    adminService.exportToCSV('platform-broadcasts-ledger', exportData);
  };

  const filteredNotifications = notifications.filter((n) => {
    const t = n.title || n.name || '';
    const d = n.description || '';
    return (
      t.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const totalBroadcasts = notifications.length;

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
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Broadcast Center & Notifications</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Dispatch urgent maintenance alerts, platform announcements and community push notices.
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
            onClick={loadNotifications}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#4A5B53] transition shadow-sm"
            title="Reload broadcasts"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Broadcast Compose Form */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#DDE7E2]">
          <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#26332D]">Compose Platform Broadcast</h2>
            <p className="text-[11px] text-[#4A5B53]">Target specific account tiers or broadcast universally.</p>
          </div>
        </div>

        <form onSubmit={handleSendBroadcast} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="font-bold text-[#26332D] block mb-1">Broadcast Headline *</label>
              <input
                type="text"
                required
                placeholder="e.g. Scheduled System Upgrade Tonight at 02:00 UTC"
                value={broadcastForm.title}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Target Audience</label>
              <select
                value={broadcastForm.targetRole}
                onChange={(e) =>
                  setBroadcastForm({
                    ...broadcastForm,
                    targetRole: e.target.value as 'all' | 'user' | 'trainer',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              >
                <option value="all">All Platform Members (Users + Trainers)</option>
                <option value="user">Athletes Only (Users)</option>
                <option value="trainer">Accredited Coaches Only (Trainers)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-bold text-[#26332D] block mb-1">Notification Message Body *</label>
            <textarea
              rows={3}
              required
              placeholder="Provide complete announcement details for the in-app notification center..."
              value={broadcastForm.description}
              onChange={(e) => setBroadcastForm({ ...broadcastForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-[#26332D]">
                <input
                  type="radio"
                  name="priority"
                  value="normal"
                  checked={broadcastForm.priority === 'normal'}
                  onChange={() => setBroadcastForm({ ...broadcastForm, priority: 'normal' })}
                  className="accent-[#159B65]"
                />
                <span>Normal Priority</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-medium text-[#26332D]">
                <input
                  type="radio"
                  name="priority"
                  value="high"
                  checked={broadcastForm.priority === 'high'}
                  onChange={() => setBroadcastForm({ ...broadcastForm, priority: 'high' })}
                  className="accent-[#159B65]"
                />
                <span>Important / Notice</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-medium text-[#26332D]">
                <input
                  type="radio"
                  name="priority"
                  value="urgent"
                  checked={broadcastForm.priority === 'urgent'}
                  onChange={() => setBroadcastForm({ ...broadcastForm, priority: 'urgent' })}
                  className="accent-[#159B65]"
                />
                <span>Critical Alert</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white font-semibold hover:bg-[#159B65] transition shadow-sm disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{actionLoading ? 'Transmitting...' : 'Dispatch Broadcast'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Broadcast History Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden text-xs">
        <div className="p-4 border-b border-[#DDE7E2] flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search previous broadcasts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
            />
          </div>
          <span className="text-[#4A5B53] font-semibold">
            Total Broadcasts: {totalBroadcasts}
          </span>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-10 h-10 text-[#26332D] mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53]">No broadcast announcements found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8F6]/60 border-b border-[#DDE7E2]">
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Headline / Announcement</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Audience</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Priority</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Sent Timestamp</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {filteredNotifications.map((n) => (
                  <tr key={n._id} className="hover:bg-[#F4F8F6]/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#26332D]">{n.title || n.name}</div>
                      <div className="text-[11px] text-[#4A5B53] line-clamp-1 max-w-lg">
                        {n.description}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-[#26332D] capitalize">
                      {n.metadata?.targetRole || 'all'}
                      <span className="block text-[10px] font-semibold text-[#4A5B53] normal-case">
                        {Number(n.metadata?.recipientCount ?? 0)} recipients
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          n.metadata?.priority === 'urgent'
                            ? 'bg-[#26332D] text-white'
                            : n.metadata?.priority === 'high'
                            ? 'bg-[#DDE7E2] text-[#26332D]'
                            : 'bg-[#EBF7F1] text-[#159B65]'
                        }`}
                      >
                        {n.metadata?.priority || 'normal'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {n.metadata?.dispatchedAt
                        ? new Date(n.metadata.dispatchedAt).toLocaleString()
                        : n.createdAt
                        ? new Date(n.createdAt).toLocaleString()
                        : 'N/A'}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65] capitalize">
                        {n.status || 'sent'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationManagementPage;
