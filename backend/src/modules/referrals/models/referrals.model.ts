import mongoose, { Schema, Document } from 'mongoose';
import { IReferrals } from '../types/referrals.types';

export interface ReferralsDocument extends IReferrals, Document {}

const ReferralsSchema = new Schema<ReferralsDocument>(
  {
    name: { type: String, trim: true },
    title: { type: String, trim: true },
    description: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, default: 'active', index: true },
    referralCode: { type: String, trim: true, uppercase: true, sparse: true, unique: true },
    inviterUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    inviteeUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    invitationEmail: { type: String, trim: true, lowercase: true, index: true },
    invitationStatus: { type: String, trim: true, index: true },
    rewardStatus: { type: String, trim: true, index: true },
    linkedRewardId: { type: String, trim: true },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: 'referrals',
  }
);

ReferralsSchema.index({ createdAt: -1 });
ReferralsSchema.index({ inviterUserId: 1, rewardStatus: 1 });

export const ReferralsModel = mongoose.model<ReferralsDocument>('Referrals', ReferralsSchema);
