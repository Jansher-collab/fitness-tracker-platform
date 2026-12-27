import mongoose, { Schema, Document } from 'mongoose';
import { IAchievements } from '../types/achievements.types';

export interface AchievementsDocument extends IAchievements, Document {}

const AchievementsSchema = new Schema<AchievementsDocument>(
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
    collection: 'achievements',
  }
);

AchievementsSchema.index({ createdAt: -1 });

export const AchievementsModel = mongoose.model<AchievementsDocument>('Achievements', AchievementsSchema);
