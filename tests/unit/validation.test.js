import { jest } from '@jest/globals';
import { describe, test, expect, beforeEach } from '@jest/globals';

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const mockReq = (body = {}, params = {}, query = {}) => ({
  body,
  params,
  query
});

const mockNext = jest.fn();

describe('Validation Middleware', () => {
  beforeEach(() => {
    mockNext.mockReset();
  });

  describe('validateEmail', () => {
    let validateEmail;
    beforeEach(async () => {
      const mod = await import('../../src/middleware/validation.js');
      validateEmail = mod.validateEmail;
    });

    test('passes valid email and normalizes it', () => {
      const req = mockReq({ email: 'TEST@EXAMPLE.COM', password: 'Password123' });
      const res = mockRes();

      validateEmail(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(req.body.email).toBe('test@example.com');
    });

    test('rejects invalid email format', () => {
      const req = mockReq({ email: 'not-an-email' });
      const res = mockRes();

      validateEmail(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects missing email', () => {
      const req = mockReq({});
      const res = mockRes();

      validateEmail(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects empty string email', () => {
      const req = mockReq({ email: '' });
      const res = mockRes();

      validateEmail(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('validatePassword', () => {
    let validatePassword;
    beforeEach(async () => {
      const mod = await import('../../src/middleware/validation.js');
      validatePassword = mod.validatePassword;
    });

    test('passes valid password with uppercase and digit', () => {
      const req = mockReq({ password: 'Password1' });
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('rejects password shorter than 8 characters', () => {
      const req = mockReq({ password: 'Sh0rt' });
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects password longer than 128 characters', () => {
      const req = mockReq({ password: 'A1' + 'a'.repeat(127) });
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects password without uppercase letter', () => {
      const req = mockReq({ password: 'password1' });
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects password without digit', () => {
      const req = mockReq({ password: 'Password' });
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('accepts password exactly 8 characters with uppercase and digit', () => {
      const req = mockReq({ password: 'Exact1ab' });
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('accepts password exactly 128 characters with uppercase and digit', () => {
      const req = mockReq({ password: 'A1' + 'a'.repeat(126) });
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('rejects missing password', () => {
      const req = mockReq({});
      const res = mockRes();

      validatePassword(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('validateRegisterUsername - reserved username protection', () => {
    let validateRegisterUsername;
    beforeEach(async () => {
      const mod = await import('../../src/middleware/validation.js');
      validateRegisterUsername = mod.validateRegisterUsername;
    });

    test('rejects reserved username "admin" as email local part', () => {
      const req = mockReq({ email: 'admin@test.pl' });
      const res = mockRes();

      validateRegisterUsername(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects reserved username "test" as email local part', () => {
      const req = mockReq({ email: 'test@test.pl' });
      const res = mockRes();

      validateRegisterUsername(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects reserved username "moderator" as email local part', () => {
      const req = mockReq({ email: 'moderator@test.pl' });
      const res = mockRes();

      validateRegisterUsername(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('allows normal email addresses', () => {
      const req = mockReq({ email: 'john.doe@test.pl' });
      const res = mockRes();

      validateRegisterUsername(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('is case-insensitive for reserved names', () => {
      const req = mockReq({ email: 'ADMIN@test.pl' });
      const res = mockRes();

      validateRegisterUsername(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('passes when no email provided (handled by other middleware)', () => {
      const req = mockReq({});
      const res = mockRes();

      validateRegisterUsername(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('validateCurrencyCode', () => {
    let validateCurrencyCode;
    beforeEach(async () => {
      const mod = await import('../../src/middleware/validation.js');
      validateCurrencyCode = mod.validateCurrencyCode;
    });

    test('passes valid 3-letter uppercase currency code', () => {
      const req = mockReq({}, { currency: 'EUR' });
      const res = mockRes();

      validateCurrencyCode(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('rejects lowercase currency code', () => {
      const req = mockReq({}, { currency: 'eur' });
      const res = mockRes();

      validateCurrencyCode(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects currency code shorter than 3 letters', () => {
      const req = mockReq({}, { currency: 'EU' });
      const res = mockRes();

      validateCurrencyCode(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects currency code longer than 3 letters', () => {
      const req = mockReq({}, { currency: 'EURO' });
      const res = mockRes();

      validateCurrencyCode(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects currency code with numbers', () => {
      const req = mockReq({}, { currency: 'EU1' });
      const res = mockRes();

      validateCurrencyCode(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('validateDateParam', () => {
    let validateDateParam;
    beforeEach(async () => {
      const mod = await import('../../src/middleware/validation.js');
      validateDateParam = mod.validateDateParam;
    });

    test('passes when no date is provided', () => {
      const req = mockReq({}, {}, {});
      const res = mockRes();

      validateDateParam(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('passes valid date in YYYY-MM-DD format', () => {
      const req = mockReq({}, {}, { date: '2026-02-05' });
      const res = mockRes();

      validateDateParam(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('rejects invalid date format', () => {
      const req = mockReq({}, {}, { date: 'not-a-date' });
      const res = mockRes();

      validateDateParam(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('validateResetToken', () => {
    let validateResetToken;
    beforeEach(async () => {
      const mod = await import('../../src/middleware/validation.js');
      validateResetToken = mod.validateResetToken;
    });

    test('passes valid 64-character hex token', () => {
      const req = mockReq({ token: 'a'.repeat(64), password: 'Password123' });
      const res = mockRes();

      validateResetToken(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('rejects token shorter than 64 characters', () => {
      const req = mockReq({ token: 'a'.repeat(63) });
      const res = mockRes();

      validateResetToken(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('rejects missing token', () => {
      const req = mockReq({});
      const res = mockRes();

      validateResetToken(req, res, mockNext);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});
