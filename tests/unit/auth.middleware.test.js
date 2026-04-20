import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const TEST_SECRET = 'test-secret-key-for-unit-tests-32char';

describe('Auth Middleware', () => {
  let authenticateToken;
  let requireRole;
  let res;
  const mockNext = jest.fn();

  beforeEach(async () => {
    const mod = await import('../../src/middleware/auth.js');
    authenticateToken = mod.authenticateToken;
    requireRole = mod.requireRole;
    res = mockRes();
    mockNext.mockReset();
  });

  describe('authenticateToken', () => {
    test('returns 401 when no authorization header', () => {
      const req = { headers: {} };
      authenticateToken(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects request with non-Bearer authorization scheme', () => {
      const req = { headers: { authorization: 'Basic sometoken' } };
      authenticateToken(req, res, mockNext);
      const statusCode = res.status.mock.calls[0][0];
      expect([401, 403]).toContain(statusCode);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('returns 401 when Bearer token is missing after "Bearer "', () => {
      const req = { headers: { authorization: 'Bearer ' } };
      authenticateToken(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('returns 403 when token is invalid', () => {
      const req = { headers: { authorization: 'Bearer invalidtoken' } };
      authenticateToken(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('returns 403 when token is expired', () => {
      const expiredToken = jwt.sign(
        { userId: 'test-id', email: 'test@test.pl' },
        TEST_SECRET,
        { expiresIn: '-1s' }
      );
      const req = { headers: { authorization: `Bearer ${expiredToken}` } };
      authenticateToken(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('requireRole', () => {
    test('returns 401 when no user on request', () => {
      const middleware = requireRole('admin');
      const req = {};
      middleware(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('returns 403 when user role does not match', () => {
      const middleware = requireRole('admin');
      const req = { user: { userId: 'uuid', email: 'test@test.pl', role: 'user' } };
      middleware(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('calls next when user role matches', () => {
      const middleware = requireRole('admin');
      const req = { user: { userId: 'uuid', email: 'admin@test.pl', role: 'admin' } };
      middleware(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    test('allows multiple roles - admin passes when manager required', () => {
      const middleware = requireRole('admin', 'manager');
      const req = { user: { userId: 'uuid', email: 'admin@test.pl', role: 'admin' } };
      middleware(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('allows multiple roles - manager passes when manager required', () => {
      const middleware = requireRole('admin', 'manager');
      const req = { user: { userId: 'uuid', email: 'manager@test.pl', role: 'manager' } };
      middleware(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('denies user when only admin/manager roles accepted', () => {
      const middleware = requireRole('admin', 'manager');
      const req = { user: { userId: 'uuid', email: 'user@test.pl', role: 'user' } };
      middleware(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});
