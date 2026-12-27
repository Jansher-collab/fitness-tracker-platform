import mongoose, { Schema, Document } from 'mongoose';
import { IReviews } from '../types/reviews.types';

export interface ReviewsDocument extends IReviews, Document {}

const ReviewsSchema = new Schema<ReviewsDocument>(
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
    collection: 'reviews',
  }
);

ReviewsSchema.index({ createdAt: -1 });

export const ReviewsModel = mongoose.model<ReviewsDocument>('Reviews', ReviewsSchema);
