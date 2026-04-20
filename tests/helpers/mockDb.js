import { jest } from '@jest/globals';

export const mockQuery = jest.fn();
export const mockPool = {
  query: mockQuery,
  end: jest.fn()
};

export const resetMocks = () => {
  mockQuery.mockReset();
};

export const mockUserRow = {
  id: 'test-user-uuid-1234',
  email: 'test@test.pl',
  password_hash: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/HS.i',
  created_at: new Date('2026-01-01T00:00:00Z')
};

export const mockResetTokenRow = {
  user_id: 'test-user-uuid-1234',
  expires_at: new Date(Date.now() + 3600000),
  used: false
};
