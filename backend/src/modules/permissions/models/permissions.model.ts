import mongoose, { Schema, Document } from 'mongoose';
import { IPermissions } from '../types/permissions.types';

export interface PermissionsDocument extends IPermissions, Document {}

const PermissionsSchema = new Schema<PermissionsDocument>(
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
    collection: 'permissions',
  }
);

PermissionsSchema.index({ createdAt: -1 });

export const PermissionsModel = mongoose.model<PermissionsDocument>('Permissions', PermissionsSchema);
