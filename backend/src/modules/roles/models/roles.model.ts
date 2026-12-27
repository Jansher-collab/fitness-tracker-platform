import mongoose, { Schema, Document } from 'mongoose';
import { IRoles } from '../types/roles.types';

export interface RolesDocument extends IRoles, Document {}

const RolesSchema = new Schema<RolesDocument>(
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
    collection: 'roles',
  }
);

RolesSchema.index({ createdAt: -1 });

export const RolesModel = mongoose.model<RolesDocument>('Roles', RolesSchema);
