import request from 'supertest';
import { app } from '../../src/app';
import * as mongodb from '../../src/database/mongodb';
import { generateAccessToken } from '../../src/utils/token';
import { UsersModel } from '../../src/modules/users/models/users.model';

const TRAINER_ID = '507f1f77bcf86cd799439012';

describe('activity log authorization', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    jest.spyOn(mongodb, 'isDatabaseReady').mockReturnValue(true);
    // The hardened auth middleware performs a per-request account lookup when
    // the database is available. Provide deterministic accounts for these tests.
    jest.spyOn(UsersModel, 'findById').mockImplementation((id: any) => {
      const userId = String(id);
      const account =
        userId === TRAINER_ID
          ? {
              _id: userId,
              email: 'trainer@test.local',
              role: 'trainer',
              status: 'active',
              trainerStatus: 'approved',
              isEmailVerified: true,
            }
          : {
              _id: userId,
              email: 'user@test.local',
              role: 'user',
              status: 'active',
              isEmailVerified: true,
            };
      return { select: () => ({ lean: async () => account }) } as any;
    });
  });

  it('rejects unauthenticated activity log access', async () => {
    const res = await request(app).get('/api/v1/activity-logs');

    expect(res.status).toBe(401);
  });

  it('rejects non-admin activity log access', async () => {
    const token = generateAccessToken({
      userId: '507f1f77bcf86cd799439011',
      email: 'user@test.local',
      role: 'user',
      isEmailVerified: true,
    });

    const res = await request(app)
      .get('/api/v1/activity-logs')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it('rejects non-admin activity log writes', async () => {
    const token = generateAccessToken({
      userId: '507f1f77bcf86cd799439012',
      email: 'trainer@test.local',
      role: 'trainer',
      isEmailVerified: true,
    });

    const res = await request(app)
      .post('/api/v1/activity-logs')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Forged', title: 'Forged activity' });

    expect(res.status).toBe(403);
  });
});
