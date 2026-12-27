import mongoose, { Schema, Document } from 'mongoose';
import { IPayments } from '../types/payments.types';

export interface PaymentsDocument extends IPayments, Document {}

const PaymentsSchema = new Schema<PaymentsDocument>(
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
    collection: 'payments',
  }
);

PaymentsSchema.index({ createdAt: -1 });

export const PaymentsModel = mongoose.model<PaymentsDocument>('Payments', PaymentsSchema);
