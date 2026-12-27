import mongoose, { Schema, Document, Types } from 'mongoose';

export interface RefreshTokenDocument extends Document {
  userId: Types.ObjectId;
  jti: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt?: Date | null;
  replacedByJti?: string | null;
  ip?: string;
  userAgent?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const RefreshTokenSchema = new Schema<RefreshTokenDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
    jti: { type: String, required: true, unique: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    replacedByJti: { type: String, default: null },
    ip: { type: String },
    userAgent: { type: String },
  },
  {
    timestamps: true,
    collection: 'refresh_tokens',
  }
);

RefreshTokenSchema.index({ userId: 1, revokedAt: 1 });

// MongoDB TTL index automatically removes expired sessions. This is the only
// index declared on expiresAt; declaring index: true on the field as well
// creates a conflicting duplicate definition.
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshTokenModel = mongoose.model<RefreshTokenDocument>(
  'RefreshToken',
  RefreshTokenSchema
);
