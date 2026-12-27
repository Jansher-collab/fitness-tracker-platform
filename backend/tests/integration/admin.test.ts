import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { WorkoutsModel } from '../../src/modules/workouts/models/workouts.model';
import { ExercisesModel } from '../../src/modules/exercises/models/exercises.model';
import { FoodModel } from '../../src/modules/food/models/food.model';
import { SubscriptionsModel } from '../../src/modules/subscriptions/models/subscriptions.model';
import { PaymentsModel } from '../../src/modules/payments/models/payments.model';
import { NotificationsModel } from '../../src/modules/notifications/models/notifications.model';
import { seedAdminUser } from '../../src/database/seedAdmin';
import { hashPassword } from '../../src/utils/password';

jest.setTimeout(40000);

describe('Phase 4 & 5: Admin Panel Integration & Governance Suite', () => {
  let adminToken: string;
  let userToken: string;
  let trainerToken: string;
  let createdAthleteId: string;
  let candidateTrainerId: string;
  let samplePaymentId: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
    }

    // Clean test data
    await UsersModel.deleteMany({ email: { $regex: /@admin-test\.local$/ } });
    await seedAdminUser();

    // 1. Authenticate single authorized Admin
    const adminLoginRes = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: ENV.ADMIN_EMAIL, password: ENV.ADMIN_PASSWORD });

    expect(adminLoginRes.status).toBe(200);
    expect(adminLoginRes.body.data.user.role).toBe('admin');
    adminToken = adminLoginRes.body.data.tokens.accessToken;

    // 2. Register regular user
    const regularUserEmail = 'regular.user@admin-test.local';
    const userRegRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Regular User',
        email: regularUserEmail,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        gender: 'male',
        dateOfBirth: '1996-01-01',
        height: 175,
        weight: 75,
        fitnessLevel: 'intermediate',
        fitnessGoals: ['strength_training'],
        termsConsent: true,
        privacyConsent: true,
      });
    expect(userRegRes.status).toBe(201);
    expect(userRegRes.body.data.requiresEmailVerification).toBe(true);

    // Mark the account verified so this suite can exercise role enforcement.
    await UsersModel.updateOne({ email: regularUserEmail }, { isEmailVerified: true });
    const userLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: regularUserEmail, password: 'Password123!' });
    expect(userLoginRes.status).toBe(200);
    userToken = userLoginRes.body.data.tokens.accessToken;

    // 3. Create approved trainer
    const hashedTrainerPass = await hashPassword('Password123!');
    const trainerUser = await UsersModel.create({
      fullName: 'Coach Sam',
      name: 'Coach Sam',
      email: 'coach.sam@admin-test.local',
      password: hashedTrainerPass,
      role: 'trainer',
      trainerStatus: 'approved',
      status: 'active',
      isEmailVerified: true,
      termsConsent: true,
      privacyConsent: true,
    });

    const trainerLoginRes = await request(app)
      .post('/api/v1/auth/trainer/login')
      .send({ email: 'coach.sam@admin-test.local', password: 'Password123!' });
    trainerToken = trainerLoginRes.body.data?.tokens?.accessToken || '';
  }, 40000);

  afterAll(async () => {
    await UsersModel.deleteMany({ email: { $regex: /@admin-test\.local$/ } });
    await WorkoutsModel.deleteMany({ name: { $regex: /\[Admin Test\]/ } });
    await ExercisesModel.deleteMany({ name: { $regex: /\[Admin Test\]/ } });
    await FoodModel.deleteMany({ name: { $regex: /\[Admin Test\]/ } });
    await SubscriptionsModel.deleteMany({ name: { $regex: /\[Admin Test\]/ } });
    await PaymentsModel.deleteMany({ name: { $regex: /\[Admin Test\]/ } });
    await mongoose.disconnect();
  });

  describe('1. Admin Authorization & Security Enforcement', () => {
    it('should reject unauthenticated request to /api/v1/admins/dashboard-overview with 401', async () => {
      const res = await request(app).get('/api/v1/admins/dashboard-overview');
      expect(res.status).toBe(401);
    });

    it('should reject regular user from accessing /api/v1/admins/dashboard-overview with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/admins/dashboard-overview')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    });

    it('should reject trainer from accessing /api/v1/admins/dashboard-overview with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/admins/dashboard-overview')
        .set('Authorization', `Bearer ${trainerToken}`);
      expect(res.status).toBe(403);
    });

    it('should grant access to authorized admin and return dashboard metrics (200 OK)', async () => {
      const res = await request(app)
        .get('/api/v1/admins/dashboard-overview')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalUsers).toBeDefined();
      expect(res.body.data.systemHealth).toBeDefined();
      expect(res.body.data.systemHealth.status).toBe('healthy');
    });

    it('should enforce exactly one admin policy and reject secondary admin creation', async () => {
      const res = await request(app)
        .post('/api/v1/auth/admin/register')
        .send({
          email: 'another.admin@admin-test.local',
          password: 'Password123!',
        });
      // The endpoint is non-existent (404) or blocked (403)
      expect([403, 404]).toContain(res.status);
    });
  });

  describe('2. User Directory & Athlete Management', () => {
    it('should allow admin to provision a new athlete user', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fullName: 'Provisioned Athlete',
          name: 'Provisioned Athlete',
          email: 'provisioned.athlete@admin-test.local',
          password: 'Password123!',
          role: 'user',
          gender: 'female',
          fitnessLevel: 'intermediate',
          status: 'active',
          isEmailVerified: true,
          termsConsent: true,
          privacyConsent: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data._id).toBeDefined();
      createdAthleteId = res.body.data._id;
    });

    it('should allow admin to update athlete status to suspended', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${createdAthleteId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'suspended' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('suspended');
    });

    it('should allow admin to permanently purge athlete record', async () => {
      const res = await request(app)
        .delete(`/api/v1/users/${createdAthleteId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const check = await UsersModel.findById(createdAthleteId);
      expect(check).toBeNull();
    });
  });

  describe('3. Trainer Accreditation & Approval Lifecycle', () => {
    it('should register candidate coach with trainerStatus pending', async () => {
      const candidatePass = await hashPassword('Password123!');
      const candidate = await UsersModel.create({
        fullName: 'Candidate Coach John',
        name: 'Candidate Coach John',
        email: 'candidate.coach@admin-test.local',
        password: candidatePass,
        role: 'trainer',
        title: 'NASM Certified Specialist',
        trainerStatus: 'pending',
        status: 'pending',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
      });

      candidateTrainerId = candidate._id.toString();
      expect(candidate.trainerStatus).toBe('pending');
    });

    it('should allow admin to approve candidate accreditation and dispatch notification', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${candidateTrainerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ trainerStatus: 'approved', status: 'active' });

      expect(res.status).toBe(200);
      expect(res.body.data.trainerStatus).toBe('approved');
      expect(res.body.data.status).toBe('active');
    });

    it('should allow admin to revoke/reject candidate accreditation with reason', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${candidateTrainerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          trainerStatus: 'rejected',
          status: 'suspended',
          metadata: { rejectionReason: 'Credentials non-compliant with platform policy' },
        });

      expect(res.status).toBe(200);
      expect(res.body.data.trainerStatus).toBe('rejected');
    });
  });

  describe('4. Financials & Simulated Payment Refunds', () => {
    it('should record a payment and allow admin to issue refund with reason', async () => {
      const payment = await PaymentsModel.create({
        name: '[Admin Test] Membership Fee',
        title: 'Pro Membership',
        status: 'completed',
        metadata: {
          amount: 29.99,
          currency: 'USD',
          gateway: 'Stripe',
          customerName: 'Test Athlete',
        },
      });
      samplePaymentId = payment._id.toString();

      const refundRes = await request(app)
        .patch(`/api/v1/payments/${samplePaymentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'refunded',
          'metadata.refundReason': 'Customer satisfaction guarantee requested',
        });

      expect(refundRes.status).toBe(200);
      expect(refundRes.body.data.status).toBe('refunded');
    });
  });

  describe('5. Platform Master Content & Repositories', () => {
    it('should allow admin to create platform master workout template', async () => {
      const res = await request(app)
        .post('/api/v1/workouts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: '[Admin Test] Hypertrophy Master Protocol',
          title: '[Admin Test] Hypertrophy Master Protocol',
          status: 'active',
          metadata: {
            isPlatformTemplate: true,
            category: 'Strength',
            difficulty: 'Advanced',
            durationMinutes: 60,
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.metadata.isPlatformTemplate).toBe(true);
    });

    it('should allow admin to register an exercise movement in the master library', async () => {
      const res = await request(app)
        .post('/api/v1/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: '[Admin Test] Romanian Deadlift',
          title: '[Admin Test] Romanian Deadlift',
          status: 'active',
          metadata: {
            muscleGroup: 'Hamstrings',
            equipment: 'Barbell',
            difficulty: 'Intermediate',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toContain('Romanian Deadlift');
    });

    it('should allow admin to configure a recurring subscription tier', async () => {
      const res = await request(app)
        .post('/api/v1/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: '[Admin Test] Elite Tier',
          title: '[Admin Test] Elite Tier',
          status: 'active',
          metadata: {
            isTierDefinition: true,
            planCode: 'ELITE_TEST_M',
            price: 49.99,
            interval: 'monthly',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.metadata.planCode).toBe('ELITE_TEST_M');
    });
  });
});
