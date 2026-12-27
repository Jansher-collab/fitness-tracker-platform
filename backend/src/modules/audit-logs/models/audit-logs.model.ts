import mongoose, { Schema, Document } from 'mongoose';
import { IAuditLogs } from '../types/audit-logs.types';

export interface AuditLogsDocument extends IAuditLogs, Document {}

const AuditLogsSchema = new Schema<AuditLogsDocument>(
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
    collection: 'audit_logs',
  }
);

AuditLogsSchema.index({ createdAt: -1 });

export const AuditLogsModel = mongoose.model<AuditLogsDocument>('AuditLogs', AuditLogsSchema);
