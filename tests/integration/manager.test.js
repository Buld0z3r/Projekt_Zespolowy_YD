import { jest, describe, test, expect, beforeAll, afterEach } from '@jest/globals';

jest.unstable_mockModule('../../src/config/database.js', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), end: jest.fn() },
  supabase: {}
}));

describe('Manager Panel Endpoints', () => {
  let app;
  let mockQuery;
  let request;
  let generateToken;

  beforeAll(async () => {
    const db = await import('../../src/config/database.js');
    mockQuery = db.query;

    const supertest = await import('supertest');
    request = supertest.default;

    const jwt = (await import('jsonwebtoken')).default;
    const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-min-32-chars';

    generateToken = (role = 'manager', userId = 'manager-uuid') => {
      return jwt.sign({ userId, email: 'tech@test.pl', role }, JWT_SECRET, { expiresIn: '1h' });
    };

    const { createTestApp } = await import('../helpers/testApp.js');
    app = createTestApp();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication & Authorization', () => {
    test('returns 401 without token', async () => {
      const response = await request(app).get('/api/manager/users');
      expect(response.status).toBe(401);
    });

    test('returns 403 for regular user token', async () => {
      const token = generateToken('user');
      const response = await request(app)
        .get('/api/manager/users')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(403);
    });

    test('grants access with manager token', async () => {
      const token = generateToken('manager');

      mockQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '0' }] });

      const response = await request(app)
        .get('/api/manager/users')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });

    test('grants access with admin token (admin has all manager permissions)', async () => {
      const token = generateToken('admin');

      mockQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '0' }] });

      const response = await request(app)
        .get('/api/manager/users')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/manager/users - List regular users only', () => {
    test('returns only regular users (not admins/managers)', async () => {
      const token = generateToken('manager');

      mockQuery
        .mockResolvedValueOnce({
          rows: [
            { id: 'uuid-1', email: 'user1@test.pl', username: null, role: 'user', created_at: new Date() }
          ]
        })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const response = await request(app)
        .get('/api/manager/users')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      const sql = mockQuery.mock.calls[0][0];
      expect(sql).toContain('role');
    });
  });

  describe('GET /api/manager/users/:userId - Get regular user details', () => {
    test('returns user details for regular user', async () => {
      const token = generateToken('manager');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ id: 'test-uuid', email: 'user@test.pl', username: null, role: 'user', created_at: new Date() }]
        })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/manager/users/test-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('email');
      expect(response.body.data).toHaveProperty('recentSearchHistory');
    });

    test('returns 403 when trying to view admin account', async () => {
      const token = generateToken('manager');

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'admin-uuid', email: 'admin@test.pl', username: 'admin', role: 'admin', created_at: new Date() }]
      });

      const response = await request(app)
        .get('/api/manager/users/admin-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(403);
    });

    test('returns 404 for non-existing user', async () => {
      const token = generateToken('manager');
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/manager/users/non-existing-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/manager/users/:userId/email - Update user email', () => {
    test('updates regular user email', async () => {
      const token = generateToken('manager');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ id: 'user-uuid', email: 'old@test.pl', username: null, role: 'user', created_at: new Date() }]
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'user-uuid', email: 'new@test.pl', role: 'user', created_at: new Date() }]
        });

      const response = await request(app)
        .patch('/api/manager/users/user-uuid/email')
        .set('Authorization', `Bearer ${token}`)
        .send({ email: 'new@test.pl' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('returns 400 when missing email', async () => {
      const token = generateToken('manager');

      const response = await request(app)
        .patch('/api/manager/users/user-uuid/email')
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
    });

    test('returns 403 when trying to edit admin account', async () => {
      const token = generateToken('manager');

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'admin-uuid', email: 'admin@test.pl', username: 'admin', role: 'admin', created_at: new Date() }]
      });

      const response = await request(app)
        .patch('/api/manager/users/admin-uuid/email')
        .set('Authorization', `Bearer ${token}`)
        .send({ email: 'new@test.pl' });

      expect(response.status).toBe(403);
    });
  });

  describe('PATCH /api/manager/users/:userId/password - Reset user password', () => {
    test('resets password for regular user', async () => {
      const token = generateToken('manager');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ id: 'user-uuid', email: 'user@test.pl', username: null, role: 'user', created_at: new Date() }]
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'user-uuid', email: 'user@test.pl', role: 'user' }]
        });

      const response = await request(app)
        .patch('/api/manager/users/user-uuid/password')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'NewPassword123!' });

      expect(response.status).toBe(200);
    });

    test('returns 403 when trying to reset admin password', async () => {
      const token = generateToken('manager');

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'admin-uuid', email: 'admin@test.pl', username: 'admin', role: 'admin', created_at: new Date() }]
      });

      const response = await request(app)
        .patch('/api/manager/users/admin-uuid/password')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'NewPassword123!' });

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/manager/users/:userId/history - Clear user history', () => {
    test('clears history for regular user', async () => {
      const token = generateToken('manager');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ id: 'user-uuid', email: 'user@test.pl', username: null, role: 'user', created_at: new Date() }]
        })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .delete('/api/manager/users/user-uuid/history')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('returns 403 when trying to clear admin history', async () => {
      const token = generateToken('manager');

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'admin-uuid', email: 'admin@test.pl', username: 'admin', role: 'admin', created_at: new Date() }]
      });

      const response = await request(app)
        .delete('/api/manager/users/admin-uuid/history')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(403);
    });
  });
});
