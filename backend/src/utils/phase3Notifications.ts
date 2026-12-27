import { NotificationsModel } from '../modules/notifications/models/notifications.model';
import { logger } from './logger';

export interface Phase3NotificationInput {
  userId?: string;
  trainerId?: string;
  name: string;
  title: string;
  description?: string;
  category: string;
  metadata?: Record<string, any>;
}

export async function notifyPhase3User(input: Phase3NotificationInput): Promise<void> {
  if (!input.userId) return;
  try {
    await NotificationsModel.create({
      userId: input.userId,
      ...(input.trainerId ? { trainerId: input.trainerId } : {}),
      name: input.name,
      title: input.title,
      description: input.description || '',
      status: 'unread',
      metadata: {
        category: input.category,
        read: false,
        ...(input.metadata || {}),
      },
    });
  } catch (error) {
    logger.warn(`[Phase3] Could not create notification for ${input.userId}: ${(error as Error).message}`);
  }
}
