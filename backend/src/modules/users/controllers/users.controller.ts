import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { usersService } from '../services/users.service';
import { UsersModel, UsersDocument } from '../models/users.model';
import { TrainersModel } from '../../trainers/models/trainers.model';
import { NotificationsModel } from '../../notifications/models/notifications.model';
import { ActivityLogsModel } from '../../activity-logs/models/activity-logs.model';
import { RefreshTokenModel } from '../../auth/models/refresh-token.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { comparePassword, hashPassword } from '../../../utils/password';
import {
  sendTrainerApplicationEmail,
  sendPasswordChangedEmail,
  EmailDeliveryResult,
} from '../../../utils/email';
import { ENV } from '../../../config/env';
import { runBestEffortDbWrite, toDatabaseAppError } from '../../../utils/databaseErrors';

const SENSITIVE_USER_FIELDS = [
  'password',
  'verificationToken',
  'verificationTokenExpires',
  'resetPasswordToken',
  'resetPasswordExpires',
  'loginAttempts',
  'lockUntil',
] as const;

function sanitizeUserRecord(doc: any): Record<string, any> {
  const obj: Record<string, any> = doc?.toObject ? doc.toObject() : { ...doc };
  for (const field of SENSITIVE_USER_FIELDS) {
    delete obj[field];
  }
  return obj;
}

async function revokeSessionsIfRestricted(user: UsersDocument): Promise<void> {
  const status = String(user.status || 'active').trim().toLowerCase();
  const isSuspended = status !== '' && status !== 'active';
  const isUnapprovedTrainer = user.role === 'trainer' && user.trainerStatus !== 'approved';
  if (!isSuspended && !isUnapprovedTrainer) return;

  await runBestEffortDbWrite('user status session revocation', () =>
    RefreshTokenModel.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    ).exec()
  );
}

function normalizeUserUpdatePayload(
  rawBody: Record<string, any>,
  existingMetadata: Record<string, any> = {}
): { cleaned: Record<string, any>; mergedMetadata: Record<string, any> } {
  const cleaned: Record<string, any> = {};
  const mergedMetadata: Record<string, any> = {
    ...(existingMetadata && typeof existingMetadata === 'object' ? existingMetadata : {}),
  };

  for (const [key, value] of Object.entries(rawBody || {})) {
    if (key.startsWith('metadata.')) {
      const nestedKey = key.slice('metadata.'.length);
      if (nestedKey) {
        mergedMetadata[nestedKey] = value;
      }
    } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(mergedMetadata, value);
    } else {
      cleaned[key] = value;
    }
  }

  return { cleaned, mergedMetadata };
}

async function isProtectedAdminAccount(user: UsersDocument): Promise<boolean> {
  const email = (user.email || '').toLowerCase().trim();
  if (email && email === ENV.ADMIN_EMAIL.toLowerCase().trim()) {
    return true;
  }
  if (user.role === 'admin') {
    const adminCount = await UsersModel.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      return true;
    }
  }
  return false;
}

