import mongoose, { Schema, Document } from 'mongoose';
import { IFood } from '../types/food.types';

export interface FoodDocument extends IFood, Document {}

const FoodSchema = new Schema<FoodDocument>(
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
    collection: 'food_items',
  }
);

FoodSchema.index({ createdAt: -1 });

export const FoodModel = mongoose.model<FoodDocument>('Food', FoodSchema);
