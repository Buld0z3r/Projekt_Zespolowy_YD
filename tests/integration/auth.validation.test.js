import { jest, describe, test, expect, beforeAll } from '@jest/globals';

jest.unstable_mockModule('../../src/config/database.js', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), end: jest.fn() },
  supabase: {}
}));

describe('Auth Endpoints - Input Validation', () => {
  let app;
  let request;

  beforeAll(async () => {
    const supertest = await import('supertest');
    request = supertest.default;
    const { createTestApp } = await import('../helpers/testApp.js');
    app = createTestApp();
  });

  describe('POST /api/auth/register', () => {
    test('returns 400 for missing email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ password: 'ValidPassword1' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'not-an-email', password: 'ValidPassword1' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for reserved username in email local part', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'admin@example.com', password: 'ValidPassword1' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for password too short (less than 8 chars)', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'john@test.pl', password: 'Sh0rt' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for password without uppercase letter', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'john@test.pl', password: 'password123' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for password without digit', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'john@test.pl', password: 'Password' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for password too long (more than 128 chars)', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'john@test.pl', password: 'A1' + 'a'.repeat(127) });
      expect(response.status).toBe(400);
    });

    test('returns 400 for missing password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'john@test.pl' });
      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/auth/login - UC2: Login validation', () => {
    test('returns 400 when neither email nor username is provided', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ password: 'ValidPassword1' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for invalid email format (when email field is used)', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'invalidemail', password: 'ValidPassword1' });
      expect(response.status).toBe(400);
    });

    test('passes validation when username is provided instead of email', async () => {
      const db = await import('../../src/config/database.js');
      db.query.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'somepassword' });

      expect(response.status).not.toBe(400);
    });

    test('passes validation when valid email is provided', async () => {
      const db = await import('../../src/config/database.js');
      db.query.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.pl', password: 'somepassword' });

      expect(response.status).not.toBe(400);
    });
  });

  describe('POST /api/auth/forgot-password', () => {
    test('returns 400 for missing email', async () => {
      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({});
      expect(response.status).toBe(400);
    });

    test('returns 400 for invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'not-valid' });
      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/auth/reset-password', () => {
    test('returns 400 for missing token', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ password: 'Newpassword123' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for token shorter than 64 characters', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'shorttoken', password: 'Newpassword123' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for missing password with valid token', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'a'.repeat(64) });
      expect(response.status).toBe(400);
    });

    test('returns 400 for password too short', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'a'.repeat(64), password: 'Sh0rt' });
      expect(response.status).toBe(400);
    });

    test('returns 400 for password without uppercase (weak password)', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'a'.repeat(64), password: 'newpassword123' });
      expect(response.status).toBe(400);
    });
  });
});
