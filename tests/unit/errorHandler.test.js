import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import { errorHandler, notFound } from '../../src/middleware/errorHandler.js';

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Error Handler Middleware', () => {
  let res;

  beforeEach(() => {
    res = mockRes();
  });

  describe('errorHandler()', () => {
    test('handles ValidationError with 400 status', () => {
      const err = { name: 'ValidationError', message: 'Invalid input' };
      errorHandler(err, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Invalid input' });
    });

    test('handles JsonWebTokenError with 401 status', () => {
      const err = { name: 'JsonWebTokenError' };
      errorHandler(err, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Invalid token' });
    });

    test('handles TokenExpiredError with 401 status', () => {
      const err = { name: 'TokenExpiredError' };
      errorHandler(err, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Token expired' });
    });

    test('handles PostgreSQL unique violation (23505) with 409 status', () => {
      const err = { code: '23505' };
      errorHandler(err, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Resource already exists' });
    });

    test('handles generic errors with 500 status', () => {
      const err = { message: 'Something broke' };
      errorHandler(err, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Something broke' });
    });

    test('returns default message for error without message', () => {
      const err = {};
      errorHandler(err, {}, res, jest.fn());
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Internal server error' });
    });

    test('uses custom status from error object', () => {
      const err = { status: 422, message: 'Unprocessable' };
      errorHandler(err, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('response always has success: false', () => {
      const err = { message: 'Any error' };
      errorHandler(err, {}, res, jest.fn());
      const jsonArg = res.json.mock.calls[0][0];
      expect(jsonArg.success).toBe(false);
    });
  });

  describe('notFound()', () => {
    test('returns 404 for undefined routes', () => {
      notFound({}, res);
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Endpoint not found'
      });
    });
  });
});
