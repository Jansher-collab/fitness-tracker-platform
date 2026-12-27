import mongoose, { Schema, Document } from 'mongoose';
import { IWater } from '../types/water.types';

export interface WaterDocument extends IWater, Document {}

const WaterSchema = new Schema<WaterDocument>(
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
    collection: 'water_logs',
  }
);

WaterSchema.index({ createdAt: -1 });

export const WaterModel = mongoose.model<WaterDocument>('Water', WaterSchema);
