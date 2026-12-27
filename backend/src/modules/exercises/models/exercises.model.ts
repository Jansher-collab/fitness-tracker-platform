import mongoose, { Schema, Document } from 'mongoose';
import { IExercises } from '../types/exercises.types';

export interface ExercisesDocument extends IExercises, Document {}

const ExercisesSchema = new Schema<ExercisesDocument>(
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
    collection: 'exercises',
  }
);

ExercisesSchema.index({ createdAt: -1 });

export const ExercisesModel = mongoose.model<ExercisesDocument>('Exercises', ExercisesSchema);
