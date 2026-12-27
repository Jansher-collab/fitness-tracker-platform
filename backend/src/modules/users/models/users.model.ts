import mongoose, { Schema, Document } from 'mongoose';
import { IUsers } from '../types/users.types';

export interface UsersDocument extends IUsers, Document {}

const UsersSchema = new Schema<UsersDocument>(
  {
    name: { type: String, trim: true },
    fullName: { type: String, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['user', 'trainer', 'admin'],
      default: 'user',
      index: true,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },
    dateOfBirth: { type: Date },
    height: { type: Number }, // in cm
    weight: { type: Number }, // in kg
    fitnessLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'athlete'],
      default: 'beginner',
    },
    fitnessGoals: [{ type: String }],
    termsConsent: { type: Boolean, default: false },
    privacyConsent: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    verificationToken: { type: String },
    verificationTokenExpires: { type: Date },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    trainerStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    avatar: { type: String },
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
    collection: 'users',
  }
);

UsersSchema.index({ createdAt: -1 });

export const UsersModel = mongoose.model<UsersDocument>('Users', UsersSchema);

// Register aliases so references like ref: 'User', ref: 'Trainer', ref: 'Admin' resolve cleanly in Mongoose populate
if (!mongoose.models['User']) {
  mongoose.model<UsersDocument>('User', UsersSchema);
}
if (!mongoose.models['Trainer']) {
  mongoose.model<UsersDocument>('Trainer', UsersSchema);
}
if (!mongoose.models['Admin']) {
  mongoose.model<UsersDocument>('Admin', UsersSchema);
}

