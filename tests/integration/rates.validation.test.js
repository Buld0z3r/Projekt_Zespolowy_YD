import { jest, describe, test, expect, beforeAll } from '@jest/globals';

jest.unstable_mockModule('../../src/config/database.js', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), end: jest.fn() },
  supabase: {}
}));

describe('Rates Endpoints - Auth and Validation', () => {
  let app;
  let request;
  let jwt;

  beforeAll(async () => {
    const supertest = await import('supertest');
    request = supertest.default;
    jwt = (await import('jsonwebtoken')).default;
    const { createTestApp } = await import('../helpers/testApp.js');
    app = createTestApp();
  });

  const generateTestToken = () => {
    return jwt.sign(
      { userId: 'test-uuid', email: 'test@test.pl' },
      process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-min-32-chars',
      { expiresIn: '1h' }
    );
  };

  describe('GET /api/rates/:currency - Authentication', () => {
    test('returns 401 when no token provided', async () => {
      const response = await request(app).get('/api/rates/EUR');
      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access token required');
    });

    test('returns 403 when invalid token provided', async () => {
      const response = await request(app)
        .get('/api/rates/EUR')
        .set('Authorization', 'Bearer invalidtoken');
      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/rates/:currency - Currency Validation', () => {
    test('returns 400 for lowercase currency code', async () => {
      const token = generateTestToken();
      const response = await request(app)
        .get('/api/rates/eur')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(400);
    });

    test('returns 400 for 2-letter currency code', async () => {
      const token = generateTestToken();
      const response = await request(app)
        .get('/api/rates/EU')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(400);
    });

    test('returns 400 for 4-letter currency code', async () => {
      const token = generateTestToken();
      const response = await request(app)
        .get('/api/rates/EURO')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(400);
    });

    test('returns 400 for currency with numbers', async () => {
      const token = generateTestToken();
      const response = await request(app)
        .get('/api/rates/EU1')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(400);
    });

    test('returns 400 for invalid date format', async () => {
      const token = generateTestToken();
      const response = await request(app)
        .get('/api/rates/EUR?date=invalid-date')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/rates/:currency/history - Authentication', () => {
    test('returns 401 when no token provided', async () => {
      const response = await request(app).get('/api/rates/EUR/history');
      expect(response.status).toBe(401);
    });

    test('returns 400 for invalid currency in history endpoint', async () => {
      const token = generateTestToken();
      const response = await request(app)
        .get('/api/rates/eur/history')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(400);
    });
  });
});
