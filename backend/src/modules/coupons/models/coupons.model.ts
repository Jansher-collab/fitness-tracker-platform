import mongoose, { Schema, Document } from 'mongoose';
import { ICoupons } from '../types/coupons.types';

export interface CouponsDocument extends ICoupons, Document {}

const CouponsSchema = new Schema<CouponsDocument>(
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
    collection: 'coupons',
  }
);

CouponsSchema.index({ createdAt: -1 });

export const CouponsModel = mongoose.model<CouponsDocument>('Coupons', CouponsSchema);
