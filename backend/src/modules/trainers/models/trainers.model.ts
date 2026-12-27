import mongoose, { Schema, Document } from 'mongoose';
import { ITrainers } from '../types/trainers.types';

export interface TrainersDocument extends ITrainers, Document {}

const TrainersSchema = new Schema<TrainersDocument>(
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
    collection: 'trainers',
  }
);

TrainersSchema.index({ createdAt: -1 });

export const TrainersModel = mongoose.model<TrainersDocument>('Trainers', TrainersSchema);
