import mongoose, { Schema, Document } from 'mongoose';
import { IBackups } from '../types/backups.types';

export interface BackupsDocument extends IBackups, Document {}

const BackupsSchema = new Schema<BackupsDocument>(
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
    collection: 'backup_records',
  }
);

BackupsSchema.index({ createdAt: -1 });

export const BackupsModel = mongoose.model<BackupsDocument>('Backups', BackupsSchema);
