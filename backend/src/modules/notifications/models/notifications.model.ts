import mongoose, { Schema, Document } from 'mongoose';
import { INotifications } from '../types/notifications.types';

export interface NotificationsDocument extends INotifications, Document {}

const NotificationsSchema = new Schema<NotificationsDocument>(
  {
    name: { type: String, trim: true },
    title: { type: String, trim: true },
    description: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, default: 'active', index: true },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: 'notifications',
  }
);

NotificationsSchema.index({ createdAt: -1 });

export const NotificationsModel = mongoose.model<NotificationsDocument>('Notifications', NotificationsSchema);
