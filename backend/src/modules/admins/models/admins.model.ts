import mongoose, { Schema, Document } from 'mongoose';
import { IAdmins } from '../types/admins.types';

export interface AdminsDocument extends IAdmins, Document {}

const AdminsSchema = new Schema<AdminsDocument>(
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
    collection: 'admins',
  }
);

AdminsSchema.index({ createdAt: -1 });

export const AdminsModel = mongoose.model<AdminsDocument>('Admins', AdminsSchema);
