import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { hashPassword } from '../../src/utils/password';
import { seedAdminUser } from '../../src/database/seedAdmin';
import { mailTransporter } from '../../src/config/email';

jest.mock('../../src/config/email', () => ({
  mailTransporter: {
    sendMail: jest.fn(),
    close: jest.fn(),
  },
}));

jest.setTimeout(30000);

const sendMailMock = mailTransporter.sendMail as jest.Mock;

function extractToken(text: string): string {
  const match = text.match(/token=([a-f0-9]{64})/i);
  if (!match) {
    throw new Error('No token found in mocked email');
  }
  return match[1];
}

describe('Phase 1: Complete Authentication & Authorization Suite', () => {
  const originalSmtpEnv = {
    user: ENV.SMTP_USER,
    password: ENV.SMTP_PASSWORD,
  };

  beforeAll(async () => {
    ENV.SMTP_USER = 'mock-auth-smtp@gmail.com';
    ENV.SMTP_PASSWORD = 'mock-auth-app-password';
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
    }
    // Clean test collection
    await UsersModel.deleteMany({ email: { $regex: /@test\.local$/ } });
    await UsersModel.deleteMany({ email: ENV.ADMIN_EMAIL });
    await seedAdminUser();
  }, 30000);

  beforeEach(() => {
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ messageId: 'mock-auth-message-id' });
  });

  afterAll(async () => {
    ENV.SMTP_USER = originalSmtpEnv.user;
    ENV.SMTP_PASSWORD = originalSmtpEnv.password;
    await UsersModel.deleteMany({ email: { $regex: /@test\.local$/ } });
    await mongoose.disconnect();
  });

  const testUser = {
    fullName: 'Jane Doe',
    email: 'jane.doe@test.local',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    gender: 'female' as const,
    dateOfBirth: '1995-06-15',
    height: 168,
    weight: 62,
    fitnessLevel: 'intermediate' as const,
    fitnessGoals: ['strength_training', 'endurance'],
    termsConsent: true,
    privacyConsent: true,
  };

  describe('1. User Registration Flow', () => {
    it('should successfully register a new user with complete profile data', async () => {
      const res = await request(app).post('/api/v1/auth/register').send(testUser);
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email);
      expect(res.body.data.user.role).toBe('user');
      expect(res.body.data.user.fitnessLevel).toBe('intermediate');
      expect(res.body.data.user.isEmailVerified).toBe(false);
      expect(res.body.data.requiresEmailVerification).toBe(true);
      expect(res.body.data.tokens).toBeUndefined();
    });

    it('should reject registration with duplicate email (409 Conflict)', async () => {
      const res = await request(app).post('/api/v1/auth/register').send(testUser);
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already registered/i);
    });

    it('should reject registration with mismatched passwords (400)', async () => {
      const invalid = { ...testUser, email: 'mismatch@test.local', confirmPassword: 'DifferentPassword123!' };
      const res = await request(app).post('/api/v1/auth/register').send(invalid);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject registration without terms consent (400)', async () => {
      const invalid = { ...testUser, email: 'noterms@test.local', termsConsent: false };
      const res = await request(app).post('/api/v1/auth/register').send(invalid);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('2. User Login Flow & Security Lockout', () => {
    it('should reject login for an unverified account until the email is verified (403)', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: testUser.email,
        password: testUser.password,
      });
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
    });

    it('should reject login with wrong password (401)', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: testUser.email,
        password: 'WrongPassword123!',
      });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should temporarily lock account after 5 consecutive failed attempts (423)', async () => {
      // Create user for lockout test
      const lockoutUserEmail = 'lockout@test.local';
      await UsersModel.create({
        fullName: 'Lockout Test',
        email: lockoutUserEmail,
        password: await hashPassword('Password123!'),
        role: 'user',
        termsConsent: true,
        privacyConsent: true,
      });

      for (let i = 0; i < 4; i++) {
        await request(app).post('/api/v1/auth/login').send({
          email: lockoutUserEmail,
          password: 'WrongPassword123!',
        });
      }

      // 5th attempt triggers lockout
      const fifth = await request(app).post('/api/v1/auth/login').send({
        email: lockoutUserEmail,
        password: 'WrongPassword123!',
      });
      expect(fifth.status).toBe(401);

      // 6th attempt should now be locked (423)
      const lockedRes = await request(app).post('/api/v1/auth/login').send({
        email: lockoutUserEmail,
        password: 'WrongPassword123!',
      });
      expect(lockedRes.status).toBe(423);
      expect(lockedRes.body.message).toMatch(/temporarily locked/i);
    });
  });

  describe('3. Admin Authentication & Single Provisioned Account', () => {
    it('should login as admin using provisioned credentials', async () => {
      const res = await request(app).post('/api/v1/auth/admin/login').send({
        email: ENV.ADMIN_EMAIL,
        password: ENV.ADMIN_PASSWORD,
      });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('admin');
    });

    it('should prevent non-admin accounts from using admin login', async () => {
      const res = await request(app).post('/api/v1/auth/admin/login').send({
        email: testUser.email,
        password: testUser.password,
      });
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/administrative credentials/i);
    });
  });

  describe('4. Trainer Authentication & Status Verification', () => {
    const trainerApprovedEmail = 'trainer.approved@test.local';
    const trainerPendingEmail = 'trainer.pending@test.local';
    const trainerRejectedEmail = 'trainer.rejected@test.local';

    beforeAll(async () => {
      const pass = await hashPassword('Trainer123!');
      await UsersModel.create([
        {
          fullName: 'Approved Trainer',
          email: trainerApprovedEmail,
          password: pass,
          role: 'trainer',
          trainerStatus: 'approved',
          termsConsent: true,
          privacyConsent: true,
        },
        {
          fullName: 'Pending Trainer',
          email: trainerPendingEmail,
          password: pass,
          role: 'trainer',
          trainerStatus: 'pending',
          termsConsent: true,
          privacyConsent: true,
        },
        {
          fullName: 'Rejected Trainer',
          email: trainerRejectedEmail,
          password: pass,
          role: 'trainer',
          trainerStatus: 'rejected',
          termsConsent: true,
          privacyConsent: true,
        },
      ]);
    });

    it('should authenticate approved trainer successfully', async () => {
      const res = await request(app).post('/api/v1/auth/trainer/login').send({
        email: trainerApprovedEmail,
        password: 'Trainer123!',
      });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('trainer');
    });

    it('should block pending trainer with explicit review message (403)', async () => {
      const res = await request(app).post('/api/v1/auth/trainer/login').send({
        email: trainerPendingEmail,
        password: 'Trainer123!',
      });
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/pending administrator/i);
    });

    it('should block rejected trainer with explicit rejection message (403)', async () => {
      const res = await request(app).post('/api/v1/auth/trainer/login').send({
        email: trainerRejectedEmail,
        password: 'Trainer123!',
      });
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/rejected by the administration/i);
    });
  });

  describe('5. Password Reset & Verification Flows', () => {
    it('should issue a hashed password reset token and reset the password', async () => {
      sendMailMock.mockClear();
      const res = await request(app).post('/api/v1/auth/forgot-password').send({
        email: testUser.email,
      });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.resetToken).toBeUndefined();

      const mail = sendMailMock.mock.calls[0][0];
      const rawToken = extractToken(mail.html);

      const user = await UsersModel.findOne({ email: testUser.email });
      expect(user?.resetPasswordToken).toBeDefined();
      expect(user?.resetPasswordToken).not.toBe(rawToken);

      // The stored digest must not be accepted as a usable link.
      const storedDigestAttempt = await request(app).post('/api/v1/auth/reset-password').send({
        token: user!.resetPasswordToken,
        newPassword: 'DigestPassword123!',
        confirmPassword: 'DigestPassword123!',
      });
      expect(storedDigestAttempt.status).toBe(400);

      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        token: rawToken,
        newPassword: 'NewPassword123!',
        confirmPassword: 'NewPassword123!',
      });
      expect(resetRes.status).toBe(200);

      const reuse = await request(app).post('/api/v1/auth/reset-password').send({
        token: rawToken,
        newPassword: 'ReusePassword123!',
        confirmPassword: 'ReusePassword123!',
      });
      expect(reuse.status).toBe(400);

      // Password was updated, but the account still requires verification.
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: testUser.email,
        password: 'NewPassword123!',
      });
      expect(loginRes.status).toBe(403);
      expect(loginRes.body.code).toBe('EMAIL_NOT_VERIFIED');
    });

    it('should verify email with a hashed token and reject replay', async () => {
      sendMailMock.mockClear();
      await request(app).post('/api/v1/auth/resend-verification').send({
        email: testUser.email,
      });

      const mail = sendMailMock.mock.calls[0][0];
      const rawToken = extractToken(mail.html);

      const user = await UsersModel.findOne({ email: testUser.email });
      expect(user?.verificationToken).toBeDefined();
      expect(user?.verificationToken).not.toBe(rawToken);

      const storedDigestAttempt = await request(app).get(
        `/api/v1/auth/verify-email/${user!.verificationToken}`
      );
      expect(storedDigestAttempt.status).toBe(400);

      const verifyRes = await request(app).get(`/api/v1/auth/verify-email/${rawToken}`);
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.user.isEmailVerified).toBe(true);

      const replay = await request(app).get(`/api/v1/auth/verify-email/${rawToken}`);
      expect(replay.status).toBe(400);
    });
  });

  describe('6. Role-Based Route Protection & Session Me', () => {
    let userToken = '';
    let adminToken = '';

    beforeAll(async () => {
      const userRes = await request(app).post('/api/v1/auth/login').send({
        email: testUser.email,
        password: 'NewPassword123!',
      });
      if (userRes.body?.data?.tokens) {
        userToken = userRes.body.data.tokens.accessToken;
      }

      const adminRes = await request(app).post('/api/v1/auth/admin/login').send({
        email: ENV.ADMIN_EMAIL,
        password: ENV.ADMIN_PASSWORD,
      });
      if (adminRes.body?.data?.tokens) {
        adminToken = adminRes.body.data.tokens.accessToken;
      }
    }, 30000);

    it('GET /api/v1/auth/me should return current user with valid Bearer token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(testUser.email);
    });

    it('GET /api/v1/auth/me should reject request without token (401)', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });

    it('should reject unauthenticated access to admin endpoints (401)', async () => {
      const res = await request(app).get('/api/v1/admins');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject non-admin users from accessing admin routes (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/admins')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Forbidden/i);
    });

    it('should allow authorized admin to access admin routes (200 OK)', async () => {
      const res = await request(app)
        .get('/api/v1/admins')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should enforce exactly one admin policy and reject creating second admin (403)', async () => {
      const res = await request(app)
        .post('/api/v1/admins')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Second Admin' });
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/exactly one authorized administrator/i);
    });

    it('should never write a raw password passed directly to PATCH /users/:id', async () => {
      const me = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${userToken}`);
      const userId = me.body.data.id;

      const res = await request(app)
        .patch(`/api/v1/users/${userId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ password: 'RawPlaintext123!' });
      expect(res.status).toBe(200);

      const stored = await UsersModel.findById(userId);
      expect(stored?.password).not.toBe('RawPlaintext123!');
      expect(stored?.password).toMatch(/^\$2[aby]\$/);

      const login = await request(app).post('/api/v1/auth/login').send({
        email: testUser.email,
        password: 'RawPlaintext123!',
      });
      expect(login.status).toBe(401);
    });

    it('should require both current and new password for a password change', async () => {
      const me = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${userToken}`);
      const userId = me.body.data.id;

      const res = await request(app)
        .patch(`/api/v1/users/${userId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ newPassword: 'OnlyNewPassword123!' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/both current password and new password/i);
    });

    it('POST /api/v1/auth/logout should return 200 success', async () => {
      const res = await request(app).post('/api/v1/auth/logout');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toMatch(/logged out successfully/i);
    });

    it('should rotate refresh tokens and reject reuse of a rotated token', async () => {
      const login = await request(app).post('/api/v1/auth/login').send({
        email: testUser.email,
        password: 'NewPassword123!',
      });
      expect(login.status).toBe(200);

      const firstRefreshToken = login.body.data.tokens.refreshToken;
      expect(firstRefreshToken).toBeDefined();

      const refreshed = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: firstRefreshToken });
      expect(refreshed.status).toBe(200);
      expect(refreshed.body.data.tokens.accessToken).toBeDefined();
      expect(refreshed.body.data.tokens.refreshToken).toBeDefined();
      expect(refreshed.body.data.tokens.refreshToken).not.toBe(firstRefreshToken);

      const reuse = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: firstRefreshToken });
      expect(reuse.status).toBe(401);
      expect(reuse.body.code).toBe('REFRESH_TOKEN_REUSED');

      // Reuse detection revokes the whole session family.
      const afterReuse = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: refreshed.body.data.tokens.refreshToken });
      expect(afterReuse.status).toBe(401);
    });

    it('should revoke the refresh token on logout', async () => {
      const login = await request(app).post('/api/v1/auth/login').send({
        email: testUser.email,
        password: 'NewPassword123!',
      });
      expect(login.status).toBe(200);
      const refreshToken = login.body.data.tokens.refreshToken;

      const logout = await request(app).post('/api/v1/auth/logout').send({ refreshToken });
      expect(logout.status).toBe(200);

      const replay = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken });
      expect(replay.status).toBe(401);
    });

    it('POST /api/v1/auth/resend-verification should return 200 with notification', async () => {
      const res = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ email: testUser.email });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
