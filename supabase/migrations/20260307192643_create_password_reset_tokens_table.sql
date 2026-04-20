/*
  # Create password_reset_tokens table - Tokeny resetowania hasła

  1. New Tables
    - `password_reset_tokens`
      - `id` (uuid, primary key) - Unikalny identyfikator tokenu
      - `user_id` (uuid, foreign key) - Właściciel tokenu (referencja do users)
      - `token` (varchar(128)) - 64-znakowy ciąg hex (32 losowe bajty, crypto.randomBytes)
      - `expires_at` (timestamp) - Ważność tokenu (1 godzina od wygenerowania)
      - `used` (boolean, default false) - Flaga jednorazowego użycia
      - `created_at` (timestamp) - Data wygenerowania
  
  2. Foreign Keys
    - user_id references users(id) with CASCADE delete
  
  3. Indexes
    - Index on token for fast lookup during password reset
    - Index on expires_at for cleanup of expired tokens
  
  4. Security
    - Enable RLS on `password_reset_tokens` table
    - No SELECT policy - tokens are validated server-side only
    - No direct user access to this table
    - Application logic handles token validation
  
  5. Important Notes
    - Tokens are single-use (marked as 'used' after password reset)
    - Tokens expire after 1 hour
    - Token format: 64 hex characters (32 random bytes)
    - Old/expired tokens should be cleaned up periodically
*/

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(128) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_token ON password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_password_reset_expires ON password_reset_tokens(expires_at);

ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;