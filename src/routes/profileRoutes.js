import express from 'express';
import * as profileController from '../controllers/profileController.js';
import { authenticateToken } from '../middleware/auth.js';
import { apiLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

router.get(
  '/',
  apiLimiter,
  authenticateToken,
  profileController.getProfile
);

router.get(
  '/history',
  apiLimiter,
  authenticateToken,
  profileController.getSearchHistory
);

export default router;
