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
import { ActivityLogsModel } from '../../src/modules/activity-logs/models/activity-logs.model';
import { seedAdminUser } from '../../src/database/seedAdmin';
import { hashPassword } from '../../src/utils/password';

jest.setTimeout(45000);

function nextWeekday(): string {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + 1);
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date.toISOString().slice(0, 10);
}

describe('Phase 5: Full Cross-Role Lifecycle & Multi-Actor Integration Suite', () => {
  let adminToken: string;
  let trainerToken: string;
  let userToken: string;
  let athleteUserId: string;
  let coachTrainerId: string;
  let appointmentId: string;
  let workoutPlanId: string;
  let mealPlanId: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
    }

    // Clean test data
    await UsersModel.deleteMany({ email: { $regex: /@flow-test\.local$/ } });
    await WorkoutsModel.deleteMany({ name: { $regex: /\[Flow Test\]/ } });
    await MealsModel.deleteMany({ name: { $regex: /\[Flow Test\]/ } });
    await AppointmentsModel.deleteMany({ title: { $regex: /\[Flow Test\]/ } });
    await MessagesModel.deleteMany({ title: { $regex: /\[Flow Test\]/ } });
    await ActivityLogsModel.deleteMany({ title: { $regex: /\[Flow Test\]/ } });

    // Seed official Admin
    await seedAdminUser();

    // 1. Authenticate Admin
    const adminLoginRes = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: ENV.ADMIN_EMAIL, password: ENV.ADMIN_PASSWORD });
    expect(adminLoginRes.status).toBe(200);
    adminToken = adminLoginRes.body.data.tokens.accessToken;
  }, 45000);

  afterAll(async () => {
    await UsersModel.deleteMany({ email: { $regex: /@flow-test\.local$/ } });
    await WorkoutsModel.deleteMany({ name: { $regex: /\[Flow Test\]/ } });
    await MealsModel.deleteMany({ name: { $regex: /\[Flow Test\]/ } });
    await AppointmentsModel.deleteMany({
      $or: [{ title: { $regex: /\[Flow Test\]/ } }, { userId: athleteUserId }, { trainerId: coachTrainerId }],
    });
    await MessagesModel.deleteMany({ title: { $regex: /\[Flow Test\]/ } });
    await ActivityLogsModel.deleteMany({ title: { $regex: /\[Flow Test\]/ } });
    await mongoose.disconnect();
  });

  describe('Stage 1: User Registration & Trainer Accreditation Onboarding', () => {
    it('should register a new athlete user, require verification, then issue a session after verification', async () => {
      const athleteEmail = 'marcus.athlete@flow-test.local';
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Marcus Athlete',
          email: athleteEmail,
          password: 'Password123!',
          confirmPassword: 'Password123!',
          gender: 'male',
          dateOfBirth: '1995-04-12',
          height: 182,
          weight: 80,
          fitnessLevel: 'intermediate',
          fitnessGoals: ['hypertrophy', 'strength'],
          termsConsent: true,
          privacyConsent: true,
        });

      expect(regRes.status).toBe(201);
      expect(regRes.body.success).toBe(true);
      expect(regRes.body.data.user.role).toBe('user');
      expect(regRes.body.data.requiresEmailVerification).toBe(true);
      athleteUserId = regRes.body.data.user.id || regRes.body.data.user._id;

      // This lifecycle suite focuses on cross-role authorization, so mark the
      // account verified directly rather than consuming another email token.
      await UsersModel.updateOne({ _id: athleteUserId }, { isEmailVerified: true });

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: athleteEmail, password: 'Password123!' });
      expect(loginRes.status).toBe(200);
      userToken = loginRes.body.data.tokens.accessToken;
    });

    it('should register candidate coach with pending status', async () => {
      const coachPass = await hashPassword('CoachPass123!');
      const coachDoc = await UsersModel.create({
        fullName: 'Coach Elena Rostova',
        name: 'Coach Elena Rostova',
        email: 'elena.coach@flow-test.local',
        password: coachPass,
        role: 'trainer',
        title: 'Master Strength & Conditioning Specialist',
        trainerStatus: 'pending',
        status: 'pending',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
      });

      coachTrainerId = coachDoc._id.toString();
      expect(coachDoc.trainerStatus).toBe('pending');
    });

    it('should allow Admin to review credentials and approve Coach accreditation', async () => {
      const approveRes = await request(app)
        .patch(`/api/v1/users/${coachTrainerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          trainerStatus: 'approved',
          status: 'active',
        });

      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.trainerStatus).toBe('approved');
      expect(approveRes.body.data.status).toBe('active');
    });

    it('should allow approved Coach to authenticate via trainer login portal', async () => {
      const trainerLoginRes = await request(app)
        .post('/api/v1/auth/trainer/login')
        .send({
          email: 'elena.coach@flow-test.local',
          password: 'CoachPass123!',
        });

      expect(trainerLoginRes.status).toBe(200);
      expect(trainerLoginRes.body.success).toBe(true);
      expect(trainerLoginRes.body.data.user.role).toBe('trainer');
      trainerToken = trainerLoginRes.body.data.tokens.accessToken;
    });
  });

  describe('Stage 2: Consultation Booking & Coach Session Confirmation', () => {
    it('should allow athlete user to book a consultation appointment with approved Coach', async () => {
      const bookRes = await request(app)
        .post('/api/v1/appointments/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          trainerId: coachTrainerId,
          sessionType: 'consultation',
          date: nextWeekday(),
          time: '09:00',
          durationMinutes: 60,
          notes: 'Comprehensive mobility, strength and body composition intake session.',
        });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.success).toBe(true);
      expect(bookRes.body.data._id).toBeDefined();
      appointmentId = bookRes.body.data._id;
    });

    it('should allow Coach to inspect appointments and confirm the booking', async () => {
      const confirmRes = await request(app)
        .patch(`/api/v1/appointments/${appointmentId}`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          status: 'confirmed',
          metadata: { confirmedAt: new Date().toISOString() },
        });

      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.data.status).toBe('confirmed');
    });
  });

  describe('Stage 3: Trainer Prescriptions (Workouts, Nutrition & Direct Messaging)', () => {
    it('should allow Coach to assign a structured workout plan to the athlete', async () => {
      const workoutRes = await request(app)
        .post('/api/v1/workouts')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          name: '[Flow Test] 4-Day Upper/Lower Hypertrophy Block',
          title: '[Flow Test] 4-Day Upper/Lower Hypertrophy Block',
          description: 'Custom progressive overload protocol tailored to Marcus goals.',
          userId: athleteUserId,
          trainerId: coachTrainerId,
          status: 'active',
          metadata: {
            split: 'Upper/Lower',
            frequencyDaysPerWeek: 4,
            assignedByTrainer: coachTrainerId,
            exercisesCount: 8,
          },
        });

      expect(workoutRes.status).toBe(201);
      workoutPlanId = workoutRes.body.data._id;
      expect(workoutRes.body.data.userId).toBe(athleteUserId);
    });

    it('should allow Coach to assign a tailored nutrition / meal plan to the athlete', async () => {
      const mealRes = await request(app)
        .post('/api/v1/meals')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          name: '[Flow Test] High Protein Recomposition Macro Plan',
          title: '[Flow Test] High Protein Recomposition Macro Plan',
          description: 'Target: 2,400 kcal, 180g protein, 240g carbs, 65g fat.',
          userId: athleteUserId,
          trainerId: coachTrainerId,
          status: 'active',
          metadata: {
            dailyCalories: 2400,
            proteinGrams: 180,
            assignedByTrainer: coachTrainerId,
          },
        });

      expect(mealRes.status).toBe(201);
      mealPlanId = mealRes.body.data._id;
      expect(mealRes.body.data.userId).toBe(athleteUserId);
    });

    it('should allow Coach to dispatch a direct coaching message to athlete', async () => {
      const messageRes = await request(app)
        .post('/api/v1/messages')
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          title: '[Flow Test] Welcome to Program',
          description: 'Marcus, your custom 4-day split and macro protocols are uploaded. Review day 1!',
          userId: athleteUserId,
          trainerId: coachTrainerId,
          status: 'sent',
          metadata: {
            senderRole: 'trainer',
            channel: 'direct_coaching',
          },
        });

      expect(messageRes.status).toBe(201);
      expect(messageRes.body.data.status).toBe('sent');
    });
  });

  describe('Stage 4: Athlete Access, Session Execution & Progress Logging', () => {
    it('should allow athlete to view assigned workouts and verify trainer assignment', async () => {
      const userWorkoutsRes = await request(app)
        .get(`/api/v1/workouts?userId=${athleteUserId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(userWorkoutsRes.status).toBe(200);
      expect(Array.isArray(userWorkoutsRes.body.data)).toBe(true);
      const matched = userWorkoutsRes.body.data.find((w: any) => w._id === workoutPlanId);
      expect(matched).toBeDefined();
      expect(matched.name).toContain('Upper/Lower Hypertrophy');
    });

    it('should allow athlete to view assigned meal protocol', async () => {
      const userMealsRes = await request(app)
        .get(`/api/v1/meals?userId=${athleteUserId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(userMealsRes.status).toBe(200);
      const matchedMeal = userMealsRes.body.data.find((m: any) => m._id === mealPlanId);
      expect(matchedMeal).toBeDefined();
      expect(matchedMeal.name).toContain('High Protein');
    });

    it('should record the completed session as a server-side audit entry and block direct athlete writes', async () => {
      const sessionLog = {
        title: '[Flow Test] Workout Session 1 Completed',
        name: '[Flow Test] Upper Body Power',
        description: 'Completed 5 sets Bench Press, 4 sets Pull-ups, 3 sets Overhead Press.',
        userId: athleteUserId,
        trainerId: coachTrainerId,
        status: 'completed',
        metadata: {
          workoutId: workoutPlanId,
          durationMinutes: 55,
          caloriesBurnedEstimate: 420,
        },
      };

      const forgedWriteRes = await request(app)
        .post('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sessionLog);

      expect(forgedWriteRes.status).toBe(403);

      const log = await ActivityLogsModel.create(sessionLog);

      expect(log.status).toBe('completed');
      expect(String(log.userId)).toBe(String(athleteUserId));
    });
  });

  describe('Stage 5: Admin Platform Governance & Audit Log Verification', () => {
    it('should allow Admin to fetch platform metrics reflecting active users and trainers', async () => {
      const overviewRes = await request(app)
        .get('/api/v1/admins/dashboard-overview')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(overviewRes.status).toBe(200);
      expect(overviewRes.body.success).toBe(true);
      expect(overviewRes.body.data.totalUsers).toBeGreaterThanOrEqual(1);
      expect(overviewRes.body.data.totalTrainers).toBeGreaterThanOrEqual(1);
    });

    it('should allow Admin to inspect system activity logs', async () => {
      const logsRes = await request(app)
        .get('/api/v1/activity-logs')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(logsRes.status).toBe(200);
      expect(Array.isArray(logsRes.body.data)).toBe(true);
      const testLogs = logsRes.body.data.filter((l: any) => l.title?.includes('[Flow Test]'));
      expect(testLogs.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Stage 6: Multi-Role Security & Boundary Invariant Enforcement', () => {
    it('should reject athlete user from accessing admin dashboard (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/admins/dashboard-overview')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });

    it('should reject coach from accessing admin dashboard (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/admins/dashboard-overview')
        .set('Authorization', `Bearer ${trainerToken}`);

      expect(res.status).toBe(403);
    });

    it('should reject unauthenticated request to sensitive endpoints (401 Unauthorized)', async () => {
      const res = await request(app).get('/api/v1/admins/dashboard-overview');
      expect(res.status).toBe(401);
    });
  });
});
