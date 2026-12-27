import crypto from 'crypto';
import { UsersModel, UsersDocument } from '../../users/models/users.model';
import { TrainersModel } from '../../trainers/models/trainers.model';
import { ActivityLogsModel } from '../../activity-logs/models/activity-logs.model';
import { hashPassword, comparePassword } from '../../../utils/password';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getTokenExpiry,
} from '../../../utils/token';
import { AppError } from '../../../shared/errors/AppError';
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendPasswordResetConfirmationEmail,
  EmailDeliveryResult,
} from '../../../utils/email';
import { JwtPayload, RefreshTokenPayload } from '../../../types/common.types';
import { RefreshTokenModel } from '../models/refresh-token.model';
import { runBestEffortDbWrite, toDatabaseAppError } from '../../../utils/databaseErrors';

type TokenContext = { ip?: string; userAgent?: string };
type IssuedTokens = { accessToken: string; refreshToken: string };
type AuthResult = { user: any; tokens: IssuedTokens };

export class AuthService {
  // Reset and verification tokens are stored as SHA-256 digests so a database
  // read cannot be replayed as a valid link. Refresh tokens use the same
  // digest-only persistence model.
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private assertAccountIsActive(user: UsersDocument): void {
    const status = String(user.status || 'active').trim().toLowerCase();
    if (status === '' || status === 'active') {
      return;
    }

    const messages: Record<string, string> = {
      suspended: 'Your account has been suspended. Please contact support for assistance.',
      inactive: 'Your account is inactive. Please contact support to reactivate it.',
      disabled: 'Your account has been disabled. Please contact support for assistance.',
      pending: 'Your account is pending approval. Please wait for an administrator to review it.',
      rejected: 'Your account application was rejected. Please contact support for more information.',
    };

    throw new AppError(
      messages[status] || `Your account is not active (status: ${status}).`,
      403,
      true,
      'ACCOUNT_NOT_ACTIVE'
    );
  }

  private assertEmailVerified(user: UsersDocument): void {
    if (user.role === 'user' && !user.isEmailVerified) {
      throw new AppError(
        'Your email address has not been verified. Please check your inbox and verify your email before signing in.',
        403,
        true,
        'EMAIL_NOT_VERIFIED'
      );
    }
  }

