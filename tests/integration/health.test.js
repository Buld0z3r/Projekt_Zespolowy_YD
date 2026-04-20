import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { createTestApp } from '../helpers/testApp.js';

describe('Health Check Endpoint', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  test('GET /api/health returns 200 with status ok', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('Currenty Backend API');
    expect(response.body.timestamp).toBeDefined();
  });

  test('GET /api/health timestamp is valid ISO date', async () => {
    const response = await request(app).get('/api/health');
    const timestamp = new Date(response.body.timestamp);
    expect(timestamp.toString()).not.toBe('Invalid Date');
  });

  test('GET /api/health returns JSON content type', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['content-type']).toMatch(/application\/json/);
  });

  test('GET /api/undefined-endpoint returns 404', async () => {
    const response = await request(app).get('/api/nonexistent');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error).toBe('Endpoint not found');
  });
});
