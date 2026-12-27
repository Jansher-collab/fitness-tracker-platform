export interface SupportHistoryEntry {
  action: string;
  fromStatus?: string;
  toStatus?: string;
  changedBy?: string;
  changedAt?: Date;
  note?: string;
}

export interface SupportReplyEntry {
  id?: string;
  authorId?: string;
  authorName?: string;
  role?: string;
  message: string;
  text?: string;
  timestamp?: string;
  readByRequester?: boolean;
}

export interface ISupport {
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  adminId?: string;
  status?: string;
  ticketNumber?: string;
  category?: string;
  priority?: string;
  assigneeId?: string;
  lastReplyAt?: Date;
  closedAt?: Date;
  history?: SupportHistoryEntry[];
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SupportCounters {
  total: number;
  open: number;
  pending: number;
  closed: number;
  unreadReplies: number;
}
