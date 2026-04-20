/*
  # Add roles and username to users table

  1. Changes to `users` table
    - `username` (varchar(50), unique, nullable initially) - login username for admin/manager accounts
    - `role` (varchar(20), default 'user') - role: 'user', 'manager', 'admin'

  2. Notes
    - Existing users keep role = 'user'
    - Username is nullable so existing email-only users are unaffected
    - Admin and manager accounts will have both username and email set
*/

ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE tablename = 'users' AND indexname = 'users_username_key'
  ) THEN
    CREATE UNIQUE INDEX users_username_key ON users(username) WHERE username IS NOT NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
