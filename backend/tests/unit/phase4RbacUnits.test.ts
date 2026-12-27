import request from 'supertest';
import { app } from '../../src/app';
import * as mongoModule from '../../src/database/mongodb';
import { generateAccessToken } from '../../src/utils/token';
import { optionalAuthenticate } from '../../src/middlewares/auth.middleware';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { AppointmentsModel } from '../../src/modules/appointments/models/appointments.model';
import { appointmentsService } from '../../src/modules/appointments/services/appointments.service';
import { PaymentsModel } from '../../src/modules/payments/models/payments.model';
import { paymentsService } from '../../src/modules/payments/services/payments.service';
import { usersService } from '../../src/modules/users/services/users.service';
import { messagesService } from '../../src/modules/messages/services/messages.service';
import { challengesService } from '../../src/modules/challenges/services/challenges.service';

const ADMIN_ID = '507f1f77bcf86cd799439011';
const USER_ID = '507f1f77bcf86cd799439012';
const TRAINER_ID = '507f1f77bcf86cd799439013';

const accountFixtures: Record<string, Record<string, any>> = {
  [ADMIN_ID]: {
    _id: ADMIN_ID,
    email: 'admin@test.local',
    role: 'admin',
    status: 'active',
    isEmailVerified: true,
    metadata: {},
  },
  [USER_ID]: {
    _id: USER_ID,
    email: 'athlete@test.local',
    role: 'user',
    status: 'active',
    isEmailVerified: true,
    metadata: {},
  },
  [TRAINER_ID]: {
    _id: TRAINER_ID,
    email: 'coach@test.local',
    role: 'trainer',
    status: 'active',
    trainerStatus: 'approved',
    isEmailVerified: true,
    metadata: {},
  },
};

function accountFor(userId: string): Record<string, any> {
  return (
    accountFixtures[userId] || {
      _id: userId,
      email: 'other@test.local',
      role: 'user',
      status: 'active',
      isEmailVerified: true,
      metadata: {},
    }
  );
}

// Supports both `await UsersModel.findById(id)` (controllers) and
// `UsersModel.findById(id).select(...).lean()` (auth middleware).
function userQuery(account: Record<string, any>): any {
  const query: any = {
    select: () => query,
    lean: () => Promise.resolve(account),
    exec: () => Promise.resolve(account),
    then: (resolve: any, reject: any) => Promise.resolve(account).then(resolve, reject),
    catch: (reject: any) => Promise.resolve(account).catch(reject),
  };
  return query;
}

