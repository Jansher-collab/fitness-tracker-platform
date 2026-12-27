import mongoose, { Schema, Document } from 'mongoose';
import { ISearch } from '../types/search.types';

export interface SearchDocument extends ISearch, Document {}

const SearchSchema = new Schema<SearchDocument>(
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
    collection: 'search_history',
  }
);

SearchSchema.index({ createdAt: -1 });

export const SearchModel = mongoose.model<SearchDocument>('Search', SearchSchema);
