/** Shared helpers for live notification records from `notifications`. */

/** Shape of a notification record returned by the `/notifications` endpoint. */
export interface NotificationRecord {
  _id: string;
  status?: string;
  title?: string;
  name?: string;
  description?: string;
  message?: string;
  type?: string;
  createdAt?: string;
  metadata?: {
    read?: boolean;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export const isNotificationUnread = (notification: NotificationRecord): boolean =>
  notification?.status === 'unread' || notification?.metadata?.read === false;

export const formatNotificationTime = (value?: string): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return 'Just now';
  if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}m ago`;
  if (diffMs < 86_400_000) return `${Math.floor(diffMs / 3_600_000)}h ago`;
  if (diffMs < 604_800_000) return `${Math.floor(diffMs / 86_400_000)}d ago`;
  return date.toLocaleDateString();
};

export const getNotificationDescription = (notification: NotificationRecord): string =>
  notification?.description || notification?.message || '';
