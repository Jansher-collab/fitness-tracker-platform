import mongoose, { Schema, Document } from 'mongoose';
import { ISubscriptions } from '../types/subscriptions.types';

export interface SubscriptionsDocument extends ISubscriptions, Document {}

const SubscriptionsSchema = new Schema<SubscriptionsDocument>(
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
    collection: 'subscriptions',
  }
);

SubscriptionsSchema.index({ createdAt: -1 });

export const SubscriptionsModel = mongoose.model<SubscriptionsDocument>('Subscriptions', SubscriptionsSchema);
