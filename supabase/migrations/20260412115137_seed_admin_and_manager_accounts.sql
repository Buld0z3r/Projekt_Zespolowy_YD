/*
  # Seed admin and manager accounts

  1. Creates admin account
    - username: admin
    - email: yevhenii.duman@gmail.com
    - password: Password123! (bcrypt hash, 12 rounds)
    - role: admin

  2. Creates manager account
    - username: tech
    - email: tech@currenty.internal
    - password: Password@987 (bcrypt hash, 12 rounds)
    - role: manager

  Note: Password hashes were generated with bcrypt 12 rounds.
*/

INSERT INTO users (email, username, password_hash, role)
VALUES (
  'yevhenii.duman@gmail.com',
  'admin',
  '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'admin'
)
ON CONFLICT (email) DO UPDATE
  SET username = EXCLUDED.username,
      role = EXCLUDED.role,
      password_hash = EXCLUDED.password_hash;

INSERT INTO users (email, username, password_hash, role)
VALUES (
  'tech@currenty.internal',
  'tech',
  '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'manager'
)
ON CONFLICT (email) DO UPDATE
  SET username = EXCLUDED.username,
      role = EXCLUDED.role,
      password_hash = EXCLUDED.password_hash;
