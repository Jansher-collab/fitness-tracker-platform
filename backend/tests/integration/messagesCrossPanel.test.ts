import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { MessagesModel } from '../../src/modules/messages/models/messages.model';
import { NotificationsModel } from '../../src/modules/notifications/models/notifications.model';
import { generateAccessToken } from '../../src/utils/token';

jest.setTimeout(45000);

describe('Cross-panel messaging integration (User <-> Trainer)', () => {
  let userId: string;
  let unrelatedUserId: string;
  let trainerId: string;
  let userToken: string;
  let trainerToken: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, { runtimeAdapters: { os } } as any);
    }

    await UsersModel.deleteMany({ email: { $regex: /@msg-cross-test\.local$/ } });

    const [member, stranger, coach] = await Promise.all([
      UsersModel.create({
        fullName: 'Messaging Member',
        email: 'member@msg-cross-test.local',
        password: 'test-only-password',
        role: 'user',
        isEmailVerified: true,
        status: 'active',
      }),
      UsersModel.create({
        fullName: 'Unrelated Member',
        email: 'stranger@msg-cross-test.local',
        password: 'test-only-password',
        role: 'user',
        isEmailVerified: true,
        status: 'active',
      }),
      UsersModel.create({
        fullName: 'Messaging Coach',
        email: 'coach@msg-cross-test.local',
        password: 'test-only-password',
        role: 'trainer',
        trainerStatus: 'approved',
        status: 'active',
        isEmailVerified: true,
      }),
    ]);

    userId = member._id.toString();
    unrelatedUserId = stranger._id.toString();
    trainerId = coach._id.toString();

    await MessagesModel.deleteMany({ $or: [{ senderId: userId }, { recipientId: trainerId }] });
    await NotificationsModel.deleteMany({ userId: { $in: [userId, trainerId] } });

    userToken = generateAccessToken({
      userId,
      email: 'member@msg-cross-test.local',
      role: 'user',
      isEmailVerified: true,
    });
    trainerToken = generateAccessToken({
      userId: trainerId,
      email: 'coach@msg-cross-test.local',
      role: 'trainer',
      isEmailVerified: true,
    });
  }, 45000);

  afterAll(async () => {
    await MessagesModel.deleteMany({ $or: [{ senderId: userId }, { recipientId: trainerId }] });
    await NotificationsModel.deleteMany({ userId: { $in: [userId, trainerId] } });
    await UsersModel.deleteMany({ email: { $regex: /@msg-cross-test\.local$/ } });
  });

  it('allows a member without prior assignment to message an approved trainer and lets the trainer read & reply', async () => {
    // 1. Member sends first message via /messages/send
    const sendRes = await request(app)
      .post('/api/v1/messages/send')
      .set(auth(userToken))
      .send({ recipientId: trainerId, body: 'Hi coach, can we review my squat plan?' });
    expect(sendRes.status).toBe(201);
    const conversationId = sendRes.body.data.conversationId;
    expect(conversationId).toBeTruthy();

    // Notification emitted to trainer
    const trainerNotif = await NotificationsModel.findOne({
      userId: trainerId,
      'metadata.conversationId': conversationId,
    });
    expect(trainerNotif).toBeTruthy();

    // 2. Trainer sees conversation in /messages/conversations
    const convsRes = await request(app)
      .get('/api/v1/messages/conversations')
      .set(auth(trainerToken));
    expect(convsRes.status).toBe(200);
    expect(convsRes.body.data.some((c: any) => c.conversationId === conversationId)).toBe(true);

    // 3. Trainer can read thread via GET /messages?trainerId=...&userId=... (even without prior assignment)
    const listRes = await request(app)
      .get(`/api/v1/messages?trainerId=${trainerId}&userId=${userId}`)
      .set(auth(trainerToken));
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);

    // 4. Trainer replies via POST /messages (used by MessagesCommunicationPage)
    const replyRes = await request(app)
      .post('/api/v1/messages')
      .set(auth(trainerToken))
      .send({
        userId,
        trainerId,
        description: 'Absolutely! Share your working weights.',
        metadata: { senderRole: 'trainer', text: 'Absolutely! Share your working weights.' },
      });
    expect(replyRes.status).toBe(201);

    // Notification emitted to user
    const userNotif = await NotificationsModel.findOne({
      userId,
      'metadata.conversationId': conversationId,
    });
    expect(userNotif).toBeTruthy();

    // 5. Trainer still cannot query messages for an unrelated user with no conversation or assignment
    const forbiddenRes = await request(app)
      .get(`/api/v1/messages?trainerId=${trainerId}&userId=${unrelatedUserId}`)
      .set(auth(trainerToken));
    expect(forbiddenRes.status).toBe(403);
  });
});
