import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Dumbbell,
  Utensils,
  Droplets,
  Moon,
  Trophy,
  MessageSquare,
  Shield,
  Trash2,
  CheckCheck,
  Filter,
  AlertCircle,
} from 'lucide-react';
import { userService } from '../../../services/userService';
import {
  formatNotificationTime,
  getNotificationDescription,
  isNotificationUnread,
  type NotificationRecord,
} from '../../../utils/notificationMeta';

type NotificationCategory =
  | 'workout'
  | 'meal'
  | 'water'
  | 'sleep'
  | 'goal'
  | 'social'
  | 'system';

interface NotificationItem {
  _id: string;
  title: string;
  description: string;
  category: NotificationCategory;
  status: 'read' | 'unread';
  createdAt?: string;
}

type NotificationFilter = 'all' | 'unread' | 'reminders' | 'social' | 'system';

const normalizeCategory = (notification: NotificationRecord): NotificationCategory => {
  const raw = String(
    notification?.metadata?.type ||
      notification?.metadata?.category ||
      notification?.category ||
      ''
  )
    .toLowerCase()
    .trim();
  const allowed: NotificationCategory[] = [
    'workout',
    'meal',
    'water',
    'sleep',
    'goal',
    'social',
    'system',
  ];
  if (allowed.includes(raw as NotificationCategory)) return raw as NotificationCategory;
  if (/billing|payment|refund|achievement|badge/i.test(raw)) return 'system';
  if (/coach|message|comment|follow/i.test(raw)) return 'social';
  return 'system';
};

