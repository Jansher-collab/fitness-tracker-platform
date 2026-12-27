import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { TutorialsModel } from '../../src/modules/tutorials/models/tutorials.model';
import { generateAccessToken } from '../../src/utils/token';

jest.setTimeout(45000);

const tags = {
  userEmail: 'tutorial.member@tutorial-test.local',
  trainerEmail: 'tutorial.coach@tutorial-test.local',
  adminEmail: 'tutorial.admin@tutorial-test.local',
};

describe('Public and fitness tutorial workflows', () => {
  let userToken: string;
  let trainerToken: string;
  let adminToken: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, { runtimeAdapters: { os } } as any);
    }

    await UsersModel.deleteMany({ email: { $regex: /@tutorial-test\.local$/ } });
    await TutorialsModel.deleteMany({ title: { $regex: /^\[Tutorial Test\]/ } });

    const [member, coach, admin] = await Promise.all([
      UsersModel.create({
        fullName: 'Tutorial Member',
        email: tags.userEmail,
        password: 'test-only-password',
        role: 'user',
        isEmailVerified: true,
        status: 'active',
      }),
      UsersModel.create({
        fullName: 'Tutorial Coach',
        email: tags.trainerEmail,
        password: 'test-only-password',
        role: 'trainer',
        trainerStatus: 'approved',
        status: 'active',
        isEmailVerified: true,
      }),
      UsersModel.create({
        fullName: 'Tutorial Admin',
        email: tags.adminEmail,
        password: 'test-only-password',
        role: 'admin',
        status: 'active',
        isEmailVerified: true,
      }),
    ]);

    userToken = generateAccessToken({
      userId: member._id.toString(),
      email: tags.userEmail,
      role: 'user',
      isEmailVerified: true,
    });
    trainerToken = generateAccessToken({
      userId: coach._id.toString(),
      email: tags.trainerEmail,
      role: 'trainer',
      isEmailVerified: true,
    });
    adminToken = generateAccessToken({
      userId: admin._id.toString(),
      email: tags.adminEmail,
      role: 'admin',
      isEmailVerified: true,
    });
  }, 45000);

  afterAll(async () => {
    await UsersModel.deleteMany({ email: { $regex: /@tutorial-test\.local$/ } });
    await TutorialsModel.deleteMany({ title: { $regex: /^\[Tutorial Test\]/ } });
    await mongoose.disconnect();
  }, 30000);

  it('rejects unauthorized write attempts and unsafe video URLs', async () => {
    const payload = {
      title: '[Tutorial Test] Unauthorized',
      category: 'Getting Started',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      audience: 'public',
    };

    expect((await request(app).post('/api/v1/tutorials').send(payload)).status).toBe(401);
    expect((await request(app).post('/api/v1/tutorials').set(auth(userToken)).send(payload)).status).toBe(403);

    const badUrl = await request(app)
      .post('/api/v1/tutorials')
      .set(auth(adminToken))
      .send({ ...payload, videoUrl: 'https://example.com/video.mp4' });
    expect(badUrl.status).toBe(400);
    expect(badUrl.body.message).toMatch(/YouTube|valid/i);
  });

  it('forces trainer submissions to pending fitness and hides them from members', async () => {
    const created = await request(app)
      .post('/api/v1/tutorials')
      .set(auth(trainerToken))
      .send({
        title: '[Tutorial Test] Trainer Squat Demo',
        description: 'Pending exercise demonstration',
        category: 'Exercise Demonstration',
        videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
        audience: 'public',
        status: 'approved',
      });

    expect(created.status).toBe(201);
    expect(created.body.data.audience).toBe('fitness');
    expect(created.body.data.status).toBe('pending');
    expect(created.body.data.videoId).toBe('dQw4w9WgXcQ');

    const memberView = await request(app).get('/api/v1/tutorials?audience=fitness');
    expect(memberView.status).toBe(200);
    expect(memberView.body.data.some((item: any) => item.title.includes('Trainer Squat Demo'))).toBe(false);

    const adminView = await request(app)
      .get('/api/v1/tutorials?audience=fitness&all=true')
      .set(auth(adminToken));
    expect(adminView.body.data.some((item: any) => item.status === 'pending')).toBe(true);

    const trainerView = await request(app)
      .get('/api/v1/tutorials?audience=fitness&mine=true')
      .set(auth(trainerToken));
    expect(trainerView.body.data.some((item: any) => item.title.includes('Trainer Squat Demo'))).toBe(true);

    const hiddenDetail = await request(app).get(`/api/v1/tutorials/${created.body.data._id}`);
    expect(hiddenDetail.status).toBe(404);

    // Admin-only mutations remain blocked for trainers and members.
    const id = created.body.data._id;
    expect((await request(app).patch(`/api/v1/tutorials/${id}`).set(auth(trainerToken)).send({ title: 'Nope' })).status).toBe(403);
    expect((await request(app).post(`/api/v1/tutorials/${id}/review`).set(auth(userToken)).send({ decision: 'approve' })).status).toBe(403);
    expect((await request(app).delete(`/api/v1/tutorials/${id}`).set(auth(trainerToken))).status).toBe(403);
  });

  it('rejects then approves a submission and only exposes approved videos', async () => {
    const created = await request(app)
      .post('/api/v1/tutorials')
      .set(auth(trainerToken))
      .send({
        title: '[Tutorial Test] Nutrition Video',
        category: 'Diet & Nutrition',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      });
    const id = created.body.data._id;

    const rejected = await request(app)
      .post(`/api/v1/tutorials/${id}/review`)
      .set(auth(adminToken))
      .send({ decision: 'reject', reason: 'Please add captions.' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.status).toBe('rejected');
    expect(rejected.body.data.rejectionReason).toBe('Please add captions.');

    const trainerView = await request(app)
      .get('/api/v1/tutorials?audience=fitness&mine=true')
      .set(auth(trainerToken));
    expect(trainerView.body.data.find((item: any) => item._id === id).rejectionReason).toBe('Please add captions.');

    const approved = await request(app)
      .post(`/api/v1/tutorials/${id}/review`)
      .set(auth(adminToken))
      .send({ decision: 'approve' });
    expect(approved.body.data.status).toBe('approved');

    const memberView = await request(app).get('/api/v1/tutorials?audience=fitness&search=Nutrition%20Video');
    expect(memberView.body.data.some((item: any) => item._id === id)).toBe(true);
  });

  it('publishes, unpublishes and deletes public tutorials through admin-only routes', async () => {
    const created = await request(app)
      .post('/api/v1/tutorials')
      .set(auth(adminToken))
      .send({
        title: '[Tutorial Test] Registration Guide',
        description: 'How to register',
        category: 'Registration',
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        audience: 'public',
        status: 'published',
      });
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    const publicView = await request(app).get('/api/v1/tutorials?audience=public&search=Registration%20Guide');
    expect(publicView.body.data.some((item: any) => item._id === id)).toBe(true);

    const unpublished = await request(app)
      .patch(`/api/v1/tutorials/${id}`)
      .set(auth(adminToken))
      .send({
        title: '[Tutorial Test] Registration Guide',
        category: 'Registration',
        videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
        audience: 'public',
        status: 'unpublished',
      });
    expect(unpublished.body.data.status).toBe('unpublished');

    const hidden = await request(app).get('/api/v1/tutorials?audience=public&search=Registration%20Guide');
    expect(hidden.body.data.some((item: any) => item._id === id)).toBe(false);

    const deleted = await request(app).delete(`/api/v1/tutorials/${id}`).set(auth(adminToken));
    expect(deleted.status).toBe(200);
    expect((await request(app).get(`/api/v1/tutorials/${id}`)).status).toBe(404);
  });
});
