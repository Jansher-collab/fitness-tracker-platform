import mongoose, { Schema, Document } from 'mongoose';
import { IMessages } from '../types/messages.types';

export interface MessagesDocument extends IMessages, Document {}

const MessagesSchema = new Schema<MessagesDocument>(
  {
    name: { type: String, trim: true },
    title: { type: String, trim: true },
    description: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, default: 'active', index: true },
    conversationId: { type: String, trim: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    body: { type: String },
    readAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: 'messages',
  }
);

MessagesSchema.index({ createdAt: -1 });
MessagesSchema.index({ conversationId: 1, createdAt: 1 });
MessagesSchema.index({ recipientId: 1, readAt: 1 });

export const MessagesModel = mongoose.model<MessagesDocument>('Messages', MessagesSchema);