async function syncTrainerDossierRecord(user: UsersDocument, metadata: Record<string, any>) {
  const trainerStatus = user.trainerStatus || 'pending';
  const mappedStatus =
    trainerStatus === 'approved' ? 'active' : trainerStatus === 'rejected' ? 'rejected' : 'pending';
  const fullName = user.fullName || user.name || 'Coach';
  const userIdStr = user._id.toString();

  await TrainersModel.findOneAndUpdate(
    {
      $or: [{ userId: user._id }, { trainerId: user._id }],
    } as Record<string, any>,
    {
      $set: {
        userId: userIdStr,
        trainerId: userIdStr,
        name: fullName,
        title: user.title || metadata.specialty || 'Certified Personal Trainer',
        description: user.description || metadata.bio || '',
        status: mappedStatus,
        metadata: {
          ...metadata,
          email: user.email,
          trainerStatus,
        },
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
}

export class UsersController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      if (req.query.role && req.query.role !== 'all') query.role = req.query.role;
      if (req.query.trainerId) query.trainerId = req.query.trainerId;
      if (req.query.status && req.query.status !== 'all') query.status = req.query.status;
      if (req.query.trainerStatus && req.query.trainerStatus !== 'all') {
        query.trainerStatus = req.query.trainerStatus;
      }

      // Role-based caller scoping to prevent unauthorized directory enumeration or IDOR
      if (!req.user) {
        query.role = 'trainer';
        query.trainerStatus = 'approved';
        query.status = 'active';
      } else if (req.user.role === 'user') {
        if (query.role === 'trainer') {
          query.trainerStatus = 'approved';
          query.status = 'active';
        } else {
          query._id = req.user.userId;
        }
      } else if (req.user.role === 'trainer') {
        if (query.role === 'trainer') {
          query.trainerStatus = 'approved';
          query.status = 'active';
        } else {
          query.role = 'user';
          query.trainerId = req.user.userId;
        }
      }
      if (req.query.search) {
        query.$or = [
          { fullName: { $regex: String(req.query.search), $options: 'i' } },
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { email: { $regex: String(req.query.search), $options: 'i' } },
        ];
      }
      const data = await usersService.findAll(query, { skip, limit });
      const sanitized = data.map((u) => sanitizeUserRecord(u));
      sendSuccess(res, sanitized, 'Users records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await usersService.findById(id);

      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      if (req.user.role !== 'admin' && req.user.userId !== id) {
        const isPublicApprovedTrainer =
          data.role === 'trainer' && data.trainerStatus === 'approved' && data.status === 'active';
        const isAssignedClient =
          req.user.role === 'trainer' &&
          data.role === 'user' &&
          data.trainerId &&
          data.trainerId.toString() === req.user.userId;
        if (!isPublicApprovedTrainer && !isAssignedClient) {
          throw new AppError('Forbidden: You do not have permission to view this user profile', 403);
        }
      }

      const obj = sanitizeUserRecord(data);
      sendSuccess(res, obj, 'Users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { cleaned, mergedMetadata } = normalizeUserUpdatePayload(req.body);
      const payload: Record<string, any> = {
        ...cleaned,
        ...(Object.keys(mergedMetadata).length > 0 ? { metadata: mergedMetadata } : {}),
      };

      if (payload.email) {
        payload.email = String(payload.email).toLowerCase().trim();
        const duplicate = await UsersModel.findOne({ email: payload.email });
        if (duplicate) {
          throw new AppError('An account with this email address already exists.', 409);
        }
      }

      if (payload.password) {
        payload.password = await hashPassword(String(payload.password));
      } else {
        payload.password = await hashPassword('DefaultPass123!');
      }
      if (payload.fullName && !payload.name) {
        payload.name = payload.fullName;
      }

      // Single authorized administrator policy: block provisioning a second admin account
      if (payload.role === 'admin') {
        const existingAdmin = await UsersModel.exists({ role: 'admin' });
        if (existingAdmin) {
          throw new AppError(
            'Single administrator policy: only one authorized administrator account is permitted.',
            403
          );
        }
      }

      // If provisioned as a trainer without explicit accreditation approval, start in pending unless admin explicitly passes approved during trainer provisioning
      if (payload.role === 'trainer') {
        if (!payload.trainerStatus) {
          payload.trainerStatus = 'pending';
        }
        if (!payload.status) {
          payload.status = payload.trainerStatus === 'approved' ? 'active' : 'pending';
        }
      }

      const data = await usersService.create(payload);

      if (data.role === 'trainer') {
        await syncTrainerDossierRecord(data, (data.metadata as Record<string, any>) || {});
      }

      await runBestEffortDbWrite('user-created activity log', () =>
        ActivityLogsModel.create({
          name: 'User Account Created',
          title: `Created account for ${data.fullName || data.name || data.email}`,
          description: `Role: ${data.role || 'user'} | Status: ${data.status || 'active'}`,
          status: 'active',
          userId: data._id.toString(),
          metadata: {
            module: data.role === 'trainer' ? 'Trainers' : 'Users',
            action: 'USER_CREATED',
            targetUserId: data._id.toString(),
            role: data.role,
          },
        })
      );

      const obj = sanitizeUserRecord(data);
      sendSuccess(res, obj, 'Users created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;

      // Ownership enforcement
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      if (req.user.role !== 'admin' && req.user.userId !== id) {
        throw new AppError('Forbidden: You can only update your own user record', 403);
      }

      const existingUser = await UsersModel.findById(id);
      if (!existingUser) {
        throw new AppError('Users record not found to update', 404);
      }

      const { cleaned: updateData, mergedMetadata } = normalizeUserUpdatePayload(
        req.body,
        (existingUser.metadata as Record<string, any>) || {}
      );

      // Non-admin callers cannot modify privilege, assignment, verification, lockout, or accreditation fields
      if (req.user.role !== 'admin') {
        delete updateData.role;
        delete updateData.trainerStatus;
        delete updateData.status;
        delete updateData.trainerId;
        delete updateData.userId;
        delete updateData.adminId;
        delete updateData.isEmailVerified;
        delete updateData.loginAttempts;
        delete updateData.lockUntil;
        delete updateData.verificationToken;
        delete updateData.verificationTokenExpires;
        delete updateData.resetPasswordToken;
        delete updateData.resetPasswordExpires;
      }

      // Admin account governance protection
      const protectedAdmin = await isProtectedAdminAccount(existingUser);
      if (protectedAdmin) {
        if (updateData.role && updateData.role !== 'admin') {
          throw new AppError(
            'Cannot revoke administrator role from the provisioned or last remaining administrator account.',
            400
          );
        }
        if (updateData.status && updateData.status !== 'active') {
          throw new AppError(
            'Cannot suspend or deactivate the provisioned or last remaining administrator account.',
            400
          );
        }
      }

      // A raw `password` field must never be written directly from a PATCH body.
      // Passwords only change through the verified oldPassword/newPassword path.
      delete updateData.password;
      const hasOldPassword = Boolean(updateData.oldPassword);
      const hasNewPassword = Boolean(updateData.newPassword);

      let passwordChanged = false;
      if (hasOldPassword !== hasNewPassword) {
        throw new AppError(
          'Both current password and new password are required to change the password.',
          400
        );
      }
      if (hasOldPassword && hasNewPassword) {
        if (!existingUser.password) {
          throw new AppError('User account not found or cannot change password', 404);
        }
        const matches = await comparePassword(String(updateData.oldPassword), existingUser.password);
        if (!matches) {
          throw new AppError('Current password does not match.', 400);
        }
        updateData.password = await hashPassword(String(updateData.newPassword));
        passwordChanged = true;
      }
      delete updateData.oldPassword;
      delete updateData.newPassword;

      if (updateData.fullName && !updateData.name) {
        updateData.name = updateData.fullName;
      } else if (updateData.name && !updateData.fullName) {
        updateData.fullName = updateData.name;
      }

      // Single authorized administrator policy: block promoting another account to admin
      if (updateData.role === 'admin' && existingUser.role !== 'admin') {
        const existingAdmin = await UsersModel.exists({
          role: 'admin',
          _id: { $ne: existingUser._id },
        });
        if (existingAdmin) {
          throw new AppError(
            'Single administrator policy: cannot promote another account to administrator.',
            403
          );
        }
      }

      // Enforce trainer provisioning & approval workflow when assigning role='trainer'
      const transitioningToTrainer =
        updateData.role === 'trainer' && existingUser.role !== 'trainer';
      if (transitioningToTrainer) {
        updateData.trainerStatus = 'pending';
        if (!updateData.status || updateData.status === 'active') {
          updateData.status = 'pending';
        }
        mergedMetadata.roleAssignedPendingReviewAt = new Date().toISOString();
      }

      if (Object.keys(mergedMetadata).length > 0) {
        updateData.metadata = mergedMetadata;
      }

      const previousTrainerStatus = existingUser.trainerStatus;
      const data = await usersService.update(id, updateData);
      await revokeSessionsIfRestricted(data);

      // Synchronize TrainersModel & trigger notifications/emails if relevant
      const effectiveRole = data.role as string | undefined;
      let emailNotification: EmailDeliveryResult | undefined;
      let passwordEmailNotification: EmailDeliveryResult | undefined;

      if (passwordChanged) {
        const notifyEmail = existingUser.email || data.email;
        if (notifyEmail) {
          passwordEmailNotification = await sendPasswordChangedEmail(
            notifyEmail,
            existingUser.fullName || existingUser.name || data.fullName || data.name || 'there'
          );
        }
      }

      if (effectiveRole === 'trainer') {
        await syncTrainerDossierRecord(data, (data.metadata as Record<string, any>) || {});
      } else if (existingUser.role === 'trainer' && effectiveRole !== 'trainer') {
        await TrainersModel.updateMany(
          { $or: [{ userId: data._id }, { trainerId: data._id }] } as Record<string, any>,
          { $set: { status: 'inactive' } }
        );
      }

      const nextTrainerStatus = data.trainerStatus;
      const trainerStatusChanged =
        nextTrainerStatus && nextTrainerStatus !== previousTrainerStatus;

      if (
        trainerStatusChanged &&
        (nextTrainerStatus === 'approved' || nextTrainerStatus === 'rejected')
      ) {
        const decision = nextTrainerStatus as 'approved' | 'rejected';
        const reason = mergedMetadata.rejectionReason as string | undefined;
        const specialty = data.title || mergedMetadata.specialty;
        const displayName = data.fullName || data.name || 'Coach';

        emailNotification = await sendTrainerApplicationEmail(data.email || '', {
          name: displayName,
          decision,
          reason,
          specialty,
        });

        await runBestEffortDbWrite('trainer accreditation notification', () =>
          NotificationsModel.create({
            userId: data._id.toString(),
            trainerId: data._id.toString(),
            name:
              decision === 'approved'
                ? 'Trainer Accreditation Approved'
                : 'Trainer Accreditation Update',
            title:
              decision === 'approved'
                ? 'Your trainer accreditation is now approved'
                : 'Your trainer application was not approved',
            description:
              decision === 'approved'
                ? 'Congratulations! You can now sign in to the Trainer Portal and manage client coaching programs.'
                : reason
                ? `Your trainer application was rejected. Reason: ${reason}`
                : 'Your trainer application was rejected after review.',
            status: 'unread',
            metadata: {
              category: 'trainer_accreditation',
              decision,
              emailSent: emailNotification?.sent,
            },
          })
        );

        await runBestEffortDbWrite('trainer accreditation activity log', () =>
          ActivityLogsModel.create({
            name: `Trainer ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
            title: `${displayName} accreditation set to ${decision}`,
            description: reason ? `Notes: ${reason}` : `Trainer email: ${data.email}`,
            status: 'active',
            userId: req.user?.userId,
            trainerId: data._id.toString(),
            metadata: {
              module: 'Trainers',
              action: `TRAINER_${decision.toUpperCase()}`,
              emailSent: emailNotification?.sent,
            },
          })
        );
      } else if (transitioningToTrainer) {
        await runBestEffortDbWrite('pending trainer notification', () =>
          NotificationsModel.create({
            userId: data._id.toString(),
            name: 'Trainer Role Pending Accreditation',
            title: 'Your account has been queued for trainer accreditation',
            description:
              'An administrator assigned the Trainer role to your account. Accredited Trainer Portal access requires accreditation approval.',
            status: 'unread',
            metadata: { category: 'trainer_accreditation', decision: 'pending' },
          })
        );
      }

      const obj: Record<string, any> = sanitizeUserRecord(data);
      if (emailNotification) {
        obj.emailNotification = emailNotification;
      }
      if (passwordEmailNotification) {
        obj.passwordEmailNotification = passwordEmailNotification;
      }
      sendSuccess(res, obj, 'Users updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async uploadAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      if (req.user.role !== 'admin' && req.user.userId !== id) {
        throw new AppError('Forbidden: You can only update your own avatar', 403);
      }
      if (!req.file) {
        throw new AppError('Please provide an image file named avatar.', 400);
      }

      const avatarUrl = `/uploads/${req.file.filename}`;
      const data = await usersService.update(id, { avatar: avatarUrl });
      const obj = sanitizeUserRecord(data);
      sendSuccess(res, obj, 'Avatar uploaded successfully');
    } catch (error) {
      next(error);
    }
  }

  async accreditTrainer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const action = String(req.body?.action || '').toLowerCase();
      const reason = req.body?.reason ? String(req.body.reason).trim() : undefined;

      if (!['approve', 'reject', 'revoke'].includes(action)) {
        throw new AppError('Invalid accreditation action. Use approve, reject, or revoke.', 400);
      }

      const existingUser = await UsersModel.findById(id);
      if (!existingUser) {
        throw new AppError('Trainer candidate user not found', 404);
      }

      const targetTrainerStatus =
        action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'pending';
      const targetAccountStatus =
        action === 'approve' ? 'active' : action === 'reject' ? 'rejected' : 'pending';

      const mergedMetadata: Record<string, any> = {
        ...((existingUser.metadata as Record<string, any>) || {}),
        lastAccreditationActionAt: new Date().toISOString(),
        lastAccreditationAction: action,
      };

      if (action === 'approve') {
        delete mergedMetadata.rejectionReason;
        mergedMetadata.verifiedAt = new Date().toISOString();
      } else if (reason) {
        mergedMetadata.rejectionReason = reason;
      }

      const updated = await usersService.update(id, {
        role: 'trainer',
        trainerStatus: targetTrainerStatus,
        status: targetAccountStatus,
        metadata: mergedMetadata,
      });

      await revokeSessionsIfRestricted(updated);
      await syncTrainerDossierRecord(updated, mergedMetadata);

      const decision =
        action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'revoked';
      const displayName = updated.fullName || updated.name || 'Coach';

      const emailNotification = await sendTrainerApplicationEmail(updated.email || '', {
        name: displayName,
        decision,
        reason,
        specialty: updated.title || mergedMetadata.specialty,
      });

      await runBestEffortDbWrite('trainer accreditation decision notification', () =>
        NotificationsModel.create({
          userId: updated._id.toString(),
          trainerId: updated._id.toString(),
          name:
            decision === 'approved'
              ? 'Trainer Accreditation Approved'
              : decision === 'revoked'
              ? 'Trainer Accreditation Revoked'
              : 'Trainer Application Rejected',
          title:
            decision === 'approved'
              ? 'Your trainer accreditation is approved'
              : decision === 'revoked'
              ? 'Your trainer accreditation has been revoked'
              : 'Your trainer application was rejected',
          description:
            decision === 'approved'
              ? 'You now hold active accreditation and can access the Trainer Portal.'
              : reason || 'Please review your credentials and contact administration.',
          status: 'unread',
          metadata: {
            category: 'trainer_accreditation',
            decision,
            emailSent: emailNotification.sent,
          },
        })
      );

      await runBestEffortDbWrite('trainer accreditation decision activity log', () =>
        ActivityLogsModel.create({
          name: `Trainer Accreditation ${decision}`,
          title: `${displayName} (${updated.email}) accreditation updated to ${targetTrainerStatus}`,
          description: reason || `Admin action: ${action}`,
          status: 'active',
          userId: req.user?.userId,
          trainerId: updated._id.toString(),
          metadata: {
            module: 'Trainers',
            action: `TRAINER_${decision.toUpperCase()}`,
            emailSent: emailNotification.sent,
          },
        })
      );

      const obj: Record<string, any> = sanitizeUserRecord(updated);
      obj.emailNotification = emailNotification;

      sendSuccess(res, obj, `Trainer accreditation ${decision} successfully`);
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;

      // Ownership enforcement
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      if (req.user.role !== 'admin' && req.user.userId !== id) {
        throw new AppError('Forbidden: You can only delete your own account', 403);
      }

      const existingUser = await UsersModel.findById(id);
      if (!existingUser) {
        throw new AppError('Users record not found to delete', 404);
      }

      const protectedAdmin = await isProtectedAdminAccount(existingUser);
      if (protectedAdmin) {
        throw new AppError(
          'Cannot delete the provisioned or last remaining administrator account.',
          400
        );
      }

      try {
        await RefreshTokenModel.updateMany(
          { userId: existingUser._id, revokedAt: null },
          { $set: { revokedAt: new Date() } }
        );
      } catch (error) {
        throw toDatabaseAppError(
          error,
          'user deletion session revocation',
          'Unable to revoke the deleted user sessions. Please try again.',
          'SESSION_REVOCATION_FAILED'
        );
      }

      const data = await usersService.remove(id);

      if (existingUser.role === 'trainer') {
        try {
          await TrainersModel.deleteMany({
            $or: [{ userId: existingUser._id }, { trainerId: existingUser._id }],
          } as Record<string, any>);
        } catch (error) {
          throw toDatabaseAppError(
            error,
            'trainer dossier cleanup',
            'User account was removed but trainer dossier cleanup failed.',
            'USER_DELETE_CLEANUP_FAILED'
          );
        }
      }

      await runBestEffortDbWrite('user deletion activity log', () =>
        ActivityLogsModel.create({
          name: 'User Account Deleted',
          title: `Removed account ${existingUser.email || existingUser.fullName || id}`,
          description: `Previous role: ${existingUser.role}`,
          status: 'active',
          metadata: {
            module: 'Users',
            action: 'USER_DELETED',
            deletedUserId: id,
          },
        })
      );

      sendSuccess(res, data, 'Users deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const usersController = new UsersController();
