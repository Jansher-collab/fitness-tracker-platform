import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { FoodModel } from '../../src/modules/food/models/food.model';
import { ExercisesModel } from '../../src/modules/exercises/models/exercises.model';
import { ReviewsModel } from '../../src/modules/reviews/models/reviews.model';
import { ChallengesModel } from '../../src/modules/challenges/models/challenges.model';
import { CommunityModel } from '../../src/modules/community/models/community.model';
import { ContentModel } from '../../src/modules/content/models/content.model';
import { SettingsModel } from '../../src/modules/settings/models/settings.model';
import { SubscriptionsModel } from '../../src/modules/subscriptions/models/subscriptions.model';
import { WorkoutsModel } from '../../src/modules/workouts/models/workouts.model';
import { MealsModel } from '../../src/modules/meals/models/meals.model';
import { AppointmentsModel } from '../../src/modules/appointments/models/appointments.model';
import { MessagesModel } from '../../src/modules/messages/models/messages.model';
import { TrainersModel } from '../../src/modules/trainers/models/trainers.model';
import { RefreshTokenModel } from '../../src/modules/auth/models/refresh-token.model';
import { seedAdminUser } from '../../src/database/seedAdmin';
import { hashPassword } from '../../src/utils/password';

jest.setTimeout(45000);

async function cleanupPhase4TestData() {
  await Promise.all([
    UsersModel.deleteMany({ email: { $regex: /@p4-sec\.local$/ } }),
    TrainersModel.deleteMany({ 'metadata.email': { $regex: /@p4-sec\.local$/ } }),
    FoodModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    ExercisesModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    ReviewsModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    ChallengesModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    CommunityModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    ContentModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    SettingsModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    SubscriptionsModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    WorkoutsModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    MealsModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    AppointmentsModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
    MessagesModel.deleteMany({ name: { $regex: /\[P4Sec\]/ } }),
  ]);
}

