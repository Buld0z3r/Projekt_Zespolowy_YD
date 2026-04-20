import * as searchHistoryService from '../services/searchHistoryService.js';
import * as authService from '../services/authService.js';

export const getSearchHistory = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const history = await searchHistoryService.getUserSearchHistory(userId);

    res.json({
      success: true,
      data: {
        history
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const user = await authService.getUserById(userId);
    const history = await searchHistoryService.getUserSearchHistory(userId, 50);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: {
        email: user.email,
        registeredAt: user.created_at,
        searchHistory: history
      }
    });
  } catch (error) {
    next(error);
  }
};
