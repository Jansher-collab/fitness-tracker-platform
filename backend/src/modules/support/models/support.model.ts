import mongoose, { Schema, Document } from 'mongoose';
import { ISupport } from '../types/support.types';
import { enforceEnumForNewDocuments, requireFieldsForNewDocuments } from '../../../utils/schemaValidation';

export interface SupportDocument extends ISupport, Document {}

const HistorySchema = new Schema(
  {
    action: { type: String, required: true },
    fromStatus: { type: String },
    toStatus: { type: String },
    changedBy: { type: String },
    changedAt: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: true }
);

const SupportSchema = new Schema<SupportDocument>(
  {
    name: { type: String, trim: true },
    title: { type: String, trim: true },
    description: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, default: 'open', index: true },
    ticketNumber: { type: String, trim: true, sparse: true, unique: true },
    category: { type: String, trim: true, index: true },
    priority: { type: String, trim: true, default: 'medium', index: true },
    assigneeId: { type: String, trim: true },
    lastReplyAt: { type: Date, index: true },
    closedAt: { type: Date },
    history: { type: [HistorySchema], default: [] },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: 'support_tickets',
  }
);

SupportSchema.index({ createdAt: -1 });
SupportSchema.index({ userId: 1, status: 1 });
requireFieldsForNewDocuments(SupportSchema, ['name']);
enforceEnumForNewDocuments(SupportSchema, 'status', [
  'open',
  'active',
  'pending',
  'in_progress',
  'resolved',
  'closed',
]);

export const SupportModel = mongoose.model<SupportDocument>('Support', SupportSchema);
