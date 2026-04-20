/*
  # Create users table

  1. New Tables
    - `users`
      - `id` (uuid, primary key) - Unikalny identyfikator użytkownika
      - `email` (varchar(255), unique) - Adres e-mail użytkownika (unikalny, znormalizowany)
      - `password_hash` (varchar(255)) - Hash bcrypt hasła, 12 rund (~250ms operacje)
      - `created_at` (timestamp) - Data i czas rejestracji konta
  
  2. Security
    - Enable RLS on `users` table
    - Add policy for authenticated users to read their own data
    - Add policy for authenticated users to update their own data
  
  3. Important Notes
    - Email addresses are stored in lowercase for consistency
    - Password hashes use bcrypt with 12 rounds for security
    - RLS ensures users can only access their own account data
*/

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own data"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);