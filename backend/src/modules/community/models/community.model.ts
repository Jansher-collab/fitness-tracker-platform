import mongoose, { Schema, Document } from 'mongoose';
import { ICommunity } from '../types/community.types';

export interface CommunityDocument extends ICommunity, Document {}

const CommunitySchema = new Schema<CommunityDocument>(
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
    collection: 'posts',
  }
);

CommunitySchema.index({ createdAt: -1 });

export const CommunityModel = mongoose.model<CommunityDocument>('Community', CommunitySchema);
