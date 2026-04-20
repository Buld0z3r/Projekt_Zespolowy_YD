import { jest, describe, test, expect, beforeAll, afterEach } from '@jest/globals';

jest.unstable_mockModule('../../src/config/database.js', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), end: jest.fn() },
  supabase: {}
}));

describe('Admin Panel Endpoints', () => {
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

    generateToken = (role = 'admin', userId = 'admin-uuid') => {
      return jwt.sign({ userId, email: 'admin@test.pl', role }, JWT_SECRET, { expiresIn: '1h' });
    };

    const { createTestApp } = await import('../helpers/testApp.js');
    app = createTestApp();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication & Authorization', () => {
    test('returns 401 without token', async () => {
      const response = await request(app).get('/api/admin/users');
      expect(response.status).toBe(401);
    });

    test('returns 403 for regular user token', async () => {
      const token = generateToken('user');
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(403);
    });

    test('returns 403 for manager token on admin-only routes', async () => {
      const token = generateToken('manager');
      const response = await request(app)
        .delete('/api/admin/users/some-uuid')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(403);
    });

    test('grants access with admin token', async () => {
      const token = generateToken('admin');

      mockQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '0' }] });

      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/admin/stats - System statistics', () => {
    test('returns system statistics for admin', async () => {
      const token = generateToken('admin');

      mockQuery
        .mockResolvedValueOnce({ rows: [{ count: '10' }] })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({ rows: [{ count: '8' }] })
        .mockResolvedValueOnce({ rows: [{ count: '100' }] })
        .mockResolvedValueOnce({ rows: [{ count: '500' }] });

      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('users');
      expect(response.body.data.users).toHaveProperty('total');
      expect(response.body.data.users).toHaveProperty('admins');
      expect(response.body.data.users).toHaveProperty('managers');
      expect(response.body.data.users).toHaveProperty('regular');
      expect(response.body.data).toHaveProperty('exchangeRates');
      expect(response.body.data).toHaveProperty('searchHistory');
    });
  });

  describe('GET /api/admin/users - List all users', () => {
    test('returns paginated list of users', async () => {
      const token = generateToken('admin');

      mockQuery
        .mockResolvedValueOnce({
          rows: [
            { id: 'uuid-1', email: 'user1@test.pl', username: null, role: 'user', created_at: new Date() },
            { id: 'uuid-2', email: 'user2@test.pl', username: null, role: 'user', created_at: new Date() }
          ]
        })
        .mockResolvedValueOnce({ rows: [{ count: '2' }] });

      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.users)).toBe(true);
      expect(response.body.data).toHaveProperty('total');
    });

    test('filters users by role', async () => {
      const token = generateToken('admin');

      mockQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '0' }] });

      const response = await request(app)
        .get('/api/admin/users?role=manager')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      const roleQuery = mockQuery.mock.calls[0][0];
      expect(roleQuery).toContain('role');
    });
  });

  describe('GET /api/admin/users/:userId - Get user details', () => {
    test('returns user with search history', async () => {
      const token = generateToken('admin');

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ id: 'test-uuid', email: 'user@test.pl', username: null, role: 'user', created_at: new Date() }]
        })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/admin/users/test-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('email');
      expect(response.body.data).toHaveProperty('recentSearchHistory');
    });

    test('returns 404 for non-existing user', async () => {
      const token = generateToken('admin');
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/admin/users/non-existing-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/admin/users/:userId/role - Update user role', () => {
    test('updates user role successfully', async () => {
      const token = generateToken('admin', 'admin-uuid-different');

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'target-uuid', email: 'user@test.pl', username: null, role: 'manager', created_at: new Date() }]
      });

      const response = await request(app)
        .patch('/api/admin/users/target-uuid/role')
        .set('Authorization', `Bearer ${token}`)
        .send({ role: 'manager' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('returns 400 when missing role in body', async () => {
      const token = generateToken('admin');

      const response = await request(app)
        .patch('/api/admin/users/some-uuid/role')
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
    });

    test('returns 400 when trying to change own role', async () => {
      const token = generateToken('admin', 'self-uuid');

      const response = await request(app)
        .patch('/api/admin/users/self-uuid/role')
        .set('Authorization', `Bearer ${token}`)
        .send({ role: 'user' });

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/admin/users/:userId - Delete user', () => {
    test('deletes a user successfully', async () => {
      const token = generateToken('admin', 'admin-uuid-different');

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'target-uuid', email: 'user@test.pl', role: 'user' }]
      });

      const response = await request(app)
        .delete('/api/admin/users/target-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('returns 400 when trying to delete own account', async () => {
      const token = generateToken('admin', 'self-uuid');

      const response = await request(app)
        .delete('/api/admin/users/self-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(400);
    });
  });

  describe('PATCH /api/admin/users/:userId/password - Reset user password', () => {
    test('resets user password successfully', async () => {
      const token = generateToken('admin');

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'target-uuid', email: 'user@test.pl', role: 'user' }]
      });

      const response = await request(app)
        .patch('/api/admin/users/target-uuid/password')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'NewPassword123!' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('returns 400 for short password', async () => {
      const token = generateToken('admin');

      const response = await request(app)
        .patch('/api/admin/users/target-uuid/password')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'short' });

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/admin/users/:userId/history - Clear user history', () => {
    test('clears user search history', async () => {
      const token = generateToken('admin');
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .delete('/api/admin/users/some-uuid/history')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});
