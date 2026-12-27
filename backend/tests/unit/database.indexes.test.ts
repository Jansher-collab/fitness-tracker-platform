import mongoose from 'mongoose';
import { initDatabaseIndexes } from '../../src/database/indexes';
import { RefreshTokenModel } from '../../src/modules/auth/models/refresh-token.model';
import { UsersModel } from '../../src/modules/users/models/users.model';
import { logger } from '../../src/utils/logger';

const canonicalModelNames = [
  'Users',
  'Workouts',
  'ActivityLogs',
  'Nutrition',
  'Meals',
  'Appointments',
  'Messages',
  'Payments',
  'Food',
  'Exercises',
  'Community',
  'Support',
  'Challenges',
  'Goals',
  'Progress',
  'Sleep',
  'Water',
  'Referrals',
  'RefreshToken',
  'Trainers',
  'Subscriptions',
  'Coupons',
  'Content',
  'Settings',
  'Search',
  'Roles',
  'Reviews',
  'Reports',
  'Backups',
  'Auth',
  'Notifications',
  'AuditLogs',
  'Permissions',
  'Analytics',
  'Admins',
  'Achievements',
  'Tutorial',
];

describe('database indexes', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('registers every canonical model for index synchronization', () => {
    for (const name of canonicalModelNames) {
      expect(mongoose.models[name]).toBeDefined();
    }
  });

  it('runs createIndexes for every canonical model', async () => {
    const spies = canonicalModelNames.map((name) =>
      jest.spyOn(mongoose.models[name], 'createIndexes').mockResolvedValue(undefined)
    );
    jest.spyOn(logger, 'info').mockImplementation();
    canonicalModelNames.forEach((name) =>
      jest.spyOn(mongoose.models[name].collection, 'createIndex').mockResolvedValue('index_name')
    );

    await initDatabaseIndexes();

    spies.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1));
  });

  it('defines one TTL index on refresh token expiry', () => {
    const expiryIndexes = RefreshTokenModel.schema
      .indexes()
      .filter(([fields]) => Object.keys(fields).length === 1 && fields.expiresAt === 1);

    expect(expiryIndexes).toHaveLength(1);
    expect(expiryIndexes[0][1]).toMatchObject({ expireAfterSeconds: 0 });
  });

  it('creates compound indexes directly on collections', async () => {
    jest.spyOn(logger, 'info').mockImplementation();
    canonicalModelNames.forEach((name) =>
      jest.spyOn(mongoose.models[name], 'createIndexes').mockResolvedValue(undefined)
    );
    canonicalModelNames.forEach((name) =>
      jest.spyOn(mongoose.models[name].collection, 'createIndex').mockResolvedValue('index_name')
    );

    await initDatabaseIndexes();

    expect(UsersModel.collection.createIndex).toHaveBeenCalledWith(
      expect.objectContaining({ role: 1, trainerStatus: 1, status: 1, createdAt: -1, _id: -1 }),
      expect.objectContaining({ background: true })
    );
    expect(UsersModel.collection.createIndex).toHaveBeenCalledWith(
      expect.objectContaining({ role: 1, status: 1 }),
      expect.objectContaining({ background: true })
    );
  });
});