describe('Phase 4: RBAC, IDOR & Security Regression Suite', () => {
  let adminToken: string;
  let userAToken: string;
  let userAId: string;
  let userBToken: string;
  let userBId: string;
  let trainerAToken: string;
  let trainerAId: string;
  let trainerBToken: string;
  let trainerBId: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, { runtimeAdapters: { os } } as any);
    }

    await cleanupPhase4TestData();
    await seedAdminUser();

    const adminLogin = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: ENV.ADMIN_EMAIL, password: ENV.ADMIN_PASSWORD });
    adminToken = adminLogin.body.data.tokens.accessToken;

    const pass = await hashPassword('Pass123!');
    const trainerA = await UsersModel.create({
      fullName: 'P4 Trainer A',
      name: 'P4 Trainer A',
      email: 'trainera@p4-sec.local',
      password: pass,
      role: 'trainer',
      trainerStatus: 'approved',
      status: 'active',
      isEmailVerified: true,
    });
    trainerAId = trainerA._id.toString();

    const trainerB = await UsersModel.create({
      fullName: 'P4 Trainer B',
      name: 'P4 Trainer B',
      email: 'trainerb@p4-sec.local',
      password: pass,
      role: 'trainer',
      trainerStatus: 'approved',
      status: 'active',
      isEmailVerified: true,
    });
    trainerBId = trainerB._id.toString();

    const userA = await UsersModel.create({
      fullName: 'P4 User A',
      name: 'P4 User A',
      email: 'usera@p4-sec.local',
      password: pass,
      role: 'user',
      trainerId: trainerA._id as any,
      status: 'active',
      isEmailVerified: true,
    });
    userAId = userA._id.toString();

    const userB = await UsersModel.create({
      fullName: 'P4 User B',
      name: 'P4 User B',
      email: 'userb@p4-sec.local',
      password: pass,
      role: 'user',
      status: 'active',
      isEmailVerified: true,
    });
    userBId = userB._id.toString();

    userAToken = (
      await request(app).post('/api/v1/auth/login').send({ email: 'usera@p4-sec.local', password: 'Pass123!' })
    ).body.data.tokens.accessToken;
    userBToken = (
      await request(app).post('/api/v1/auth/login').send({ email: 'userb@p4-sec.local', password: 'Pass123!' })
    ).body.data.tokens.accessToken;
    trainerAToken = (
      await request(app).post('/api/v1/auth/trainer/login').send({ email: 'trainera@p4-sec.local', password: 'Pass123!' })
    ).body.data.tokens.accessToken;
    trainerBToken = (
      await request(app).post('/api/v1/auth/trainer/login').send({ email: 'trainerb@p4-sec.local', password: 'Pass123!' })
    ).body.data.tokens.accessToken;
  });

  afterAll(async () => {
    await cleanupPhase4TestData();
    await mongoose.disconnect();
  });

  describe('1. Catalog & Search Privacy (Food & Exercises)', () => {
    it('prevents unauthenticated and cross-user leakage of private custom foods and exercises', async () => {
      const foodRes = await request(app)
        .post('/api/v1/food')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          name: '[P4Sec] Secret Custom Shake',
          status: 'active',
          metadata: { calories: 420, isSharedFood: true },
        });
      expect(foodRes.status).toBe(201);
      expect(foodRes.body.data.metadata?.isSharedFood).toBeUndefined();
      const privateFoodId = foodRes.body.data._id;

      const exerciseRes = await request(app)
        .post('/api/v1/exercises')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          name: '[P4Sec] Secret Custom Drill',
          status: 'active',
          metadata: { isSharedExercise: true },
        });
      expect(exerciseRes.status).toBe(201);
      expect(exerciseRes.body.data.metadata?.isSharedExercise).toBeUndefined();
      const privateExerciseId = exerciseRes.body.data._id;

      // Unauthenticated GET list & GET by ID must not leak User A's private records
      const unauthFoods = await request(app).get('/api/v1/food?search=P4Sec');
      expect(unauthFoods.status).toBe(200);
      expect(unauthFoods.body.data.some((f: any) => f._id === privateFoodId)).toBe(false);

      const unauthFoodById = await request(app).get(`/api/v1/food/${privateFoodId}`);
      expect(unauthFoodById.status).toBe(403);

      const unauthExercises = await request(app).get('/api/v1/exercises?search=P4Sec');
      expect(unauthExercises.status).toBe(200);
      expect(unauthExercises.body.data.some((e: any) => e._id === privateExerciseId)).toBe(false);

      const unauthExerciseById = await request(app).get(`/api/v1/exercises/${privateExerciseId}`);
      expect(unauthExerciseById.status).toBe(403);

      // User B search must not discover User A's private food or exercise
      const searchB = await request(app)
        .get('/api/v1/search?q=P4Sec&type=all')
        .set('Authorization', `Bearer ${userBToken}`);
      expect(searchB.status).toBe(200);
      expect(searchB.body.data.some((item: any) => item._id === privateFoodId || item._id === privateExerciseId)).toBe(
        false
      );
    });
  });

  describe('2. Reviews RBAC & Moderation Integrity', () => {
    it('blocks trainers from forging, editing ratings, or deleting client reviews', async () => {
      const forgedTrainerReview = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${trainerAToken}`)
        .send({
          name: '[P4Sec] Self Review',
          trainerId: trainerAId,
          description: 'Five stars!',
          metadata: { rating: 5 },
        });
      expect(forgedTrainerReview.status).toBe(403);

      const userReview = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          name: '[P4Sec] User A Review',
          trainerId: trainerAId,
          description: 'Great coaching mechanics.',
          status: 'hidden',
          metadata: { rating: 4 },
        });
      expect(userReview.status).toBe(201);
      expect(userReview.body.data.status).toBe('approved');
      const reviewId = userReview.body.data._id;

      // Trainer cannot alter rating or description
      const trainerEditRating = await request(app)
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${trainerAToken}`)
        .send({ description: 'Rewritten by trainer', 'metadata.rating': 5 });
      expect(trainerEditRating.status).toBe(403);

      // Trainer CAN publish a reply
      const trainerReply = await request(app)
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${trainerAToken}`)
        .send({ 'metadata.trainerReply': 'Thank you for your hard work!' });
      expect(trainerReply.status).toBe(200);
      expect(trainerReply.body.data.metadata.trainerReply).toBe('Thank you for your hard work!');
      expect(trainerReply.body.data.metadata.rating).toBe(4);

      // Trainer CANNOT delete client review
      const trainerDelete = await request(app)
        .delete(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${trainerAToken}`);
      expect(trainerDelete.status).toBe(403);

      // Admin hides review; non-admin cannot fetch it by ID or unhide it
      const adminHide = await request(app)
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'hidden' });
      expect(adminHide.status).toBe(200);

      const hiddenGet = await request(app)
        .get(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${userBToken}`);
      expect(hiddenGet.status).toBe(404);

      await request(app)
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ status: 'approved' });
      const stillHidden = await ReviewsModel.findById(reviewId).lean();
      expect(stillHidden?.status).toBe('hidden');
    });
  });

  describe('3. Challenges, Community, Content & Settings Access Controls', () => {
    it('restricts challenge authoring to admins and blocks participation in inactive challenges', async () => {
      const userCreate = await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ name: '[P4Sec] Rogue Challenge' });
      expect(userCreate.status).toBe(403);

      const adminChallenge = await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: '[P4Sec] Admin Challenge',
          status: 'inactive',
          metadata: { participants: [{ userId: userAId, name: 'PrivateUser' }] },
        });
      expect(adminChallenge.status).toBe(201);
      const challengeId = adminChallenge.body.data._id;

      const unauthGet = await request(app).get(`/api/v1/challenges/${challengeId}`);
      expect(unauthGet.status).toBe(200);
      expect(unauthGet.body.data.metadata?.participants).toBeUndefined();

      const joinInactive = await request(app)
        .post(`/api/v1/challenges/${challengeId}/join`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ joined: true });
      expect(joinInactive.status).toBe(409);
    });

    it('prevents community post authors from un-hiding moderated posts and hides draft content/inactive settings', async () => {
      const postRes = await request(app)
        .post('/api/v1/community')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ name: '[P4Sec] Community Post', description: 'Initial post' });
      expect(postRes.status).toBe(201);
      const postId = postRes.body.data._id;

      await request(app)
        .patch(`/api/v1/community/${postId}/moderate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'hidden' });

      await request(app)
        .patch(`/api/v1/community/${postId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ status: 'active' });
      const moderatedPost = await CommunityModel.findById(postId).lean();
      expect(moderatedPost?.status).toBe('hidden');

      const likeHidden = await request(app)
        .post(`/api/v1/community/${postId}/like`)
        .set('Authorization', `Bearer ${userBToken}`);
      expect(likeHidden.status).toBe(404);

      const draftContent = await ContentModel.create({ name: '[P4Sec] Draft Article', status: 'draft' });
      const unauthDraft = await request(app).get(`/api/v1/content/${draftContent._id}`);
      expect(unauthDraft.status).toBe(404);

      const inactiveSetting = await SettingsModel.create({ name: '[P4Sec] Internal Setting', status: 'inactive' });
      const unauthSetting = await request(app).get(`/api/v1/settings/${inactiveSetting._id}`);
      expect(unauthSetting.status).toBe(404);
    });
  });

  describe('4. Subscription Tampering, Ownership Hijacking & Trainer Isolation', () => {
    it('blocks subscription price/status tampering and personal record template escalation', async () => {
      const sub = await SubscriptionsModel.create({
        name: '[P4Sec] Member Plan',
        userId: userAId,
        status: 'cancelled',
        metadata: { price: 49, planCode: 'PRO_M' },
      });

      const activateBypass = await request(app)
        .patch(`/api/v1/subscriptions/${sub._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ status: 'active' });
      expect(activateBypass.status).toBe(403);

      const priceTamper = await request(app)
        .patch(`/api/v1/subscriptions/${sub._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ metadata: { price: 0, planCode: 'FREE' } });
      expect(priceTamper.status).toBe(200);
      expect(priceTamper.body.data.metadata.price).toBe(49);

      const workout = await WorkoutsModel.create({
        name: '[P4Sec] User A Workout',
        userId: userAId,
        status: 'active',
      });
      await request(app)
        .patch(`/api/v1/workouts/${workout._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ userId: userBId, metadata: { isPlatformTemplate: true } });
      const updatedWorkout = await WorkoutsModel.findById(workout._id).lean();
      expect(String(updatedWorkout?.userId)).toBe(userAId);
      expect(updatedWorkout?.metadata?.isPlatformTemplate).toBeUndefined();
    });

    it('blocks unassigned trainers from creating appointments or legacy messages for unrelated users', async () => {
      const apptRes = await request(app)
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${trainerBToken}`)
        .send({ name: '[P4Sec] Unauthorized Appt', userId: userAId });
      expect(apptRes.status).toBe(403);

      const msgRes = await request(app)
        .post('/api/v1/messages')
        .set('Authorization', `Bearer ${trainerBToken}`)
        .send({ name: '[P4Sec] Unauthorized Msg', userId: userAId, body: 'Hello unrelated user' });
      expect(msgRes.status).toBe(403);
    });
  });

  describe('5. Immediate Session & Token Revocation on Suspension or Trainer Revocation', () => {
    it('immediately blocks existing tokens and revokes refresh sessions when user is suspended or trainer is revoked', async () => {
      const pass = await hashPassword('Pass123!');
      const tempUser = await UsersModel.create({
        fullName: 'Temp Suspend User',
        email: 'tempsuspend@p4-sec.local',
        password: pass,
        role: 'user',
        status: 'active',
        isEmailVerified: true,
      });
      const userLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'tempsuspend@p4-sec.local', password: 'Pass123!' });
      const tempUserToken = userLogin.body.data.tokens.accessToken;

      const suspendRes = await request(app)
        .patch(`/api/v1/users/${tempUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'suspended' });
      expect(suspendRes.status).toBe(200);
      expect(suspendRes.body.data.verificationToken).toBeUndefined();

      const blockedUserReq = await request(app)
        .get('/api/v1/goals')
        .set('Authorization', `Bearer ${tempUserToken}`);
      expect(blockedUserReq.status).toBe(403);

      const activeUserSessions = await RefreshTokenModel.countDocuments({
        userId: tempUser._id,
        revokedAt: null,
      });
      expect(activeUserSessions).toBe(0);

      // Revoked trainer token is immediately rejected
      const tempTrainer = await UsersModel.create({
        fullName: 'Temp Revoke Trainer',
        email: 'temprevoke@p4-sec.local',
        password: pass,
        role: 'trainer',
        trainerStatus: 'approved',
        status: 'active',
        isEmailVerified: true,
      });
      const trainerLogin = await request(app)
        .post('/api/v1/auth/trainer/login')
        .send({ email: 'temprevoke@p4-sec.local', password: 'Pass123!' });
      const tempTrainerToken = trainerLogin.body.data.tokens.accessToken;

      const revokeRes = await request(app)
        .post(`/api/v1/users/${tempTrainer._id}/accreditation`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ action: 'revoke', reason: 'Audit check' });
      expect(revokeRes.status).toBe(200);

      const blockedTrainerReq = await request(app)
        .get('/api/v1/workouts')
        .set('Authorization', `Bearer ${tempTrainerToken}`);
      expect(blockedTrainerReq.status).toBe(403);

      const activeTrainerSessions = await RefreshTokenModel.countDocuments({
        userId: tempTrainer._id,
        revokedAt: null,
      });
      expect(activeTrainerSessions).toBe(0);
    });
  });
});
