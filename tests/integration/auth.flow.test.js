import { jest, describe, test, expect, beforeAll, afterEach } from '@jest/globals';

jest.unstable_mockModule('../../src/config/database.js', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), end: jest.fn() },
  supabase: {}
}));

describe('Auth Flow Integration', () => {
  let app;
  let mockQuery;
  let request;

  beforeAll(async () => {
    const db = await import('../../src/config/database.js');
    mockQuery = db.query;

    const supertest = await import('supertest');
    request = supertest.default;

    const { createTestApp } = await import('../helpers/testApp.js');
    app = createTestApp();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register - UC1: Registration', () => {
    test('returns 201 with valid credentials', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: 'new-user-uuid',
          email: 'newuser@test.pl',
          role: 'user',
          created_at: new Date('2026-01-01T00:00:00Z')
        }]
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'newuser@test.pl', password: 'Password123' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('newuser@test.pl');
      expect(response.body.data.user.id).toBeDefined();
      expect(response.body.data.user.role).toBe('user');
    });

    test('register response does not contain password hash', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'new-user-uuid', email: 'secure@test.pl', role: 'user', created_at: new Date() }]
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'secure@test.pl', password: 'Password123' });

      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toContain('$2b$');
      expect(responseText).not.toContain('password_hash');
    });

    test('normalizes email to lowercase before saving', async () => {
      mockQuery.mockImplementationOnce((sql, params) => {
        expect(params[0]).toBe('uppercase@test.pl');
        return Promise.resolve({
          rows: [{ id: 'uuid', email: 'uppercase@test.pl', role: 'user', created_at: new Date() }]
        });
      });

      await request(app)
        .post('/api/auth/register')
        .send({ email: 'UPPERCASE@TEST.PL', password: 'Password123' });
    });

    test('returns 409 when email already exists (duplicate account)', async () => {
      const duplicateError = new Error('Duplicate email');
      duplicateError.code = '23505';
      mockQuery.mockRejectedValueOnce(duplicateError);

      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'existing@test.pl', password: 'Password123' });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login - UC2: Login', () => {
    test('returns 200 with valid email and JWT token', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.default.hash('Password123', 10);

      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: 'user-uuid-123',
          email: 'test@test.pl',
          username: null,
          password_hash: hash,
          role: 'user'
        }]
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.pl', password: 'Password123' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(typeof response.body.data.token).toBe('string');
      expect(response.body.data.token.split('.').length).toBe(3);
    });

    test('returns 200 when logging in with username (admin/manager login)', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.default.hash('Password123!', 10);

      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: 'admin-uuid',
          email: 'yevhenii.duman@gmail.com',
          username: 'admin',
          password_hash: hash,
          role: 'admin'
        }]
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'Password123!' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.role).toBe('admin');
    });

    test('login response contains user data with role but without password', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.default.hash('Password123', 10);

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'user-uuid-123', email: 'test@test.pl', username: null, password_hash: hash, role: 'user' }]
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.pl', password: 'Password123' });

      expect(response.body.data.user).toHaveProperty('id');
      expect(response.body.data.user).toHaveProperty('email');
      expect(response.body.data.user).toHaveProperty('role');
      expect(response.body.data.user).not.toHaveProperty('password_hash');
    });

    test('returns error for wrong password', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.default.hash('correctpassword', 10);

      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'user-uuid-123', email: 'test@test.pl', username: null, password_hash: hash, role: 'user' }]
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.pl', password: 'wrongpassword' });

      expect(response.status).not.toBe(200);
    });

    test('returns error for non-existing user', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'noone@test.pl', password: 'Password123' });

      expect(response.status).not.toBe(200);
    });
  });

  describe('POST /api/auth/forgot-password', () => {
    test('returns 200 with token for existing email', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ id: 'user-uuid' }] })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'existing@test.pl' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.token.length).toBe(64);
    });

    test('returns 200 for non-existing email (no info leak)', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'nobody@test.pl' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/auth/reset-password', () => {
    test('returns 200 when token is valid and not expired', async () => {
      const futureDate = new Date(Date.now() + 3600000);

      mockQuery
        .mockResolvedValueOnce({
          rows: [{ user_id: 'user-uuid', expires_at: futureDate, used: false }]
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'a'.repeat(64), password: 'Newpassword123' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('returns error when token already used', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{ user_id: 'user-uuid', expires_at: new Date(Date.now() + 3600000), used: true }]
      });

      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'a'.repeat(64), password: 'Newpassword123' });

      expect(response.status).not.toBe(200);
    });

    test('returns error when token expired', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{ user_id: 'user-uuid', expires_at: new Date(Date.now() - 1000), used: false }]
      });

      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'a'.repeat(64), password: 'Newpassword123' });

      expect(response.status).not.toBe(200);
    });

    test('returns error when token not found', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'b'.repeat(64), password: 'Newpassword123' });

      expect(response.status).not.toBe(200);
    });
  });
});
