import mongoose, { Schema, Document } from 'mongoose';
import { IProgress } from '../types/progress.types';

export interface ProgressDocument extends IProgress, Document {}

const ProgressSchema = new Schema<ProgressDocument>(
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
    collection: 'progress_records',
  }
);

ProgressSchema.index({ createdAt: -1 });

export const ProgressModel = mongoose.model<ProgressDocument>('Progress', ProgressSchema);
