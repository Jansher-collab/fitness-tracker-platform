import request from 'supertest';
import { app } from '../../src/app';
import { usersService } from '../../src/modules/users/services/users.service';
import * as mongodb from '../../src/database/mongodb';

describe('Backend Architecture & Health Suite', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('GET /health should return 200 when the database is connected', async () => {
    jest.spyOn(mongodb, 'getDatabaseStatus').mockReturnValue('connected');

    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('UP');
    expect(res.body.service).toBe('Fitness Tracker API');
    expect(res.body.database.status).toBe('connected');
  });

  it('GET /health should return 503 when the database is unavailable', async () => {
    jest.spyOn(mongodb, 'getDatabaseStatus').mockReturnValue('disconnected');

    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('DOWN');
    expect(res.body.database.status).toBe('disconnected');
  });

  it('GET /api/v1/users should return 503 when the database is not ready', async () => {
    jest.spyOn(mongodb, 'isDatabaseReady').mockReturnValue(false);

    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('DATABASE_UNAVAILABLE');
  });

  it('GET /api/v1/users should call service and return 200 when the database is ready', async () => {
    jest.spyOn(mongodb, 'isDatabaseReady').mockReturnValue(true);
    jest.spyOn(usersService, 'findAll').mockResolvedValueOnce([] as any);

    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
  });

  it('GET /non-existent-route should return 404', async () => {
    const res = await request(app).get('/non-existent-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
