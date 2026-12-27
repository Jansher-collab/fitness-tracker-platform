import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import crypto from 'crypto';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { mailTransporter } from '../../src/config/email';

jest.mock('../../src/config/email', () => ({
  mailTransporter: {
    sendMail: jest.fn(),
    close: jest.fn(),
  },
}));

jest.setTimeout(30000);

const sendMailMock = mailTransporter.sendMail as jest.Mock;
const originalSmtpEnv = {
  user: ENV.SMTP_USER,
  password: ENV.SMTP_PASSWORD,
  host: ENV.SMTP_HOST,
  port: ENV.SMTP_PORT,
  secure: ENV.SMTP_SECURE,
};

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function registrationPayload(email: string) {
  return {
    fullName: 'Email Flow Tester',
    email,
    password: 'Password123!',
    confirmPassword: 'Password123!',
    gender: 'other',
    fitnessLevel: 'beginner',
    fitnessGoals: ['strength_training'],
    termsConsent: true,
    privacyConsent: true,
  };
}

function extractToken(text: string): string {
  const match = text.match(/token=([a-f0-9]{64})/i);
  if (!match) {
    throw new Error('No reset/verification token found in mocked email');
  }
  return match[1];
}

describe('Email workflows with mocked SMTP transport', () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
    }
    // Simulate configured Gmail SMTP without exposing or requiring a real secret.
    ENV.SMTP_USER = 'mock-smtp-user@gmail.com';
    ENV.SMTP_PASSWORD = 'mock-app-password';
    ENV.SMTP_HOST = 'smtp.gmail.com';
    ENV.SMTP_PORT = 587;
    ENV.SMTP_SECURE = false;
    await UsersModel.deleteMany({ email: { $regex: /@emailtest\.local$/ } });
  }, 30000);

  beforeEach(() => {
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ messageId: 'mock-message-id', accepted: ['test'] });
  });

  afterAll(async () => {
    ENV.SMTP_USER = originalSmtpEnv.user;
    ENV.SMTP_PASSWORD = originalSmtpEnv.password;
    ENV.SMTP_HOST = originalSmtpEnv.host;
    ENV.SMTP_PORT = originalSmtpEnv.port;
    ENV.SMTP_SECURE = originalSmtpEnv.secure;
    await UsersModel.deleteMany({ email: { $regex: /@emailtest\.local$/ } });
    await mongoose.disconnect();
  });

  it('sends welcome and verification emails on registration and never returns the raw token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(registrationPayload('welcome@emailtest.local'));

    expect(res.status).toBe(201);
    expect(res.body.data.emailNotifications).toHaveLength(2);
    expect(res.body.data.emailNotifications.every((item: any) => item.sent)).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain('verificationToken');

    expect(sendMailMock).toHaveBeenCalledTimes(2);
    const subjects = sendMailMock.mock.calls.map((call: any[]) => call[0].subject);
    expect(subjects).toContain('Welcome to FitnessTracker');
    expect(subjects).toContain('Verify your FitnessTracker account');

    const verificationCall = sendMailMock.mock.calls.find(
      (call: any[]) => call[0].subject === 'Verify your FitnessTracker account'
    );
    expect(verificationCall[0].to).toBe('welcome@emailtest.local');
    expect(verificationCall[0].html).toContain('Verify Email Address');
    expect(verificationCall[0].text).toContain('Verify Email Address');

    const rawToken = extractToken(verificationCall[0].html);
    const stored = await UsersModel.findOne({ email: 'welcome@emailtest.local' });
    expect(stored!.verificationToken).toBe(hashToken(rawToken));
    expect(stored!.verificationToken).not.toBe(rawToken);
  });

  it('sends a password reset email with a working token stored only as a hash', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send(registrationPayload('forgot@emailtest.local'));

    // Reset flow is independent of verification; mark verified so the
    // post-reset login assertion exercises the password change.
    await UsersModel.updateOne(
      { email: 'forgot@emailtest.local' },
      { isEmailVerified: true }
    );

    sendMailMock.mockClear();
    const res = await request(app).post('/api/v1/auth/forgot-password').send({
      email: 'forgot@emailtest.local',
    });

    expect(res.status).toBe(200);
    expect(res.body.data).not.toHaveProperty('resetToken');
    expect(res.body.message).toMatch(/if an account exists/i);

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mail = sendMailMock.mock.calls[0][0];
    expect(mail.subject).toBe('Reset your FitnessTracker password');
    expect(mail.html).toContain('/reset-password?token=');
    expect(mail.text).toContain('/reset-password?token=');

    const rawToken = extractToken(mail.html);
    const stored = await UsersModel.findOne({ email: 'forgot@emailtest.local' });
    expect(stored!.resetPasswordToken).toBe(hashToken(rawToken));
    expect(stored!.resetPasswordToken).not.toBe(rawToken);
  });

  it('returns the same response for unknown accounts to prevent user enumeration', async () => {
    const known = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'forgot@emailtest.local' });
    const unknown = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'does-not-exist@emailtest.local' });

    expect(unknown.status).toBe(known.status);
    expect(unknown.body.message).toBe(known.body.message);
    expect(unknown.body.data).not.toHaveProperty('resetToken');
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });

  it('resets the password, sends a confirmation email, and rejects a reused token', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send(registrationPayload('reset@emailtest.local'));

    await UsersModel.updateOne(
      { email: 'reset@emailtest.local' },
      { isEmailVerified: true }
    );

    sendMailMock.mockClear();
    await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'reset@emailtest.local' });
    const rawToken = extractToken(sendMailMock.mock.calls[0][0].html);

    sendMailMock.mockClear();
    const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: rawToken,
      newPassword: 'FreshPassword123!',
      confirmPassword: 'FreshPassword123!',
    });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.emailNotification.sent).toBe(true);

    const confirmation = sendMailMock.mock.calls[0][0];
    expect(confirmation.subject).toBe('Your FitnessTracker password was reset');
    expect(confirmation.to).toBe('reset@emailtest.local');
    expect(confirmation.text).toContain('password was reset successfully');

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'reset@emailtest.local',
      password: 'FreshPassword123!',
    });
    expect(login.status).toBe(200);

    const reuse = await request(app).post('/api/v1/auth/reset-password').send({
      token: rawToken,
      newPassword: 'AnotherPassword123!',
      confirmPassword: 'AnotherPassword123!',
    });
    expect(reuse.status).toBe(400);
    expect(reuse.body.message).toMatch(/invalid or has expired/i);
  });

  it('rejects an expired reset token', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send(registrationPayload('expired@emailtest.local'));

    sendMailMock.mockClear();
    await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'expired@emailtest.local' });
    const rawToken = extractToken(sendMailMock.mock.calls[0][0].html);

    await UsersModel.updateOne(
      { email: 'expired@emailtest.local' },
      { resetPasswordExpires: new Date(Date.now() - 60 * 1000) }
    );

    const res = await request(app).post('/api/v1/auth/reset-password').send({
      token: rawToken,
      newPassword: 'ExpiredPassword123!',
      confirmPassword: 'ExpiredPassword123!',
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/invalid or has expired/i);
  });

  it('sends a notification after an authenticated password change', async () => {
    const registered = await request(app)
      .post('/api/v1/auth/register')
      .send(registrationPayload('change@emailtest.local'));
    const userId = registered.body.data.user.id;

    await UsersModel.updateOne(
      { email: 'change@emailtest.local' },
      { isEmailVerified: true }
    );

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'change@emailtest.local',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
    const accessToken = login.body.data.tokens.accessToken;

    sendMailMock.mockClear();
    const res = await request(app)
      .patch(`/api/v1/users/${userId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        oldPassword: 'Password123!',
        newPassword: 'ChangedPassword123!',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.passwordEmailNotification.sent).toBe(true);
    expect(sendMailMock).toHaveBeenCalledTimes(1);
    expect(sendMailMock.mock.calls[0][0].subject).toBe(
      'Your FitnessTracker password was changed'
    );

    const relogin = await request(app).post('/api/v1/auth/login').send({
      email: 'change@emailtest.local',
      password: 'ChangedPassword123!',
    });
    expect(relogin.status).toBe(200);
  });

  it('reports SMTP failure honestly instead of claiming an email was sent', async () => {
    sendMailMock.mockRejectedValue(new Error('Simulated SMTP failure'));

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(registrationPayload('smtp-failure@emailtest.local'));

    expect(res.status).toBe(201);
    expect(res.body.data.emailNotifications).toHaveLength(2);
    expect(res.body.data.emailNotifications.every((item: any) => item.sent === false)).toBe(true);
    expect(res.body.message).toMatch(/account created successfully/i);
    expect(res.body.message).not.toMatch(/email sent|welcome email/i);
  });
});
