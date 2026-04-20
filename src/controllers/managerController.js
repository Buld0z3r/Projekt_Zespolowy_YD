import * as authService from '../services/authService.js';
import { supabase } from '../config/database.js';

export const listUsers = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const [users, total] = await Promise.all([
      authService.getAllUsers({ limit, offset, role: 'user' }),
      authService.getUserCount({ role: 'user' })
    ]);

    res.json({
      success: true,
      data: { users, total, limit, offset }
    });
  } catch (error) {
    next(error);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = await authService.getUserById(userId);

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (user.role !== 'user') {
      return res.status(403).json({ success: false, error: 'Access denied: can only view regular user accounts' });
    }

    const history = await authService.getUserSearchHistorySummary(userId);

    res.json({
      success: true,
      data: { ...user, recentSearchHistory: history }
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserEmail = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    const existingUser = await authService.getUserById(userId);
    if (!existingUser) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (existingUser.role !== 'user') {
      return res.status(403).json({ success: false, error: 'Access denied: can only edit regular user accounts' });
    }

    const updated = await authService.updateUserEmail(userId, email);

    res.json({
      success: true,
      message: 'User email updated',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

export const resetUserPassword = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8) {
      return res.status(400).json({ success: false, error: 'Password must be at least 8 characters' });
    }

    const existingUser = await authService.getUserById(userId);
    if (!existingUser) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (existingUser.role !== 'user') {
      return res.status(403).json({ success: false, error: 'Access denied: can only reset passwords for regular user accounts' });
    }

    const updated = await authService.updateUserPassword(userId, password);

    res.json({
      success: true,
      message: 'User password updated',
      data: { id: updated.id, email: updated.email }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUserHistory = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const existingUser = await authService.getUserById(userId);
    if (!existingUser) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (existingUser.role !== 'user') {
      return res.status(403).json({ success: false, error: 'Access denied: can only manage regular user accounts' });
    }

    await supabase.from('search_history').delete().eq('user_id', userId);

    res.json({
      success: true,
      message: 'User search history cleared'
    });
  } catch (error) {
    next(error);
  }
};
