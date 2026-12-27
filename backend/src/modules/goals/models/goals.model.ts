import mongoose, { Schema, Document } from 'mongoose';
import { IGoals } from '../types/goals.types';

export interface GoalsDocument extends IGoals, Document {}

const GoalsSchema = new Schema<GoalsDocument>(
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
    collection: 'fitness_goals',
  }
);

GoalsSchema.index({ createdAt: -1 });

export const GoalsModel = mongoose.model<GoalsDocument>('Goals', GoalsSchema);