  private async revokeAllUserSessions(userId: string): Promise<void> {
    try {
      await RefreshTokenModel.updateMany(
        { userId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    } catch (error) {
      throw toDatabaseAppError(
        error,
        'session revocation',
        'Unable to revoke active sessions. Please try again.',
        'SESSION_REVOCATION_FAILED'
      );
    }
  }

  private async persistSession(
    user: UsersDocument,
    jti: string,
    refreshToken: string,
    context?: TokenContext
  ): Promise<void> {
    const expiresAtMs = getTokenExpiry(refreshToken);
    if (!expiresAtMs) {
      throw new AppError('Failed to determine refresh token expiry', 500);
    }

    await RefreshTokenModel.create({
      userId: user._id,
      jti,
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(expiresAtMs),
      ip: context?.ip,
      userAgent: context?.userAgent ? context.userAgent.slice(0, 512) : undefined,
    });
  }

  private async issueSession(
    user: UsersDocument,
    context?: TokenContext,
    jti: string = crypto.randomUUID()
  ): Promise<IssuedTokens> {
    const basePayload: JwtPayload = {
      userId: user._id.toString(),
      email: user.email!,
      role: user.role as any,
      isEmailVerified: Boolean(user.isEmailVerified),
    };

    const accessToken = generateAccessToken(basePayload);
    const refreshToken = generateRefreshToken({ ...basePayload, jti });
    await this.persistSession(user, jti, refreshToken, context);

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: UsersDocument) {
    return {
      id: user._id.toString(),
      name: user.name || user.fullName,
      fullName: user.fullName || user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      title: user.title,
      description: user.description,
      gender: user.gender,
      dateOfBirth: user.dateOfBirth,
      height: user.height,
      weight: user.weight,
      fitnessLevel: user.fitnessLevel,
      fitnessGoals: user.fitnessGoals,
      isEmailVerified: user.isEmailVerified,
      trainerStatus: user.trainerStatus,
      avatar: user.avatar,
      metadata: user.metadata,
      createdAt: user.createdAt,
    };
  }

  async trainerRegister(data: any): Promise<{ user: any; trainerProfile: any; pendingReview: boolean; message: string; emailNotification: EmailDeliveryResult }> {
    const normalizedEmail = data.email.toLowerCase().trim();
    const existing = await UsersModel.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('Email address is already registered. Please log in or use another email.', 409);
    }

    const hashedPassword = await hashPassword(data.password);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenHash = this.hashToken(verificationToken);
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const fullName = data.fullName.trim();
    const specialty = String(data.specialty || data.title || 'Certified Fitness Coach').trim();
    const bio = String(data.bio || data.description || '').trim();
    const yearsExperience = Number(data.yearsExperience || 0);
    const certifications = String(data.certifications || '').trim();
    const metadata = {
      specialty,
      yearsExperience,
      certifications,
      bio,
      hourlyRate: typeof data.hourlyRate === 'number' ? data.hourlyRate : undefined,
      appliedAt: new Date().toISOString(),
    };

    const user = await UsersModel.create({
      fullName,
      name: fullName,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'trainer',
      trainerStatus: 'pending',
      status: 'pending',
      title: specialty,
      description: bio,
      termsConsent: data.termsConsent,
      privacyConsent: data.privacyConsent,
      isEmailVerified: false,
      verificationToken: verificationTokenHash,
      verificationTokenExpires,
      loginAttempts: 0,
      metadata,
    });

    const trainerProfile = await TrainersModel.create({
      userId: user._id.toString(),
      trainerId: user._id.toString(),
      name: fullName,
      title: specialty,
      description: bio,
      status: 'pending',
      metadata: {
        ...metadata,
        email: normalizedEmail,
        trainerStatus: 'pending',
      },
    });

    await runBestEffortDbWrite('trainer application activity log', () =>
      ActivityLogsModel.create({
        name: 'Trainer Application Submitted',
        title: `${fullName} applied for trainer accreditation`,
        description: `Specialty: ${specialty} | Credentials: ${certifications}`,
        status: 'active',
        userId: user._id.toString(),
        trainerId: user._id.toString(),
        metadata: {
          module: 'Trainers',
          action: 'TRAINER_APPLICATION_SUBMITTED',
          email: normalizedEmail,
        },
      })
    );

    const emailNotification = await sendVerificationEmail(user.email!, fullName, verificationToken);

    return {
      user: this.sanitizeUser(user),
      trainerProfile,
      pendingReview: true,
      message: 'Your trainer application has been submitted and is pending administrator accreditation review.',
      emailNotification,
    };
  }

  async register(data: any): Promise<{ user: any; requiresEmailVerification: true; emailNotifications: EmailDeliveryResult[] }> {
    const existing = await UsersModel.findOne({ email: data.email.toLowerCase().trim() });
    if (existing) {
      throw new AppError('Email address is already registered. Please log in or use another email.', 409);
    }

    const hashedPassword = await hashPassword(data.password);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenHash = this.hashToken(verificationToken);
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const fullName = data.fullName.trim();

    const user = await UsersModel.create({
      fullName,
      name: fullName,
      email: data.email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'user',
      gender: data.gender,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
      height: data.height,
      weight: data.weight,
      fitnessLevel: data.fitnessLevel,
      fitnessGoals: data.fitnessGoals || [],
      termsConsent: data.termsConsent,
      privacyConsent: data.privacyConsent,
      isEmailVerified: false,
      verificationToken: verificationTokenHash,
      verificationTokenExpires,
      status: 'active',
      loginAttempts: 0,
    });

    // Each message is tied to the actual registration action. Delivery results
    // are returned so the API never claims an email was sent when it was not.
    const emailNotifications = await Promise.all([
      sendWelcomeEmail(user.email!, fullName),
      sendVerificationEmail(user.email!, fullName, verificationToken),
    ]);

    // No tokens are issued here: normal users must verify their email before
    // they can authenticate and access protected application functionality.
    return {
      user: this.sanitizeUser(user),
      requiresEmailVerification: true,
      emailNotifications,
    };
  }

  async login(
    email: string,
    password: string,
    _rememberMe?: boolean,
    context?: TokenContext
  ): Promise<AuthResult> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await UsersModel.findOne({ email: normalizedEmail, role: 'user' });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Check account lockout
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingMinutes = Math.ceil((user.lockUntil.getTime() - Date.now()) / (1000 * 60));
      throw new AppError(
        `Account is temporarily locked due to excessive failed attempts. Please try again in ${remainingMinutes} minute(s).`,
        423
      );
    }

