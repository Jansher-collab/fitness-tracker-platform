import mongoose, { Schema, Document } from 'mongoose';
import { IChallenges } from '../types/challenges.types';

export interface ChallengesDocument extends IChallenges, Document {}

const ChallengesSchema = new Schema<ChallengesDocument>(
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
    collection: 'challenges',
  }
);

ChallengesSchema.index({ createdAt: -1 });

export const ChallengesModel = mongoose.model<ChallengesDocument>('Challenges', ChallengesSchema);
