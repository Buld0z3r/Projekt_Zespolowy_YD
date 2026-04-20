import express from 'express';
import cors from 'cors';
import { errorHandler, notFound } from '../../src/middleware/errorHandler.js';
import { authenticateToken, requireRole } from '../../src/middleware/auth.js';
import {
  validateEmail,
  validateLoginIdentifier,
  validatePassword,
  validateRegisterUsername,
  validateResetToken,
  validateCurrencyCode,
  validateDateParam
} from '../../src/middleware/validation.js';
import * as authController from '../../src/controllers/authController.js';
import * as ratesController from '../../src/controllers/ratesController.js';
import * as profileController from '../../src/controllers/profileController.js';
import * as currenciesController from '../../src/controllers/currenciesController.js';
import * as adminController from '../../src/controllers/adminController.js';
import * as managerController from '../../src/controllers/managerController.js';

const noopMiddleware = (req, res, next) => next();

export const createTestApp = () => {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'Currenty Backend API'
    });
  });

  app.get('/api/demo/rate', (req, res) => {
    const { currency = 'EUR', date } = req.query;
    const baseRates = {
      EUR: 4.2183, USD: 3.9876, GBP: 5.0521, CHF: 4.5102, JPY: 0.0265,
      CZK: 0.1731, DKK: 0.5762, NOK: 0.3613, SEK: 0.3671, AUD: 2.5234,
      CAD: 2.9012, HUF: 0.0109, RON: 0.8621, BGN: 2.1576, TRY: 0.1215,
      ILS: 1.0845, NZD: 2.3612, SGD: 2.9511, HKD: 0.5096, MXN: 0.2019, ZAR: 0.2103
    };
    const rate = baseRates[currency] || 4.0000;
    const fluctuation = (Math.random() - 0.5) * 0.02;
    const finalRate = Math.round((rate + fluctuation) * 10000) / 10000;
    const rateDate = date || new Date().toISOString().split('T')[0];
    res.json({
      success: true, demo: true,
      data: { currency, date: rateDate, rate: finalRate, formattedRate: `${finalRate.toFixed(4)} PLN` }
    });
  });

  app.get('/api/demo/history', (req, res) => {
    const { currency = 'EUR', days = 30 } = req.query;
    const baseRate = 4.2183;
    const rates = [], labels = [], values = [];
    for (let i = parseInt(days); i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const fluctuation = (Math.random() - 0.5) * 0.15;
      const rate = Math.round((baseRate + fluctuation) * 10000) / 10000;
      rates.push({ currency, date: dateStr, rate });
      labels.push(dateStr);
      values.push(rate);
    }
    res.json({
      success: true, demo: true,
      data: { currency, startDate: labels[0], endDate: labels[labels.length - 1], rates, chart: { labels, values } }
    });
  });

  app.post('/api/auth/register', noopMiddleware, validateEmail, validateRegisterUsername, validatePassword, authController.register);
  app.post('/api/auth/login', noopMiddleware, validateLoginIdentifier, authController.login);
  app.post('/api/auth/forgot-password', noopMiddleware, validateEmail, authController.forgotPassword);
  app.post('/api/auth/reset-password', noopMiddleware, validateResetToken, validatePassword, authController.resetPassword);

  app.get('/api/rates/:currency', noopMiddleware, validateCurrencyCode, validateDateParam, authenticateToken, ratesController.getCurrentRate);
  app.get('/api/rates/:currency/history', noopMiddleware, validateCurrencyCode, authenticateToken, ratesController.getRateHistory);

  app.get('/api/profile', noopMiddleware, authenticateToken, profileController.getProfile);
  app.get('/api/profile/history', noopMiddleware, authenticateToken, profileController.getSearchHistory);

  app.get('/api/currencies', currenciesController.getAllCurrencies);

  const requireAdminMw = [authenticateToken, requireRole('admin')];
  const requireManagerMw = [authenticateToken, requireRole('admin', 'manager')];

  app.get('/api/admin/stats', noopMiddleware, ...requireAdminMw, adminController.getSystemStats);
  app.get('/api/admin/users', noopMiddleware, ...requireAdminMw, adminController.listUsers);
  app.get('/api/admin/users/:userId', noopMiddleware, ...requireAdminMw, adminController.getUser);
  app.patch('/api/admin/users/:userId/role', noopMiddleware, ...requireAdminMw, adminController.updateUserRole);
  app.patch('/api/admin/users/:userId/password', noopMiddleware, ...requireAdminMw, adminController.resetUserPassword);
  app.delete('/api/admin/users/:userId', noopMiddleware, ...requireAdminMw, adminController.deleteUser);
  app.delete('/api/admin/users/:userId/history', noopMiddleware, ...requireAdminMw, adminController.deleteUserHistory);

  app.get('/api/manager/users', noopMiddleware, ...requireManagerMw, managerController.listUsers);
  app.get('/api/manager/users/:userId', noopMiddleware, ...requireManagerMw, managerController.getUser);
  app.patch('/api/manager/users/:userId/email', noopMiddleware, ...requireManagerMw, managerController.updateUserEmail);
  app.patch('/api/manager/users/:userId/password', noopMiddleware, ...requireManagerMw, managerController.resetUserPassword);
  app.delete('/api/manager/users/:userId/history', noopMiddleware, ...requireManagerMw, managerController.deleteUserHistory);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};
