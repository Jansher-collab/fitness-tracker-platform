import mongoose, { Schema, Document } from 'mongoose';
import { ISettings } from '../types/settings.types';

export interface SettingsDocument extends ISettings, Document {}

const SettingsSchema = new Schema<SettingsDocument>(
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
    collection: 'system_settings',
  }
);

SettingsSchema.index({ createdAt: -1 });

export const SettingsModel = mongoose.model<SettingsDocument>('Settings', SettingsSchema);
