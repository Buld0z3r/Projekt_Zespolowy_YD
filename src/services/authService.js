import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { supabase } from '../config/database.js';
import { jwtConfig } from '../config/jwt.js';

const BCRYPT_ROUNDS = 12;
const DUMMY_HASH = '$2b$12$invalidhashusedtopreventimingtax.attacksbyrunningbcrypt0';

export const registerUser = async (email, password) => {
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (existing) {
    const err = new Error('User with this email already exists');
    err.code = '23505';
    err.status = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const { data, error } = await supabase
    .from('users')
    .insert({ email: email.toLowerCase(), password_hash: passwordHash, role: 'user' })
    .select('id, email, role, created_at')
    .single();

  if (error) throw new Error(error.message);
  return data;
};

export const loginUser = async (identifier, password) => {
  const normalized = identifier.toLowerCase();

  const { data: user } = await supabase
    .from('users')
    .select('id, email, username, password_hash, role')
    .or(`email.eq.${normalized},username.eq.${normalized}`)
    .maybeSingle();

  const hashToCompare = user ? user.password_hash : DUMMY_HASH;
  const isValid = await bcrypt.compare(password, hashToCompare);

  if (!user || !isValid) throw new Error('Invalid credentials');

  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );

  return {
    token,
    user: { id: user.id, email: user.email, username: user.username || null, role: user.role }
  };
};

export const createPasswordResetToken = async (email) => {
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (!user) return null;

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 3600000).toISOString();

  const { error } = await supabase
    .from('password_reset_tokens')
    .insert({ user_id: user.id, token, expires_at: expiresAt });

  if (error) throw new Error(error.message);
  return token;
};

export const resetPassword = async (token, newPassword) => {
  const { data: resetToken } = await supabase
    .from('password_reset_tokens')
    .select('user_id, expires_at, used')
    .eq('token', token)
    .maybeSingle();

  if (!resetToken) throw new Error('Invalid reset token');
  if (resetToken.used) throw new Error('Reset token has already been used');
  if (new Date() > new Date(resetToken.expires_at)) throw new Error('Reset token has expired');

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  await supabase.from('users').update({ password_hash: passwordHash }).eq('id', resetToken.user_id);
  await supabase.from('password_reset_tokens').update({ used: true }).eq('token', token);

  return true;
};

export const getUserById = async (userId) => {
  const { data } = await supabase
    .from('users')
    .select('id, email, username, role, created_at')
    .eq('id', userId)
    .maybeSingle();
  return data || null;
};

export const getAllUsers = async ({ limit = 50, offset = 0, role } = {}) => {
  let q = supabase.from('users').select('id, email, username, role, created_at').order('created_at', { ascending: false }).range(offset, offset + limit - 1);
  if (role) q = q.eq('role', role);
  const { data } = await q;
  return data || [];
};

export const getUserCount = async ({ role } = {}) => {
  let q = supabase.from('users').select('id', { count: 'exact', head: true });
  if (role) q = q.eq('role', role);
  const { count } = await q;
  return count || 0;
};

export const updateUserRole = async (userId, role) => {
  const allowed = ['user', 'manager', 'admin'];
  if (!allowed.includes(role)) throw new Error('Invalid role');

  const { data, error } = await supabase
    .from('users')
    .update({ role })
    .eq('id', userId)
    .select('id, email, username, role, created_at')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('User not found');
  return data;
};

export const deleteUser = async (userId) => {
  const { data, error } = await supabase
    .from('users')
    .delete()
    .eq('id', userId)
    .select('id, email, role')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('User not found');
  return data;
};

export const updateUserPassword = async (userId, newPassword) => {
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  const { data, error } = await supabase
    .from('users')
    .update({ password_hash: passwordHash })
    .eq('id', userId)
    .select('id, email, role')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('User not found');
  return data;
};

export const getUserSearchHistorySummary = async (userId) => {
  const { data } = await supabase
    .from('search_history')
    .select('currency_code, searched_at, rate_date, rate_value')
    .eq('user_id', userId)
    .order('searched_at', { ascending: false })
    .limit(20);
  return data || [];
};

export const updateUserEmail = async (userId, email) => {
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (existing && existing.id !== userId) {
    const err = new Error('Email already in use');
    err.status = 409;
    throw err;
  }

  const { data, error } = await supabase
    .from('users')
    .update({ email: email.toLowerCase() })
    .eq('id', userId)
    .select('id, email, username, role')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('User not found');
  return data;
};
