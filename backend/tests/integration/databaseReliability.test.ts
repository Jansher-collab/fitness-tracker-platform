import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { ActivityLogsModel } from '../../src/modules/activity-logs/models/activity-logs.model';
import { RefreshTokenModel } from '../../src/modules/auth/models/refresh-token.model';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { seedAdminUser } from '../../src/database/seedAdmin';
import { generateAccessToken, generateRefreshToken } from '../../src/utils/token';
import { logger } from '../../src/utils/logger';

jest.setTimeout(45000);

const LOG_MARKER = '[Phase2 DB Reliability]';
const RELIABILITY_USER_EMAIL = 'phase2-user@test.local';
const RELIABILITY_TRAINER_EMAIL = 'phase2-trainer@test.local';
const RELIABILITY_USER_ID = '507f1f77bcf86cd799439011';
const RELIABILITY_TRAINER_ID = '507f1f77bcf86cd799439012';

describe('Phase 2: Database & Backend Reliability Integration Suite', () => {
  let adminToken: string;
  let userToken: string;
  let trainerToken: string;

  const activityLogPayload = {
    name: `${LOG_MARKER} audit write`,
    title: `${LOG_MARKER} verified audit entry`,
    description: 'Server-side audit record written during Phase 2 reliability verification.',
    status: 'active',
    metadata: { module: 'database', action: 'phase2_verification' },
  };

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
    }

    await ActivityLogsModel.deleteMany({ title: { $regex: LOG_MARKER } });
    await seedAdminUser();

    const adminLoginRes = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: ENV.ADMIN_EMAIL, password: ENV.ADMIN_PASSWORD });
    expect(adminLoginRes.status).toBe(200);
    adminToken = adminLoginRes.body.data.tokens.accessToken;

    // The hardened auth middleware validates live account state. Seed real
    // user/trainer records so role-based 403 assertions exercise authorization
    // rather than falling through to account-not-found (401).
    await UsersModel.deleteMany({
      $or: [
        { email: { $in: [RELIABILITY_USER_EMAIL, RELIABILITY_TRAINER_EMAIL] } },
        {
          _id: {
            $in: [
              new mongoose.Types.ObjectId(RELIABILITY_USER_ID),
              new mongoose.Types.ObjectId(RELIABILITY_TRAINER_ID),
            ],
          },
        },
      ],
    });

    await UsersModel.create({
      _id: new mongoose.Types.ObjectId(RELIABILITY_USER_ID),
      fullName: 'Phase 2 Reliability User',
      email: RELIABILITY_USER_EMAIL,
      password: 'NotARealPassword123!',
      role: 'user',
      status: 'active',
      isEmailVerified: true,
    });

    await UsersModel.create({
      _id: new mongoose.Types.ObjectId(RELIABILITY_TRAINER_ID),
      fullName: 'Phase 2 Reliability Trainer',
      email: RELIABILITY_TRAINER_EMAIL,
      password: 'NotARealPassword123!',
      role: 'trainer',
      trainerStatus: 'approved',
      status: 'active',
      isEmailVerified: true,
    });

    userToken = generateAccessToken({
      userId: RELIABILITY_USER_ID,
      email: RELIABILITY_USER_EMAIL,
      role: 'user',
      isEmailVerified: true,
    });

    trainerToken = generateAccessToken({
      userId: RELIABILITY_TRAINER_ID,
      email: RELIABILITY_TRAINER_EMAIL,
      role: 'trainer',
      isEmailVerified: true,
    });
  }, 45000);

  afterAll(async () => {
    await ActivityLogsModel.deleteMany({ title: { $regex: LOG_MARKER } });
    await UsersModel.deleteMany({
      email: { $in: [RELIABILITY_USER_EMAIL, RELIABILITY_TRAINER_EMAIL] },
    });
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
    }
    await mongoose.disconnect();
  });

  describe('1. Health check with a real connection', () => {
    it('returns 200 UP with application, database and uptime details', async () => {
      const res = await request(app).get('/health');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('UP');
      expect(res.body.service).toBe('Fitness Tracker API');
      expect(res.body.app.status).toBe('UP');
      expect(res.body.database.status).toBe('connected');
      expect(typeof res.body.uptimeSeconds).toBe('number');
      expect(res.body.uptimeSeconds).toBeGreaterThanOrEqual(0);
      expect(typeof res.body.timestamp).toBe('string');
    });

    it('keeps health reachable even when API routes are guarded by readiness', async () => {
      const res = await request(app).get('/health');

      expect(res.status).not.toBe(404);
      expect(res.status).not.toBe(503);
    });
  });

  describe('2. TTL index on refresh token expiry', () => {
    it('creates a single TTL index on refresh_tokens.expiresAt with no duplicate keys', async () => {
      await RefreshTokenModel.createIndexes();

      const indexes = (await RefreshTokenModel.collection.indexes()) as Array<{
        key: Record<string, number>;
        name?: string;
        expireAfterSeconds?: number;
      }>;

      const expiryIndexes = indexes.filter(
        (index) => Object.keys(index.key).length === 1 && index.key.expiresAt === 1
      );

      expect(expiryIndexes).toHaveLength(1);
      expect(expiryIndexes[0].expireAfterSeconds).toBe(0);

      const keyPatterns = indexes.map((index) => JSON.stringify(index.key));
      expect(new Set(keyPatterns).size).toBe(keyPatterns.length);
    });
  });

  describe('3. Activity log authorization against a live database', () => {
    it('rejects unauthenticated access with 401', async () => {
      const res = await request(app).get('/api/v1/activity-logs');

      expect(res.status).toBe(401);
    });

    it('rejects a regular user with 403', async () => {
      const res = await request(app)
        .get('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });

    it('blocks forged non-admin writes with 403', async () => {
      const res = await request(app)
        .post('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({ ...activityLogPayload, status: 'forged' });

      expect(res.status).toBe(403);
      expect(await ActivityLogsModel.exists({ title: activityLogPayload.title })).toBeNull();
    });

    it('allows an admin to write and read audit entries', async () => {
      const writeRes = await request(app)
        .post('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(activityLogPayload);

      expect(writeRes.status).toBe(201);
      expect(writeRes.body.data.title).toBe(activityLogPayload.title);

      const listRes = await request(app)
        .get('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(listRes.status).toBe(200);
      expect(Array.isArray(listRes.body.data)).toBe(true);
      expect(
        listRes.body.data.filter((entry: { title?: string }) =>
          entry.title?.includes(LOG_MARKER)
        ).length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  describe('4. Database write and session revocation failures', () => {
    it('maps a failing audit write to a safe 500 response', async () => {
      jest
        .spyOn(ActivityLogsModel, 'create')
        .mockRejectedValueOnce(new Error('connection closed by server'));

      const res = await request(app)
        .post('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...activityLogPayload, title: `${LOG_MARKER} failing write` });

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('INTERNAL_SERVER_ERROR');
      expect(res.body.message).not.toMatch(/connection closed by server/i);
    });

    it('returns SESSION_REVOCATION_FAILED when logout cannot revoke the session', async () => {
      jest.spyOn(logger, 'error').mockImplementation();
      jest
        .spyOn(RefreshTokenModel, 'updateOne')
        .mockRejectedValueOnce(new Error('node is down'));

      const refreshToken = generateRefreshToken({
        userId: '507f1f77bcf86cd799439011',
        email: 'phase2-user@test.local',
        role: 'user',
        isEmailVerified: true,
        jti: 'phase2-revocation-test-jti',
      });

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .send({ refreshToken });

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('SESSION_REVOCATION_FAILED');
      expect(res.body.message).toBe('Unable to revoke this session. Please try again.');
    });

    it('still logs out successfully when no refresh token is supplied', async () => {
      const res = await request(app).post('/api/v1/auth/logout').send({});

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Logged out successfully');
    });
  });

  describe('5. Database unavailability, health failure and connection recovery', () => {
    it('serves dependency failures while MongoDB is down and recovers after reconnecting', async () => {
      await mongoose.disconnect();

      const healthDown = await request(app).get('/health');
      expect(healthDown.status).toBe(503);
      expect(healthDown.body.status).toBe('DOWN');
      expect(healthDown.body.app.status).toBe('UP');
      expect(healthDown.body.database.status).toBe('disconnected');

      const apiDown = await request(app).get('/api/v1/activity-logs');
      expect(apiDown.status).toBe(503);
      expect(apiDown.body.success).toBe(false);
      expect(apiDown.body.code).toBe('DATABASE_UNAVAILABLE');
      expect(apiDown.body.message).toBe(
        'Service temporarily unavailable. Please try again shortly.'
      );

      const guardedWriteDown = await request(app)
        .post('/api/v1/auth/logout')
        .send({});
      expect(guardedWriteDown.status).toBe(503);
      expect(guardedWriteDown.body.code).toBe('DATABASE_UNAVAILABLE');

      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
      expect(mongoose.connection.readyState).toBe(1);

      const healthUp = await request(app).get('/health');
      expect(healthUp.status).toBe(200);
      expect(healthUp.body.status).toBe('UP');
      expect(healthUp.body.database.status).toBe('connected');

      const apiUp = await request(app).get('/api/v1/activity-logs');
      expect(apiUp.status).toBe(401);

      const adminListUp = await request(app)
        .get('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminListUp.status).toBe(200);
      expect(Array.isArray(adminListUp.body.data)).toBe(true);
    });
  });
});