describe('Phase 4 RBAC & Security Unit Regression Suite', () => {
  const adminToken = generateAccessToken({
    userId: ADMIN_ID,
    email: 'admin@test.local',
    role: 'admin',
    isEmailVerified: true,
  });

  const userToken = generateAccessToken({
    userId: USER_ID,
    email: 'athlete@test.local',
    role: 'user',
    isEmailVerified: true,
  });

  const trainerToken = generateAccessToken({
    userId: TRAINER_ID,
    email: 'coach@test.local',
    role: 'trainer',
    isEmailVerified: true,
  });

  beforeEach(() => {
    jest.spyOn(mongoModule, 'isDatabaseReady').mockReturnValue(true);
    jest
      .spyOn(UsersModel, 'findById')
      .mockImplementation((id: any) => userQuery(accountFor(String(id))));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('enforces single-admin policy when provisioning a second admin via POST /api/v1/users', async () => {
    jest.spyOn(UsersModel, 'findOne').mockResolvedValue(null as any);
    jest.spyOn(UsersModel, 'exists').mockResolvedValue({ _id: '507f1f77bcf86cd799439011' } as any);

    const res = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Second Admin',
        email: 'second.admin@test.local',
        password: 'Password123!',
        role: 'admin',
      });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/Single administrator policy/i);
  });

  it('enforces single-admin policy when promoting another user to admin via PATCH /api/v1/users/:id', async () => {
    jest.spyOn(UsersModel, 'exists').mockResolvedValue({ _id: ADMIN_ID } as any);

    const res = await request(app)
      .patch('/api/v1/users/507f1f77bcf86cd799439012')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/Single administrator policy/i);
  });

  it('prevents trainers from self-settling payout requests as paid via POST /api/v1/payments', async () => {
    const createSpy = jest.spyOn(paymentsService, 'create').mockImplementation(async (payload: any) => ({
      _id: '507f1f77bcf86cd799439099',
      ...payload,
    }));

    const res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        name: 'Self Settled Payout',
        status: 'paid',
        amount: 500,
      });

    expect(res.status).toBe(201);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        trainerId: '507f1f77bcf86cd799439013',
        status: 'pending',
      })
    );
  });

  it('blocks non-admin users and trainers from deleting payment ledger records via DELETE /api/v1/payments/:id', async () => {
    const removeSpy = jest.spyOn(paymentsService, 'remove').mockResolvedValue({} as any);

    const userDel = await request(app)
      .delete('/api/v1/payments/507f1f77bcf86cd799439099')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDel.status).toBe(403);

    const trainerDel = await request(app)
      .delete('/api/v1/payments/507f1f77bcf86cd799439099')
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(trainerDel.status).toBe(403);
    expect(removeSpy).not.toHaveBeenCalled();

    const adminDel = await request(app)
      .delete('/api/v1/payments/507f1f77bcf86cd799439099')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDel.status).toBe(200);
    expect(removeSpy).toHaveBeenCalledWith('507f1f77bcf86cd799439099');
  });

  it('blocks legacy trainer POST /api/v1/messages without body to non-assigned recipients', async () => {
    jest.spyOn(UsersModel, 'exists').mockResolvedValue(null as any);
    jest.spyOn(AppointmentsModel, 'exists').mockResolvedValue(null as any);
    const createSpy = jest.spyOn(messagesService, 'create').mockResolvedValue({} as any);

    const res = await request(app)
      .post('/api/v1/messages')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        name: 'Metadata Only Note',
        userId: '507f1f77bcf86cd799439088',
      });

    expect(res.status).toBe(403);
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('excludes hidden and draft challenges from non-admin leaderboard queries', async () => {
    const findAllSpy = jest.spyOn(challengesService, 'findAll').mockResolvedValue([]);

    const res = await request(app)
      .get('/api/v1/challenges/leaderboard')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(findAllSpy).toHaveBeenCalledWith(
      { status: { $nin: ['hidden', 'deleted', 'draft'] } },
      { skip: 0, limit: 500 }
    );
  });

  it('keeps GET /api/v1/users scoped to approved active trainers for unauthenticated callers', async () => {
    const findAllSpy = jest.spyOn(usersService, 'findAll').mockResolvedValue([]);

    const res = await request(app).get('/api/v1/users');

    expect(res.status).toBe(200);
    expect(findAllSpy).toHaveBeenCalledWith(
      {
        role: 'trainer',
        trainerStatus: 'approved',
        status: 'active',
      },
      { skip: 0, limit: 50 }
    );
  });

  it('keeps non-admin member creation out of /api/v1/payments (403)', async () => {
    jest.spyOn(PaymentsModel, 'create').mockResolvedValue({} as any);
    const res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Forged Receipt', amount: 1 });
    expect(res.status).toBe(403);
  });

  it('forces user-created appointments through the conflict-safe booking workflow', async () => {
    const bookSpy = jest
      .spyOn(appointmentsService, 'book')
      .mockResolvedValue({ _id: '507f1f77bcf86cd799439077', status: 'scheduled' } as any);
    const createSpy = jest.spyOn(appointmentsService, 'create').mockResolvedValue({} as any);

    const res = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        trainerId: TRAINER_ID,
        sessionType: 'consultation',
        date: '2030-01-02',
        time: '09:00',
      });

    expect(res.status).toBe(201);
    expect(bookSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: USER_ID,
        trainerId: TRAINER_ID,
        sessionType: 'consultation',
        date: '2030-01-02',
        time: '09:00',
      })
    );
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('rejects legacy user appointment creation without full booking details', async () => {
    const createSpy = jest.spyOn(appointmentsService, 'create').mockResolvedValue({} as any);

    const res = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Bypass attempt', userId: USER_ID });

    expect(res.status).toBe(400);
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('optionalAuthenticate drops suspended or revoked accounts when DB is connected', async () => {
    jest.spyOn(UsersModel, 'findById').mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          role: 'trainer',
          status: 'active',
          trainerStatus: 'pending',
          isEmailVerified: true,
          email: 'coach@test.local',
        }),
      }),
    } as any);

    const req: any = { headers: { authorization: `Bearer ${trainerToken}` } };
    await new Promise<void>((resolve) => {
      optionalAuthenticate(req, {} as any, () => resolve());
    });

    expect(req.user).toBeUndefined();
  });

  it('optionalAuthenticate attaches active verified accounts when DB is connected', async () => {
    jest.spyOn(UsersModel, 'findById').mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          role: 'user',
          status: 'active',
          isEmailVerified: true,
          email: 'athlete@test.local',
        }),
      }),
    } as any);

    const req: any = { headers: { authorization: `Bearer ${userToken}` } };
    await new Promise<void>((resolve) => {
      optionalAuthenticate(req, {} as any, () => resolve());
    });

    expect(req.user).toEqual(
      expect.objectContaining({
        userId: '507f1f77bcf86cd799439012',
        role: 'user',
        isEmailVerified: true,
      })
    );
  });
});
