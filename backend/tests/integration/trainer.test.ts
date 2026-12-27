import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { WorkoutsModel } from '../../src/modules/workouts/models/workouts.model';
import { MealsModel } from '../../src/modules/meals/models/meals.model';
import { AppointmentsModel } from '../../src/modules/appointments/models/appointments.model';
import { MessagesModel } from '../../src/modules/messages/models/messages.model';
import { PaymentsModel } from '../../src/modules/payments/models/payments.model';
import { hashPassword } from '../../src/utils/password';

jest.setTimeout(35000);

describe('Phase 3: Trainer Panel Integration & Authorization Suite', () => {
  let trainerToken: string;
  let trainerId: string;
  let clientToken: string;
  let clientId: string;
  let unrelatedUserId: string;

  const testTrainerData = {
    fullName: 'Coach Tyler Vance',
    name: 'Tyler Vance',
    email: 'trainer.tyler@test.local',
    password: 'TrainerPass123!',
    role: 'trainer' as const,
    title: 'CSCS - Master Athletic Performance Coach',
    trainerStatus: 'approved' as const,
    status: 'active',
    isEmailVerified: true,
    termsConsent: true,
    privacyConsent: true,
  };

  const testClientData = {
    fullName: 'Sam Client',
    name: 'Sam Client',
    email: 'sam.client@test.local',
    password: 'ClientPass123!',
    role: 'user' as const,
    status: 'active',
    isEmailVerified: true,
    termsConsent: true,
    privacyConsent: true,
  };

  const unrelatedUserData = {
    fullName: 'Unrelated User',
    name: 'Unrelated User',
    email: 'unrelated.user@test.local',
    password: 'UserPass123!',
    role: 'user' as const,
    status: 'active',
    isEmailVerified: true,
    termsConsent: true,
    privacyConsent: true,
  };

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, { runtimeAdapters: { os } } as any);
    }

    // Clean test collection
    await UsersModel.deleteMany({ email: { $regex: /@test\.local$/ } });
    await WorkoutsModel.deleteMany({ name: { $regex: /\[Test\]/ } });
    await MealsModel.deleteMany({ name: { $regex: /\[Test\]/ } });
    await AppointmentsModel.deleteMany({ title: { $regex: /\[Test\]/ } });
    await MessagesModel.deleteMany({ title: { $regex: /\[Test\]/ } });
    await PaymentsModel.deleteMany({ name: { $regex: /\[Test\]/ } });

    // Create trainer
    const hashedTrainerPass = await hashPassword(testTrainerData.password);
    const trainerDoc = await UsersModel.create({
      ...testTrainerData,
      password: hashedTrainerPass,
    });
    trainerId = trainerDoc._id.toString();

    // Create assigned client
    const hashedClientPass = await hashPassword(testClientData.password);
    const clientDoc = await UsersModel.create({
      ...testClientData,
      password: hashedClientPass,
      trainerId: trainerDoc._id as any,
    });
    clientId = clientDoc._id.toString();

    // Create unrelated user
    const hashedUnrelatedPass = await hashPassword(unrelatedUserData.password);
    const unrelatedDoc = await UsersModel.create({
      ...unrelatedUserData,
      password: hashedUnrelatedPass,
    });
    unrelatedUserId = unrelatedDoc._id.toString();

    // Authenticate trainer via /api/v1/auth/trainer/login
    const trainerLoginRes = await request(app)
      .post('/api/v1/auth/trainer/login')
      .send({ email: testTrainerData.email, password: testTrainerData.password });
    trainerToken = trainerLoginRes.body.data.tokens.accessToken;

    // Authenticate client
    const clientLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: testClientData.email, password: testClientData.password });
    clientToken = clientLoginRes.body.data.tokens.accessToken;
  }, 30000);

  afterAll(async () => {
    await UsersModel.deleteMany({ email: { $regex: /@test\.local$/ } });
    await WorkoutsModel.deleteMany({ name: { $regex: /\[Test\]/ } });
    await MealsModel.deleteMany({ name: { $regex: /\[Test\]/ } });
    await AppointmentsModel.deleteMany({ title: { $regex: /\[Test\]/ } });
    await MessagesModel.deleteMany({ title: { $regex: /\[Test\]/ } });
    await PaymentsModel.deleteMany({ name: { $regex: /\[Test\]/ } });
    await mongoose.disconnect();
  });

  describe('1. Trainer Authentication and Authorization', () => {
    it('should successfully authenticate approved trainer and issue tokens', async () => {
      const res = await request(app)
        .post('/api/v1/auth/trainer/login')
        .send({ email: testTrainerData.email, password: testTrainerData.password });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('trainer');
      expect(res.body.data.tokens.accessToken).toBeDefined();
    });

    it('should block pending trainer from trainer login', async () => {
      const pendingTrainer = await UsersModel.create({
        fullName: 'Pending Coach',
        email: 'pending.coach@test.local',
        password: await hashPassword('Pass123!'),
        role: 'trainer',
        trainerStatus: 'pending',
        isEmailVerified: true,
      });

      const res = await request(app)
        .post('/api/v1/auth/trainer/login')
        .send({ email: pendingTrainer.email, password: 'Pass123!' });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/pending administrator verification/i);
    });

    it('should return trainer profile on GET /auth/me with Bearer token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${trainerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('trainer');
      expect(res.body.data.email).toBe(testTrainerData.email);
    });

    it('should allow trainer to update their own profile and credentials', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${trainerId}`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          title: 'Senior CSCS Performance Coach',
          metadata: { hourlyRate: 75, specialties: ['Strength', 'Biomechanics'] },
        });

      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe('Senior CSCS Performance Coach');
    });

    it('should prevent trainer from modifying another user or trainer profile', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${unrelatedUserId}`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({ fullName: 'Malicious Change' });

      expect(res.status).toBe(403);
    });
  });

  describe('2. Client Assignment and Data Isolation', () => {
    it('should query clients assigned to this trainer', async () => {
      const res = await request(app)
        .get(`/api/v1/users?role=user&trainerId=${trainerId}`)
        .set('Authorization', `Bearer ${trainerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      const clientEmails = res.body.data.map((u: any) => u.email);
      expect(clientEmails).toContain(testClientData.email);
      expect(clientEmails).not.toContain(unrelatedUserData.email);
    });

    it('should isolate client data from unauthorized trainers', async () => {
      // Create another trainer
      const otherTrainer = await UsersModel.create({
        fullName: 'Other Coach',
        email: 'other.coach@test.local',
        password: await hashPassword('Pass123!'),
        role: 'trainer',
        trainerStatus: 'approved',
        isEmailVerified: true,
      });

      const otherLogin = await request(app)
        .post('/api/v1/auth/trainer/login')
        .send({ email: otherTrainer.email, password: 'Pass123!' });

      const otherToken = otherLogin.body.data.tokens.accessToken;

      const res = await request(app)
        .get(`/api/v1/users?role=user&trainerId=${otherTrainer._id}`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(res.status).toBe(200);
      const clientEmails = res.body.data.map((u: any) => u.email);
      expect(clientEmails).not.toContain(testClientData.email);
    });
  });

  describe('3. Workout and Diet Plan Assignment', () => {
    let createdWorkoutId: string;

    it('should allow trainer to create a workout plan assigned to their client', async () => {
      const res = await request(app)
        .post('/api/v1/workouts')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          name: '[Test] 4-Day Strength & Hypertrophy Routine',
          title: '[Test] 4-Day Strength Routine',
          description: 'Custom periodized split for client',
          userId: clientId,
          status: 'active',
          metadata: {
            category: 'Strength',
            targetMuscle: 'Full Body',
            difficulty: 'Intermediate',
            isTrainerAssigned: true,
            weeks: 8,
            exercises: [
              { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 80 },
              { name: 'Barbell Squat', sets: 4, reps: 6, weight: 100 },
            ],
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.userId).toBe(clientId);
      expect(res.body.data.trainerId).toBe(trainerId);
      createdWorkoutId = res.body.data._id;
    });

    it('should allow client to see the trainer-assigned workout plan', async () => {
      const res = await request(app)
        .get(`/api/v1/workouts?userId=${clientId}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      const workoutNames = res.body.data.map((w: any) => w.name);
      expect(workoutNames).toContain('[Test] 4-Day Strength & Hypertrophy Routine');
    });

    it('should allow trainer to update the assigned workout plan', async () => {
      const res = await request(app)
        .patch(`/api/v1/workouts/${createdWorkoutId}`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          description: 'Updated progression instructions: Add 2.5kg each week',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.description).toContain('Add 2.5kg');
    });

    it('should allow trainer to create a custom diet/meal plan for the client', async () => {
      const res = await request(app)
        .post('/api/v1/meals')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          name: '[Test] Lean Hypertrophy 2600 kcal Meal Plan',
          title: '[Test] Lean Hypertrophy Plan',
          description: 'High protein macro split',
          userId: clientId,
          status: 'active',
          metadata: {
            targetCalories: 2600,
            proteinGrams: 180,
            carbsGrams: 300,
            fatGrams: 70,
            isTrainerAssigned: true,
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.userId).toBe(clientId);
      expect(res.body.data.trainerId).toBe(trainerId);
    });

    it('should allow client to access their assigned diet plan', async () => {
      const res = await request(app)
        .get(`/api/v1/meals?userId=${clientId}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      const mealNames = res.body.data.map((m: any) => m.name);
      expect(mealNames).toContain('[Test] Lean Hypertrophy 2600 kcal Meal Plan');
    });
  });

  describe('4. Appointment Workflow', () => {
    let appointmentId: string;

    it('should allow trainer to schedule an appointment with their client', async () => {
      const res = await request(app)
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          title: '[Test] 1-on-1 Biomechanics Consultation',
          description: 'Virtual movement screen and form check',
          userId: clientId,
          status: 'confirmed',
          metadata: {
            date: '2026-11-25',
            timeSlot: '02:00 PM - 03:00 PM',
            sessionType: '1-on-1 Video Consultation',
            price: 65,
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.trainerId).toBe(trainerId);
      expect(res.body.data.userId).toBe(clientId);
      appointmentId = res.body.data._id;
    });

    it('should allow trainer to query their upcoming appointments', async () => {
      const res = await request(app)
        .get(`/api/v1/appointments?trainerId=${trainerId}`)
        .set('Authorization', `Bearer ${trainerToken}`);

      expect(res.status).toBe(200);
      const apptTitles = res.body.data.map((a: any) => a.title);
      expect(apptTitles).toContain('[Test] 1-on-1 Biomechanics Consultation');
    });

    it('should allow trainer to update appointment status to completed', async () => {
      const res = await request(app)
        .patch(`/api/v1/appointments/${appointmentId}`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({ status: 'completed' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('completed');
    });
  });

  describe('5. Messaging and Earnings Flow', () => {
    it('should allow trainer to send a message to the client', async () => {
      const res = await request(app)
        .post('/api/v1/messages')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          title: '[Test] Check-in Message',
          userId: clientId,
          status: 'sent',
          metadata: {
            senderRole: 'trainer',
            senderName: testTrainerData.fullName,
            text: 'Hey Sam, how are your hamstrings feeling after Tuesday squats?',
            timestamp: 'Just now',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.trainerId).toBe(trainerId);
      expect(res.body.data.userId).toBe(clientId);
    });

    it('should query messages between trainer and client', async () => {
      const res = await request(app)
        .get(`/api/v1/messages?trainerId=${trainerId}&userId=${clientId}`)
        .set('Authorization', `Bearer ${trainerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should record and query trainer payout transaction', async () => {
      const paymentRes = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          name: '[Test] Consultation Session Payout',
          userId: clientId,
          status: 'paid',
          metadata: {
            sessionType: '1-on-1 Video Consultation',
            grossAmount: 65,
            platformFee: 6.5,
            netAmount: 58.5,
            date: '2026-11-20',
          },
        });

      expect(paymentRes.status).toBe(201);
      expect(paymentRes.body.data.trainerId).toBe(trainerId);

      const listRes = await request(app)
        .get(`/api/v1/payments?trainerId=${trainerId}`)
        .set('Authorization', `Bearer ${trainerToken}`);

      expect(listRes.status).toBe(200);
      const names = listRes.body.data.map((p: any) => p.name);
      expect(names).toContain('[Test] Consultation Session Payout');
    });
  });
});
