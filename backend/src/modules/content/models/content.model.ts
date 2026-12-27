import mongoose, { Schema, Document } from 'mongoose';
import { IContent } from '../types/content.types';

export interface ContentDocument extends IContent, Document {}

const ContentSchema = new Schema<ContentDocument>(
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
    collection: 'content',
  }
);

ContentSchema.index({ createdAt: -1 });

export const ContentModel = mongoose.model<ContentDocument>('Content', ContentSchema);
