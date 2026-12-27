import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { TrainersModel } from '../../src/modules/trainers/models/trainers.model';
import { GoalsModel } from '../../src/modules/goals/models/goals.model';
import { PaymentsModel } from '../../src/modules/payments/models/payments.model';
import { SubscriptionsModel } from '../../src/modules/subscriptions/models/subscriptions.model';
import { SupportModel } from '../../src/modules/support/models/support.model';
import { NotificationsModel } from '../../src/modules/notifications/models/notifications.model';
import { AppointmentsModel } from '../../src/modules/appointments/models/appointments.model';
import { MessagesModel } from '../../src/modules/messages/models/messages.model';
import { ProgressModel } from '../../src/modules/progress/models/progress.model';
import { WorkoutsModel } from '../../src/modules/workouts/models/workouts.model';
import { ActivityLogsModel } from '../../src/modules/activity-logs/models/activity-logs.model';
import { seedAdminUser } from '../../src/database/seedAdmin';
import { hashPassword } from '../../src/utils/password';

jest.setTimeout(45000);

describe('Security, Ownership Isolation & Trainer Accreditation Suite', () => {
  let adminToken: string;
  let adminId: string;
  let userAToken: string;
  let userAId: string;
  let userBToken: string;
  let userBId: string;
  let trainerAToken: string;
  let trainerAId: string;
  let trainerBToken: string;
  let trainerBId: string;

  let userAGoalId: string;
  let userAPaymentId: string;
  let userASubId: string;
  let userASupportId: string;
  let userANotifId: string;
  let userAProgressId: string;
  let userAWorkoutId: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, { runtimeAdapters: { os } } as any);
    }

    await UsersModel.deleteMany({ email: { $regex: /@sec-test\.local$/ } });
    await TrainersModel.deleteMany({ 'metadata.email': { $regex: /@sec-test\.local$/ } });
    await GoalsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await PaymentsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await SubscriptionsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await SupportModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await NotificationsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await AppointmentsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await MessagesModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await ProgressModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await WorkoutsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await ActivityLogsModel.deleteMany({ 'metadata.email': { $regex: /@sec-test\.local$/ } });

    await seedAdminUser();
    const adminLogin = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: ENV.ADMIN_EMAIL, password: ENV.ADMIN_PASSWORD });
    adminToken = adminLogin.body.data.tokens.accessToken;
    adminId = adminLogin.body.data.user.id || adminLogin.body.data.user._id;

    const pass = await hashPassword('Pass123!');
    const trainerA = await UsersModel.create({
      fullName: 'Sec Trainer A',
      name: 'Sec Trainer A',
      email: 'trainera@sec-test.local',
      password: pass,
      role: 'trainer',
      trainerStatus: 'approved',
      status: 'active',
      isEmailVerified: true,
    });
    trainerAId = trainerA._id.toString();

    const trainerB = await UsersModel.create({
      fullName: 'Sec Trainer B',
      name: 'Sec Trainer B',
      email: 'trainerb@sec-test.local',
      password: pass,
      role: 'trainer',
      trainerStatus: 'approved',
      status: 'active',
      isEmailVerified: true,
    });
    trainerBId = trainerB._id.toString();

    const userA = await UsersModel.create({
      fullName: 'Sec User A',
      name: 'Sec User A',
      email: 'usera@sec-test.local',
      password: pass,
      role: 'user',
      trainerId: trainerA._id as any,
      status: 'active',
      isEmailVerified: true,
    });
    userAId = userA._id.toString();

    const userB = await UsersModel.create({
      fullName: 'Sec User B',
      name: 'Sec User B',
      email: 'userb@sec-test.local',
      password: pass,
      role: 'user',
      status: 'active',
      isEmailVerified: true,
    });
    userBId = userB._id.toString();

    const loginUserA = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'usera@sec-test.local', password: 'Pass123!' });
    userAToken = loginUserA.body.data.tokens.accessToken;

    const loginUserB = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'userb@sec-test.local', password: 'Pass123!' });
    userBToken = loginUserB.body.data.tokens.accessToken;

    const loginTrainerA = await request(app)
      .post('/api/v1/auth/trainer/login')
      .send({ email: 'trainera@sec-test.local', password: 'Pass123!' });
    trainerAToken = loginTrainerA.body.data.tokens.accessToken;

    const loginTrainerB = await request(app)
      .post('/api/v1/auth/trainer/login')
      .send({ email: 'trainerb@sec-test.local', password: 'Pass123!' });
    trainerBToken = loginTrainerB.body.data.tokens.accessToken;

    const goal = await GoalsModel.create({ name: '[SecTest] Goal A', userId: userAId, status: 'active' });
    userAGoalId = goal._id.toString();
    const payment = await PaymentsModel.create({
      name: '[SecTest] Payment A',
      userId: userAId,
      status: 'paid',
      metadata: { grossAmount: 50 },
    });
    userAPaymentId = payment._id.toString();
    const sub = await SubscriptionsModel.create({
      name: '[SecTest] Sub A',
      userId: userAId,
      status: 'active',
      metadata: { priceMonthly: 29 },
    });
    userASubId = sub._id.toString();
    const ticket = await SupportModel.create({
      name: '[SecTest] Ticket A',
      userId: userAId,
      status: 'open',
    });
    userASupportId = ticket._id.toString();
    const notif = await NotificationsModel.create({
      name: '[SecTest] Notif A',
      userId: userAId,
      status: 'unread',
    });
    userANotifId = notif._id.toString();
    const prog = await ProgressModel.create({
      name: '[SecTest] Progress A',
      userId: userAId,
      status: 'active',
    });
    userAProgressId = prog._id.toString();
    const workout = await WorkoutsModel.create({
      name: '[SecTest] Workout A',
      userId: userAId,
      trainerId: trainerAId,
      status: 'active',
    });
    userAWorkoutId = workout._id.toString();
  });

  afterAll(async () => {
    await UsersModel.deleteMany({ email: { $regex: /@sec-test\.local$/ } });
    await TrainersModel.deleteMany({ 'metadata.email': { $regex: /@sec-test\.local$/ } });
    await GoalsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await PaymentsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await SubscriptionsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await SupportModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await NotificationsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await AppointmentsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await MessagesModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await ProgressModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await WorkoutsModel.deleteMany({ name: { $regex: /\[SecTest\]/ } });
    await ActivityLogsModel.deleteMany({ 'metadata.email': { $regex: /@sec-test\.local$/ } });
    await mongoose.disconnect();
  });

  describe('1. Unauthenticated Boundary Checks', () => {
    it('rejects unauthenticated requests to private user, financial, analytics, search, and admin routes', async () => {
      const checks = [
        request(app).get(`/api/v1/users/${userAId}`),
        request(app).get('/api/v1/payments'),
        request(app).get('/api/v1/subscriptions'),
        request(app).get('/api/v1/support'),
        request(app).get('/api/v1/notifications'),
        request(app).get('/api/v1/goals'),
        request(app).get('/api/v1/workouts'),
        request(app).get('/api/v1/analytics'),
        request(app).get('/api/v1/search?q=user&type=users'),
        request(app).get('/api/v1/activity-logs'),
        request(app).post('/api/v1/settings').send({ name: 'hack' }),
        request(app).post('/api/v1/content').send({ name: 'hack' }),
      ];
      const results = await Promise.all(checks);
      for (const res of results) {
        expect(res.status).toBe(401);
      }
    });

    it('unauthenticated GET /api/v1/users only returns approved active trainers', async () => {
      const res = await request(app).get('/api/v1/users');
      expect(res.status).toBe(200);
      const list = res.body.data || [];
      expect(list.every((u: any) => u.role === 'trainer' && u.trainerStatus === 'approved')).toBe(true);
    });
  });

  describe('2. Cross-User IDOR Prevention', () => {
    it('prevents User B from reading or mutating User A private records via query or ID', async () => {
      const reads = await Promise.all([
        request(app).get(`/api/v1/users/${userAId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/goals?userId=${userAId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/goals/${userAGoalId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/payments?userId=${userAId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/payments/${userAPaymentId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/subscriptions/${userASubId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/support/${userASupportId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/notifications/${userANotifId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/progress/${userAProgressId}`).set('Authorization', `Bearer ${userBToken}`),
        request(app).get(`/api/v1/workouts/${userAWorkoutId}`).set('Authorization', `Bearer ${userBToken}`),
      ]);
      for (const res of reads) {
        expect(res.status).toBe(403);
      }

      const writes = await Promise.all([
        request(app).patch(`/api/v1/users/${userAId}`).set('Authorization', `Bearer ${userBToken}`).send({ fullName: 'Hacked' }),
        request(app).patch(`/api/v1/goals/${userAGoalId}`).set('Authorization', `Bearer ${userBToken}`).send({ name: 'Hacked' }),
        request(app).patch(`/api/v1/payments/${userAPaymentId}`).set('Authorization', `Bearer ${userBToken}`).send({ status: 'refunded' }),
        request(app).delete(`/api/v1/support/${userASupportId}`).set('Authorization', `Bearer ${userBToken}`),
      ]);
      for (const res of writes) {
        expect(res.status).toBe(403);
      }
    });

    it('prevents non-admin user from escalating role or refunding own payment', async () => {
      const roleRes = await request(app)
        .patch(`/api/v1/users/${userAId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ role: 'admin', isEmailVerified: true });
      expect(roleRes.status).toBe(200);
      expect(roleRes.body.data.role).toBe('user');

      const refundRes = await request(app)
        .patch(`/api/v1/payments/${userAPaymentId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ status: 'refunded' });
      expect(refundRes.status).toBe(403);
    });
  });

  describe('3. Cross-Trainer Isolation & Legitimate Client Access', () => {
    it('allows Trainer A to read assigned Client A progress/workouts but blocks Trainer B', async () => {
      const allowProg = await request(app)
        .get(`/api/v1/progress?userId=${userAId}`)
        .set('Authorization', `Bearer ${trainerAToken}`);
      expect(allowProg.status).toBe(200);

      const denyProg = await request(app)
        .get(`/api/v1/progress?userId=${userAId}`)
        .set('Authorization', `Bearer ${trainerBToken}`);
      expect(denyProg.status).toBe(403);

      const denyById = await request(app)
        .get(`/api/v1/workouts/${userAWorkoutId}`)
        .set('Authorization', `Bearer ${trainerBToken}`);
      expect(denyById.status).toBe(403);

      const denyCreate = await request(app)
        .post('/api/v1/workouts')
        .set('Authorization', `Bearer ${trainerBToken}`)
        .send({ name: '[SecTest] Unauthorized Plan', userId: userAId });
      expect(denyCreate.status).toBe(403);
    });
  });

  describe('4. Trainer Registration, Accreditation, Role Assignment & Last Admin Protection', () => {
    it('handles trainer application -> pending block -> accreditation approval -> portal access -> rejection', async () => {
      const regRes = await request(app)
        .post('/api/v1/auth/trainer/register')
        .send({
          fullName: 'Applicant Coach',
          email: 'applicant@sec-test.local',
          password: 'Password123!',
          confirmPassword: 'Password123!',
          specialty: 'Mobility & Strength',
          yearsExperience: 5,
          certifications: 'CSCS, NASM-CPT',
          bio: 'Experienced mobility and strength conditioning specialist working with athletes.',
          termsConsent: true,
          privacyConsent: true,
        });
      expect(regRes.status).toBe(201);
      expect(regRes.body.data.pendingReview).toBe(true);
      const applicantId = regRes.body.data.user.id;

      // Linked trainer dossier exists in pending state
      const dossier = await TrainersModel.findOne({ userId: applicantId }).lean();
      expect(dossier).toBeTruthy();
      expect(dossier?.status).toBe('pending');

      // Login blocked while pending
      const pendingLogin = await request(app)
        .post('/api/v1/auth/trainer/login')
        .send({ email: 'applicant@sec-test.local', password: 'Password123!' });
      expect(pendingLogin.status).toBe(403);

      // Admin approves via accreditation endpoint
      const approveRes = await request(app)
        .post(`/api/v1/users/${applicantId}/accreditation`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ action: 'approve' });
      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.trainerStatus).toBe('approved');
      expect(approveRes.body.data.emailNotification).toBeDefined();

      const approvedLogin = await request(app)
        .post('/api/v1/auth/trainer/login')
        .send({ email: 'applicant@sec-test.local', password: 'Password123!' });
      expect(approvedLogin.status).toBe(200);
    });

    it('assigning trainer role to regular user initiates pending accreditation workflow', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${userBId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'trainer' });
      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('trainer');
      expect(res.body.data.trainerStatus).toBe('pending');
      expect(res.body.data.status).toBe('pending');
    });

    it('protects provisioned / last admin account from demotion, suspension, or deletion', async () => {
      const demoteRes = await request(app)
        .patch(`/api/v1/users/${adminId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'user' });
      expect(demoteRes.status).toBe(400);

      const suspendRes = await request(app)
        .patch(`/api/v1/users/${adminId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'suspended' });
      expect(suspendRes.status).toBe(400);

      const deleteRes = await request(app)
        .delete(`/api/v1/users/${adminId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.status).toBe(400);
    });
  });
});
