import express from 'express';
import * as authController from '../controllers/authController.js';
import {
  validateEmail,
  validateLoginIdentifier,
  validatePassword,
  validateRegisterUsername,
  validateResetToken
} from '../middleware/validation.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  validateEmail,
  validateRegisterUsername,
  validatePassword,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  validateLoginIdentifier,
  authController.login
);

router.post(
  '/forgot-password',
  authLimiter,
  validateEmail,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  validateResetToken,
  validatePassword,
  authController.resetPassword
);

export default router;
