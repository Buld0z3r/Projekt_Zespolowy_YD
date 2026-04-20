import { jest, describe, test, expect, beforeAll, afterEach } from '@jest/globals';

jest.unstable_mockModule('../../src/config/database.js', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), end: jest.fn() },
  supabase: {}
}));

describe('Rates Flow Integration', () => {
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

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/rates/:currency - Rate retrieval', () => {
    test('returns rate data from database cache', async () => {
      const token = generateTestToken();

      mockQuery
        .mockResolvedValueOnce({
          rows: [{
            currency_code: 'USD',
            rate_date: '2026-01-10',
            rate_value: '3.9876'
          }]
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const response = await request(app)
        .get('/api/rates/USD?date=2026-01-10')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('currency');
      expect(response.body.data).toHaveProperty('date');
      expect(response.body.data).toHaveProperty('rate');
      expect(response.body.data).toHaveProperty('formattedRate');
    });

    test('formattedRate contains PLN suffix', async () => {
      const token = generateTestToken();

      mockQuery
        .mockResolvedValueOnce({
          rows: [{
            currency_code: 'GBP',
            rate_date: '2026-01-15',
            rate_value: '5.0521'
          }]
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const response = await request(app)
        .get('/api/rates/GBP?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.formattedRate).toContain('PLN');
    });

    test('returns 404 when rate not found in DB and NBP returns nothing', async () => {
      const token = generateTestToken();

      mockQuery.mockResolvedValueOnce({ rows: [] });

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      const response = await request(app)
        .get('/api/rates/EUR?date=2026-01-01')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    test('saves search history after successful rate lookup', async () => {
      const token = generateTestToken('user-uuid-123', 'test@test.pl');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{
            currency_code: 'CHF',
            rate_date: '2026-01-20',
            rate_value: '4.5123'
          }]
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '5' }] });

      await request(app)
        .get('/api/rates/CHF?date=2026-01-20')
        .set('Authorization', `Bearer ${token}`);

      const insertCall = mockQuery.mock.calls.find(
        call => typeof call[0] === 'string' && call[0].includes('INSERT INTO search_history')
      );
      expect(insertCall).toBeDefined();
    });
  });

  describe('GET /api/rates/:currency/history', () => {
    test('returns chart data for Chart.js', async () => {
      const token = generateTestToken();

      mockQuery.mockResolvedValueOnce({
        rows: [
          { currency_code: 'EUR', rate_date: '2026-02-05', rate_value: '4.2183' },
          { currency_code: 'EUR', rate_date: '2026-02-04', rate_value: '4.2150' },
          { currency_code: 'EUR', rate_date: '2026-02-03', rate_value: '4.2100' }
        ]
      });

      const response = await request(app)
        .get('/api/rates/EUR/history?days=30')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.chart).toHaveProperty('labels');
      expect(response.body.data.chart).toHaveProperty('values');
      expect(Array.isArray(response.body.data.chart.labels)).toBe(true);
      expect(Array.isArray(response.body.data.chart.values)).toBe(true);
    });

    test('labels and values arrays have same length', async () => {
      const token = generateTestToken();

      mockQuery.mockResolvedValueOnce({
        rows: [
          { currency_code: 'EUR', rate_date: '2026-02-05', rate_value: '4.2183' },
          { currency_code: 'EUR', rate_date: '2026-02-04', rate_value: '4.2150' }
        ]
      });

      const response = await request(app)
        .get('/api/rates/EUR/history?days=30')
        .set('Authorization', `Bearer ${token}`);

      const { chart } = response.body.data;
      expect(chart.labels.length).toBe(chart.values.length);
    });

    test('history also returns rates array', async () => {
      const token = generateTestToken();

      mockQuery.mockResolvedValueOnce({
        rows: [
          { currency_code: 'EUR', rate_date: '2026-02-05', rate_value: '4.2183' }
        ]
      });

      const response = await request(app)
        .get('/api/rates/EUR/history')
        .set('Authorization', `Bearer ${token}`);

      expect(response.body.data.rates).toBeDefined();
      expect(Array.isArray(response.body.data.rates)).toBe(true);
    });

    test('defaults to 30 days when no date range or days provided', async () => {
      const token = generateTestToken();

      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/rates/EUR/history')
        .set('Authorization', `Bearer ${token}`);

      expect(response.body.data.startDate).toBeDefined();
      expect(response.body.data.endDate).toBeDefined();
    });
  });
});
