import mongoose, { Document, Schema } from 'mongoose';
import { ITutorial } from '../types/tutorials.types';

export interface TutorialDocument extends ITutorial, Document {}

const TutorialsSchema = new Schema<TutorialDocument>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    category: { type: String, required: true, trim: true, index: true },
    videoId: { type: String, required: true, index: true },
    sourceUrl: { type: String, required: true },
    audience: { type: String, enum: ['public', 'fitness'], required: true, index: true },
    status: {
      type: String,
      enum: ['published', 'unpublished', 'pending', 'approved', 'rejected'],
      required: true,
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true, collection: 'tutorials' }
);

TutorialsSchema.index({ audience: 1, status: 1, createdAt: -1, _id: -1 });
TutorialsSchema.index({ category: 1, audience: 1, status: 1 });

export const TutorialsModel = mongoose.model<TutorialDocument>('Tutorial', TutorialsSchema);