export const NotificationsCenterPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchNotificationRecords = () =>
    userService.getNotifications({ limit: 100 }).then((data) => {
      if (!Array.isArray(data)) throw new Error('Unexpected notifications response');
      return data.map((n: NotificationRecord): NotificationItem => ({
        _id: String(n._id),
        title: n.title || n.name || 'Notification',
        description: getNotificationDescription(n),
        category: normalizeCategory(n),
        status: isNotificationUnread(n) ? 'unread' : 'read',
        createdAt: n.createdAt,
      }));
    });

  const fetchNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      setNotifications(await fetchNotificationRecords());
    } catch {
      setNotifications([]);
      setError('Notifications could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchNotificationRecords()
      .then((items) => {
        if (active) {
          setNotifications(items);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setNotifications([]);
          setError('Notifications could not be loaded. Please try again.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, status: 'read' } : n))
    );
    try {
      await userService.markNotificationRead(id);
    } catch {
      showToast('error', 'Could not update this notification. Refreshing the list.');
      void fetchNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    const unreadCountBefore = notifications.filter((n) => n.status === 'unread').length;
    if (unreadCountBefore === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, status: 'read' })));
    try {
      const result = await userService.markAllNotificationsRead();
      const updated = Number(result?.modifiedCount ?? unreadCountBefore);
      showToast('success', `${updated} notification${updated === 1 ? '' : 's'} marked as read.`);
    } catch {
      showToast('error', 'Could not update all notifications. Refreshing the list.');
      void fetchNotifications();
    }
  };

  const handleDeleteNotification = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    try {
      await userService.deleteNotification(id);
      showToast('success', 'Notification dismissed.');
    } catch {
      showToast('error', 'Could not dismiss this notification. Refreshing the list.');
      void fetchNotifications();
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return n.status === 'unread';
    if (filter === 'reminders') return ['workout', 'meal', 'water', 'sleep'].includes(n.category);
    if (filter === 'social') return n.category === 'social';
    if (filter === 'system') return ['goal', 'system'].includes(n.category);
    return true;
  });

  const unreadCount = notifications.filter((n) => n.status === 'unread').length;

  const getCategoryIcon = (category: NotificationCategory) => {
    switch (category) {
      case 'workout':
        return <Dumbbell className="w-4 h-4 text-[#159B65]" />;
      case 'meal':
        return <Utensils className="w-4 h-4 text-[#159B65]" />;
      case 'water':
        return <Droplets className="w-4 h-4 text-[#159B65]" />;
      case 'sleep':
        return <Moon className="w-4 h-4 text-[#159B65]" />;
      case 'goal':
        return <Trophy className="w-4 h-4 text-[#159B65]" />;
      case 'social':
        return <MessageSquare className="w-4 h-4 text-[#159B65]" />;
      case 'system':
      default:
        return <Bell className="w-4 h-4 text-[#159B65]" />;
    }
  };

  const getCategoryLabel = (category: NotificationCategory) =>
    category.charAt(0).toUpperCase() + category.slice(1);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border text-xs font-semibold ${
            toast.type === 'error'
              ? 'bg-[#F4F8F6] border-[#DDE7E2] text-[#26332D]'
              : 'bg-[#EBF7F1] border-[#159B65]/30 text-[#26332D]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-[#26332D]" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#159B65]" />
          )}
          {toast.message}
        </div>
      )}

      <div className="bg-[#26332D] rounded-3xl p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#EBF7F1] text-xs font-semibold mb-3">
              <Bell className="w-3.5 h-3.5" />
              Notifications & Alerts Center
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Notification Center</h1>
            <p className="text-[#DDE7E2] text-sm mt-1 max-w-xl">
              Account alerts and platform broadcasts delivered to your portal, straight from the live notification record.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={() => void handleMarkAllRead()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#159B65] hover:bg-[#159B65] text-white font-bold text-xs transition shadow-sm"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All as Read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#DDE7E2] flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'All Alerts' },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'reminders', label: 'Workout & Meals' },
              { id: 'social', label: 'Social & Coaches' },
              { id: 'system', label: 'Achievements & System' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#159B65] text-white shadow-sm'
                  : 'bg-[#F4F8F6] text-[#4A5B53] hover:bg-[#EBF7F1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-[#4A5B53] font-medium flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5" />
          Showing {filteredNotifications.length} notification{filteredNotifications.length === 1 ? '' : 's'}
        </span>
      </div>

      {error && (
        <div className="bg-[#F4F8F6] border border-[#DDE7E2] rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-[#26332D]">
            <AlertCircle className="w-4 h-4 text-[#26332D]" />
            {error}
          </div>
          <button
            onClick={() => void fetchNotifications()}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#DDE7E2] text-xs font-bold text-[#26332D] hover:bg-[#F4F8F6]"
          >
            Retry
          </button>
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
            <div className="w-8 h-8 border-4 border-[#159B65] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-[#4A5B53] text-sm">Loading notification history...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
            <CheckCircle2 className="w-12 h-12 text-[#159B65] mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#26332D]">
              {notifications.length === 0 ? 'No notifications yet' : 'No notifications match this filter'}
            </h3>
            <p className="text-xs text-[#4A5B53] mt-1">
              {notifications.length === 0
                ? 'Broadcasts and account alerts will appear here as they are issued.'
                : 'Choose another filter to see the rest of your notification history.'}
            </p>
          </div>
        ) : (
          filteredNotifications.map((n) => {
            const isUnread = n.status === 'unread';
            return (
              <div
                key={n._id}
                className={`rounded-2xl p-5 border transition flex items-start justify-between gap-4 ${
                  isUnread
                    ? 'bg-[#EBF7F1] border-[#159B65]/30'
                    : 'bg-white border-[#DDE7E2]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center shrink-0">
                    {getCategoryIcon(n.category)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-[#26332D]">{n.title}</h4>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#159B65]">
                        {getCategoryLabel(n.category)}
                      </span>
                      {isUnread && <span className="w-2 h-2 rounded-full bg-[#159B65]" />}
                    </div>
                    <p className="text-xs text-[#4A5B53] leading-relaxed max-w-3xl">{n.description}</p>
                    <p className="text-[10px] text-[#4A5B53] font-medium pt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatNotificationTime(n.createdAt) || 'Date unavailable'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isUnread && (
                    <button
                      onClick={() => void handleMarkAsRead(n._id)}
                      className="text-xs font-bold text-[#159B65] bg-white hover:bg-[#EBF7F1] px-3 py-1.5 rounded-lg border border-[#159B65]/30 transition"
                      title="Mark as read"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    onClick={() => void handleDeleteNotification(n._id)}
                    className="p-2 text-[#4A5B53] hover:text-[#26332D] rounded-lg transition"
                    title="Dismiss notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center gap-2 text-[11px] text-[#4A5B53] font-semibold">
        <Shield className="w-3.5 h-3.5" />
        Notification history is scoped to your account by the server.
      </div>
    </div>
  );
};

export default NotificationsCenterPage;
