import mongoose, { Schema, Document } from 'mongoose';
import { IWorkouts } from '../types/workouts.types';

export interface WorkoutsDocument extends IWorkouts, Document {}

const WorkoutsSchema = new Schema<WorkoutsDocument>(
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
    collection: 'workouts',
  }
);

WorkoutsSchema.index({ createdAt: -1 });

export const WorkoutsModel = mongoose.model<WorkoutsDocument>('Workouts', WorkoutsSchema);
