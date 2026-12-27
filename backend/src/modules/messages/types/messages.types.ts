export interface IMessages {
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  adminId?: string;
  status?: string;
  conversationId?: string;
  senderId?: string;
  recipientId?: string;
  body?: string;
  readAt?: Date;
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface MessageConversationSummary {
  conversationId: string;
  participant: { id: string; name?: string; email?: string; role?: string };
  lastMessage: IMessages;
  messageCount: number;
  unreadCount: number;
}