    const isMatch = await comparePassword(password, user.password!);
    if (!isMatch) {
      const attempts = (user.loginAttempts || 0) + 1;
      const updates: any = { loginAttempts: attempts };
      if (attempts >= 5) {
        updates.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 mins lock
      }
      await UsersModel.findByIdAndUpdate(user._id, updates);
      throw new AppError('Invalid email or password', 401);
    }

    this.assertAccountIsActive(user);
    this.assertEmailVerified(user);

    // Reset login attempts on success
    if (user.loginAttempts && user.loginAttempts > 0) {
      await UsersModel.findByIdAndUpdate(user._id, { loginAttempts: 0, lockUntil: null });
    }

    const tokens = await this.issueSession(user, context);

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async trainerLogin(email: string, password: string, context?: TokenContext): Promise<AuthResult> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await UsersModel.findOne({ email: normalizedEmail, role: 'trainer' });

    if (!user) {
      throw new AppError('Invalid trainer credentials or account does not exist', 401);
    }

    // Check account lockout
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingMinutes = Math.ceil((user.lockUntil.getTime() - Date.now()) / (1000 * 60));
      throw new AppError(
        `Trainer account is temporarily locked. Try again in ${remainingMinutes} minute(s).`,
        423
      );
    }

    const isMatch = await comparePassword(password, user.password!);
    if (!isMatch) {
      const attempts = (user.loginAttempts || 0) + 1;
      const updates: any = { loginAttempts: attempts };
      if (attempts >= 5) {
        updates.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      }
      await UsersModel.findByIdAndUpdate(user._id, updates);
      throw new AppError('Invalid trainer credentials', 401);
    }

    // Trainer Status Verification
    if (user.trainerStatus === 'pending' || (!user.trainerStatus && user.status === 'pending')) {
      throw new AppError(
        'Your trainer application is currently pending administrator verification. Please check back later.',
        403
      );
    }

    if (user.trainerStatus === 'rejected') {
      throw new AppError(
        'Your trainer application was rejected by the administration. Please contact support for inquiries.',
        403
      );
    }

    if (user.trainerStatus && user.trainerStatus !== 'approved') {
      throw new AppError(
        'Your trainer account does not currently hold active accreditation.',
        403
      );
    }

    this.assertAccountIsActive(user);

    // Reset lock on success
    if (user.loginAttempts && user.loginAttempts > 0) {
      await UsersModel.findByIdAndUpdate(user._id, { loginAttempts: 0, lockUntil: null });
    }

    const tokens = await this.issueSession(user, context);

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async adminLogin(email: string, password: string, context?: TokenContext): Promise<AuthResult> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await UsersModel.findOne({ email: normalizedEmail, role: 'admin' });

    if (!user) {
      throw new AppError('Invalid administrative credentials', 401);
    }

    // Check account lockout
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingMinutes = Math.ceil((user.lockUntil.getTime() - Date.now()) / (1000 * 60));
      throw new AppError(
        `Admin access temporarily locked. Try again in ${remainingMinutes} minute(s).`,
        423
      );
    }

    const isMatch = await comparePassword(password, user.password!);
    if (!isMatch) {
      const attempts = (user.loginAttempts || 0) + 1;
      const updates: any = { loginAttempts: attempts };
      if (attempts >= 5) {
        updates.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      }
      await UsersModel.findByIdAndUpdate(user._id, updates);
      throw new AppError('Invalid administrative credentials', 401);
    }

    // Reset attempts
    if (user.loginAttempts && user.loginAttempts > 0) {
      await UsersModel.findByIdAndUpdate(user._id, { loginAttempts: 0, lockUntil: null });
    }

    this.assertAccountIsActive(user);

    const tokens = await this.issueSession(user, context);

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async refresh(refreshToken: string, context?: TokenContext): Promise<AuthResult> {
    if (!refreshToken) {
      throw new AppError('Refresh token is required', 400, true, 'REFRESH_TOKEN_REQUIRED');
    }

    let payload: RefreshTokenPayload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError(
        'Your session has expired. Please sign in again.',
        401,
        true,
        'REFRESH_TOKEN_INVALID'
      );
    }

    if (!payload.jti) {
      throw new AppError(
        'Your session is no longer valid. Please sign in again.',
        401,
        true,
        'REFRESH_TOKEN_INVALID'
      );
    }

    const session = await RefreshTokenModel.findOne({ jti: payload.jti });
    if (!session) {
      throw new AppError(
        'Your session is no longer valid. Please sign in again.',
        401,
        true,
        'REFRESH_TOKEN_INVALID'
      );
    }

    if (String(session.userId) !== payload.userId) {
      await this.revokeAllUserSessions(payload.userId);
      throw new AppError(
        'Your session is no longer valid. Please sign in again.',
        401,
        true,
        'REFRESH_TOKEN_INVALID'
      );
    }

    if (session.revokedAt) {
      // A revoked token being presented again indicates possible replay.
      // Invalidate the whole user session family as a precaution.
      await this.revokeAllUserSessions(payload.userId);
      throw new AppError(
        'This session has already been used or revoked. For your security, please sign in again.',
        401,
        true,
        'REFRESH_TOKEN_REUSED'
      );
    }

    if (
      session.tokenHash !== this.hashToken(refreshToken) ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      await this.revokeAllUserSessions(payload.userId);
      throw new AppError(
        'This session has expired or is invalid. Please sign in again.',
        401,
        true,
        'REFRESH_TOKEN_INVALID'
      );
    }

    const user = await UsersModel.findById(payload.userId);
    if (!user) {
      await this.revokeAllUserSessions(payload.userId);
      throw new AppError('User account no longer exists.', 401, true, 'REFRESH_TOKEN_INVALID');
    }

    this.assertAccountIsActive(user);
    this.assertEmailVerified(user);

    const newJti = crypto.randomUUID();

    // Atomic rotation: only the request that successfully claims the old
    // session may create its replacement. Concurrent refreshes lose safely.
    const rotated = await RefreshTokenModel.findOneAndUpdate(
      { _id: session._id, revokedAt: null, tokenHash: session.tokenHash },
      { $set: { revokedAt: new Date(), replacedByJti: newJti } },
      { new: true }
    );

    if (!rotated) {
      throw new AppError(
        'This session was refreshed by another request. Please retry.',
        401,
        true,
        'REFRESH_TOKEN_CONCURRENT'
      );
    }

    const tokens = await this.issueSession(user, context, newJti);

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async logout(refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      let jti: string | undefined;
      try {
        const payload = verifyRefreshToken(refreshToken);
        jti = payload.jti;
      } catch {
        jti = undefined;
      }

      if (jti) {
        try {
          await RefreshTokenModel.updateOne(
            {
              jti,
              tokenHash: this.hashToken(refreshToken),
              revokedAt: null,
            },
            { $set: { revokedAt: new Date() } }
          );
        } catch (error) {
          throw toDatabaseAppError(
            error,
            'logout session revocation',
            'Unable to revoke this session. Please try again.',
            'SESSION_REVOCATION_FAILED'
          );
        }
      }
    }

    return { message: 'Logged out successfully' };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await UsersModel.findOne({ email: normalizedEmail });

    // Identical response for known and unknown addresses prevents account
    // enumeration. The raw token is never returned by the API.
    const genericMessage =
      'If an account exists with that email address, a password reset link has been sent. Check your inbox and spam folder.';

    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await UsersModel.findByIdAndUpdate(user._id, {
        resetPasswordToken: this.hashToken(resetToken),
        resetPasswordExpires,
      });

      await sendPasswordResetEmail(
        user.email!,
        user.fullName || user.name || 'there',
        resetToken
      );
    }

    return { message: genericMessage };
  }

  async resetPassword(
    token: string,
    newPass: string
  ): Promise<{ message: string; emailNotification: EmailDeliveryResult }> {
    const tokenHash = this.hashToken(token);

    // Only the digest is stored, so a database read cannot be replayed as a link.
    const user = await UsersModel.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError('Password reset link is invalid or has expired. Please request a new one.', 400);
    }

    const hashedPassword = await hashPassword(newPass);
    // Clearing the token in the same update makes the link single-use.
    await UsersModel.findByIdAndUpdate(user._id, {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null,
      loginAttempts: 0,
      lockUntil: null,
    });

    // A password reset invalidates every existing refresh session.
    await this.revokeAllUserSessions(user._id.toString());

    const emailNotification = await sendPasswordResetConfirmationEmail(
      user.email!,
      user.fullName || user.name || 'there'
    );

    return {
      message: 'Password has been reset successfully. You may now log in with your new credentials.',
      emailNotification,
    };
  }

  async verifyEmail(token: string): Promise<{ message: string; user?: any }> {
    const tokenHash = this.hashToken(token);

    const user = await UsersModel.findOne({
      verificationToken: tokenHash,
      verificationTokenExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError('Verification link is invalid or has expired.', 400);
    }

    user.isEmailVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    return {
      message: 'Email address successfully verified. Your account is fully active.',
      user: this.sanitizeUser(user),
    };
  }

  async resendVerification(email: string): Promise<{ message: string; emailNotification?: EmailDeliveryResult }> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await UsersModel.findOne({ email: normalizedEmail });

    if (user && !user.isEmailVerified) {
      const verificationToken = crypto.randomBytes(32).toString('hex');
      user.verificationToken = this.hashToken(verificationToken);
      user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await user.save();
      const emailNotification = await sendVerificationEmail(
        user.email!,
        user.fullName || user.name || 'there',
        verificationToken
      );
      return {
        message:
          'If an unverified account exists with that email, please check your inbox. If no message arrives, try again later.',
        emailNotification,
      };
    }

    return {
      message:
        'If an unverified account exists with that email, please check your inbox. If no message arrives, try again later.',
    };
  }

  async getMe(userId: string): Promise<any> {
    const user = await UsersModel.findById(userId);
    if (!user) {
      throw new AppError('User profile not found', 404);
    }
    return this.sanitizeUser(user);
  }

  // Legacy CRUD compatibility
  async findAll(filter: any = {}, options: any = {}) {
    return UsersModel.find(filter, null, options);
  }

  async findById(id: string) {
    return UsersModel.findById(id);
  }

  async create(data: any) {
    return UsersModel.create(data);
  }

  async update(id: string, data: any) {
    return UsersModel.findByIdAndUpdate(id, data, { returnDocument: 'after' });
  }

  async remove(id: string) {
    return UsersModel.findByIdAndDelete(id);
  }
}

export const authService = new AuthService();
