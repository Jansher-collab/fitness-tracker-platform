import mongoose, { Schema, Document } from 'mongoose';
import { IAnalytics } from '../types/analytics.types';

export interface AnalyticsDocument extends IAnalytics, Document {}

const AnalyticsSchema = new Schema<AnalyticsDocument>(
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
    collection: 'analytics_cache',
  }
);

AnalyticsSchema.index({ createdAt: -1 });

export const AnalyticsModel = mongoose.model<AnalyticsDocument>('Analytics', AnalyticsSchema);
