import express from 'express';
import * as ratesController from '../controllers/ratesController.js';
import { validateCurrencyCode, validateDateParam } from '../middleware/validation.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { apiLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

router.get(
  '/:currency',
  apiLimiter,
  validateCurrencyCode,
  validateDateParam,
  optionalAuth,
  ratesController.getCurrentRate
);

router.get(
  '/:currency/history',
  apiLimiter,
  validateCurrencyCode,
  optionalAuth,
  ratesController.getRateHistory
);

export default router;
