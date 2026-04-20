import * as authService from '../services/authService.js';

export const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await authService.registerUser(email, password);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          createdAt: user.created_at
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, username, password } = req.body;
    const identifier = username || email;

    if (!identifier) {
      return res.status(400).json({ success: false, error: 'Email or username is required' });
    }

    const result = await authService.loginUser(identifier, password);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token: result.token,
        user: result.user
      }
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const token = await authService.createPasswordResetToken(email);

    if (!token) {
      return res.json({
        success: true,
        message: 'If the email exists, a reset token has been generated'
      });
    }

    res.json({
      success: true,
      message: 'Password reset token generated',
      data: {
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    await authService.resetPassword(token, password);

    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    next(error);
  }
};
