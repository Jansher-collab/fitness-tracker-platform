import { create } from 'zustand';

interface NotificationItem {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

interface NotificationState {
  notifications: NotificationItem[];
  addNotification: (notification: Omit<NotificationItem, 'id'>) => void;
  removeNotification: (id: string) => void;
}

const MAX_VISIBLE_NOTIFICATIONS = 4;
const NOTIFICATION_TTL_MS = 5000;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  addNotification: (n) => {
    const id = Math.random().toString(36).substring(7);
    set((state) => ({
      // Keep only the most recent toasts so repeated actions never stack
      // indefinitely over the page or over modal dialogs.
      notifications: [...state.notifications, { ...n, id }].slice(-MAX_VISIBLE_NOTIFICATIONS),
    }));
    setTimeout(() => get().removeNotification(id), NOTIFICATION_TTL_MS);
  },
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((item) => item.id !== id),
    })),
}));
