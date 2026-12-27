import mongoose, { Schema, Document } from 'mongoose';
import { IAuth } from '../types/auth.types';

export interface AuthDocument extends IAuth, Document {}

const AuthSchema = new Schema<AuthDocument>(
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
    collection: 'auth_tokens',
  }
);

AuthSchema.index({ createdAt: -1 });

export const AuthModel = mongoose.model<AuthDocument>('Auth', AuthSchema);
