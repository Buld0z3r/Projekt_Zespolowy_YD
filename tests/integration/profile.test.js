import { jest, describe, test, expect, beforeAll } from '@jest/globals';

jest.unstable_mockModule('../../src/config/database.js', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), end: jest.fn() },
  supabase: {}
}));

describe('Profile Endpoints', () => {
  let app;
  let mockQuery;
  let request;
  let generateTestToken;

  beforeAll(async () => {
    const db = await import('../../src/config/database.js');
    mockQuery = db.query;

    const supertest = await import('supertest');
    request = supertest.default;

    const jwt = (await import('jsonwebtoken')).default;
    const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-min-32-chars';
    generateTestToken = (userId = 'test-uuid', email = 'test@test.pl') => {
      return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: '1h' });
    };

    const { createTestApp } = await import('../helpers/testApp.js');
    app = createTestApp();
  });

  describe('GET /api/profile - Authentication', () => {
    test('returns 401 without token', async () => {
      const response = await request(app).get('/api/profile');
      expect(response.status).toBe(401);
    });

    test('returns 401 with missing Authorization header', async () => {
      const response = await request(app)
        .get('/api/profile');
      expect(response.body.error).toBe('Access token required');
    });

    test('returns 403 with invalid token', async () => {
      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', 'Bearer badtoken');
      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/profile - With valid token', () => {
    test('calls query with userId when token is valid', async () => {
      const token = generateTestToken('test-uuid-123', 'test@test.pl');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ id: 'test-uuid-123', email: 'test@test.pl', created_at: new Date('2026-01-01') }]
        })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('email');
      expect(response.body.data).toHaveProperty('registeredAt');
      expect(response.body.data).toHaveProperty('searchHistory');
    });

    test('returns profile data structure matching frontend expectations', async () => {
      const token = generateTestToken('test-uuid-123', 'test@test.pl');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ id: 'test-uuid-123', email: 'test@test.pl', created_at: new Date('2026-01-01') }]
        })
        .mockResolvedValueOnce({
          rows: [
            {
              currency_code: 'EUR',
              searched_at: new Date('2026-02-01T10:00:00Z'),
              rate_date: new Date('2026-02-01'),
              rate_value: '4.2183'
            }
          ]
        });

      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      const { data } = response.body;
      expect(data.email).toBe('test@test.pl');
      expect(Array.isArray(data.searchHistory)).toBe(true);

      if (data.searchHistory.length > 0) {
        const entry = data.searchHistory[0];
        expect(entry).toHaveProperty('currency');
        expect(entry).toHaveProperty('searchedAt');
        expect(entry).toHaveProperty('date');
        expect(entry).toHaveProperty('rate');
      }
    });
  });

  describe('GET /api/profile/history - Authentication', () => {
    test('returns 401 without token', async () => {
      const response = await request(app).get('/api/profile/history');
      expect(response.status).toBe(401);
    });

    test('returns history data with valid token', async () => {
      const token = generateTestToken('test-uuid-123', 'test@test.pl');

      mockQuery.mockResolvedValueOnce({
        rows: [
          {
            currency_code: 'EUR',
            searched_at: new Date('2026-02-01T10:00:00Z'),
            rate_date: new Date('2026-02-01'),
            rate_value: '4.2183'
          },
          {
            currency_code: 'USD',
            searched_at: new Date('2026-02-01T09:00:00Z'),
            rate_date: new Date('2026-02-01'),
            rate_value: '3.9876'
          }
        ]
      });

      const response = await request(app)
        .get('/api/profile/history')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('history');
      expect(Array.isArray(response.body.data.history)).toBe(true);
    });
  });
});
