import mongoose, { Schema, Document } from 'mongoose';
import { INutrition } from '../types/nutrition.types';

export interface NutritionDocument extends INutrition, Document {}

const NutritionSchema = new Schema<NutritionDocument>(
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
    collection: 'nutrition_logs',
  }
);

NutritionSchema.index({ createdAt: -1 });

export const NutritionModel = mongoose.model<NutritionDocument>('Nutrition', NutritionSchema);
