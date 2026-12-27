import mongoose, { Schema, Document } from 'mongoose';
import { IActivityLogs } from '../types/activity-logs.types';

export interface ActivityLogsDocument extends IActivityLogs, Document {}

const ActivityLogsSchema = new Schema<ActivityLogsDocument>(
  {
    name: { type: String, trim: true, required: true, maxlength: 160 },
    title: { type: String, trim: true, required: true, maxlength: 500 },
    description: { type: String, maxlength: 5000 },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, default: 'active', index: true },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: 'activity_logs',
  }
);

ActivityLogsSchema.index({ createdAt: -1 });

export const ActivityLogsModel = mongoose.model<ActivityLogsDocument>('ActivityLogs', ActivityLogsSchema);
