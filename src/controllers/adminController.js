import * as authService from '../services/authService.js';
import { supabase } from '../config/database.js';

export const listUsers = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const role = req.query.role || undefined;

    const [users, total] = await Promise.all([
      authService.getAllUsers({ limit, offset, role }),
      authService.getUserCount({ role })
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

    const history = await authService.getUserSearchHistorySummary(userId);

    res.json({
      success: true,
      data: { ...user, recentSearchHistory: history }
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({ success: false, error: 'Role is required' });
    }

    if (userId === req.user.userId) {
      return res.status(400).json({ success: false, error: 'Cannot change your own role' });
    }

    const updated = await authService.updateUserRole(userId, role);

    res.json({
      success: true,
      message: 'User role updated',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (userId === req.user.userId) {
      return res.status(400).json({ success: false, error: 'Cannot delete your own account' });
    }

    const deleted = await authService.deleteUser(userId);

    res.json({
      success: true,
      message: 'User deleted',
      data: deleted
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

export const getSystemStats = async (req, res, next) => {
  try {
    const [totalUsers, totalAdmins, totalManagers, totalRegularUsers] = await Promise.all([
      authService.getUserCount(),
      authService.getUserCount({ role: 'admin' }),
      authService.getUserCount({ role: 'manager' }),
      authService.getUserCount({ role: 'user' })
    ]);

    const { count: ratesCached } = await supabase.from('exchange_rates').select('id', { count: 'exact', head: true });
    const { count: historyTotal } = await supabase.from('search_history').select('id', { count: 'exact', head: true });

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          admins: totalAdmins,
          managers: totalManagers,
          regular: totalRegularUsers
        },
        exchangeRates: {
          cached: ratesCached || 0
        },
        searchHistory: {
          total: historyTotal || 0
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUserHistory = async (req, res, next) => {
  try {
    const { userId } = req.params;

    await supabase.from('search_history').delete().eq('user_id', userId);

    res.json({
      success: true,
      message: 'User search history cleared'
    });
  } catch (error) {
    next(error);
  }
};
