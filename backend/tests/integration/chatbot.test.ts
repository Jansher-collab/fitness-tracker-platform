import request from 'supertest';
import mongoose from 'mongoose';
import os from 'os';
import { app } from '../../src/app';
import { ENV } from '../../src/config/env';
import { chatbotService } from '../../src/modules/chatbot/services/chatbot.service';

jest.setTimeout(30000);

describe('Fitness Tracker chatbot endpoint', () => {
  const endpoint = '/api/v1/chatbot/message';

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(ENV.MONGODB_URI, {
        runtimeAdapters: { os },
      } as any);
    }
  }, 30000);

  afterAll(async () => {
    await mongoose.disconnect();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('answers relevant platform questions without authentication', async () => {
    const res = await request(app)
      .post(endpoint)
      .send({ message: 'How do I track water in the app?' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.topic).toBe('Water and hydration tracking');
    expect(res.body.data.answer).toMatch(/water intake/i);
    expect(res.body.data.sources.length).toBeGreaterThan(0);
  });

  it('answers admin panel questions from curated knowledge', async () => {
    const res = await request(app)
      .post(endpoint)
      .send({ message: 'What does the admin panel do?' });

    expect(res.status).toBe(200);
    expect(res.body.data.topic).toBe('Admin panel');
    expect(res.body.data.answer).toMatch(/admin panel/i);
  });

  it('explains that payments are simulated', async () => {
    const res = await request(app)
      .post(endpoint)
      .send({ message: 'Are membership payments real card transactions?' });

    expect(res.status).toBe(200);
    expect(res.body.data.answer).toMatch(/simulated/i);
    expect(res.body.data.answer).toMatch(/not real card processing/i);
  });

  it('politely refuses unrelated general-knowledge questions', async () => {
    const res = await request(app)
      .post(endpoint)
      .send({ message: 'Who won the last national election?' });

    expect(res.status).toBe(200);
    expect(res.body.data.topic).toBe('Out of scope');
    expect(res.body.data.answer).toMatch(/only help with questions about the Fitness Tracker platform/i);
  });

  it('politely refuses programming questions', async () => {
    const res = await request(app)
      .post(endpoint)
      .send({ message: 'Write a React component for a workout tracker.' });

    expect(res.status).toBe(200);
    expect(res.body.data.topic).toBe('Out of scope');
    expect(res.body.data.answer).toMatch(/only help with questions about the Fitness Tracker platform/i);
  });

  it('returns an unavailable message for unmatched platform topics', async () => {
    const res = await request(app)
      .post(endpoint)
      .send({ message: 'Can I change the wallpaper in the user panel?' });

    expect(res.status).toBe(200);
    expect(res.body.data.topic).toBe('Unverified platform topic');
    expect(res.body.data.answer).toMatch(/don't have verified information/i);
  });

  it('responds to greetings by redirecting to platform topics', async () => {
    const res = await request(app).post(endpoint).send({ message: 'Hello' });

    expect(res.status).toBe(200);
    expect(res.body.data.topic).toBe('Greeting');
    expect(res.body.data.answer).toMatch(/Fitness Tracker assistant/i);
  });

  it('rejects empty messages', async () => {
    const res = await request(app).post(endpoint).send({ message: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Message cannot be empty/i);
  });

  it('rejects missing, non-string and oversized messages', async () => {
    const missing = await request(app).post(endpoint).send({});
    const wrongType = await request(app).post(endpoint).send({ message: 123 });
    const oversized = await request(app)
      .post(endpoint)
      .send({ message: 'a'.repeat(1001) });

    for (const res of [missing, wrongType, oversized]) {
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    }
  });

  it('rejects non-POST methods', async () => {
    const res = await request(app).get(endpoint);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns a safe 503 when the retrieval service fails', async () => {
    jest.spyOn(chatbotService, 'answer').mockImplementationOnce(() => {
      throw new Error('internal retrieval failure');
    });

    const res = await request(app)
      .post(endpoint)
      .send({ message: 'How do I set a fitness goal?' });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Chatbot is temporarily unavailable. Please try again.');
    expect(res.body.message).not.toMatch(/internal retrieval failure/i);
  });
});
