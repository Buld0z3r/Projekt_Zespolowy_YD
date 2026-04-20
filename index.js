import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import authRoutes from './src/routes/authRoutes.js';
import ratesRoutes from './src/routes/ratesRoutes.js';
import profileRoutes from './src/routes/profileRoutes.js';
import currenciesRoutes from './src/routes/currenciesRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';
import managerRoutes from './src/routes/managerRoutes.js';
import { errorHandler, notFound } from './src/middleware/errorHandler.js';
import { pool } from './src/config/database.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

const corsOptions = {
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(join(__dirname, 'public')));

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
    success: true,
    demo: true,
    data: {
      currency,
      date: rateDate,
      rate: finalRate,
      formattedRate: `${finalRate.toFixed(4)} PLN`
    }
  });
});

app.get('/api/demo/history', (req, res) => {
  const { currency = 'EUR', days = 30 } = req.query;
  const baseRate = 4.2183;
  const rates = [];
  const labels = [];
  const values = [];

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
    success: true,
    demo: true,
    data: {
      currency,
      startDate: labels[0],
      endDate: labels[labels.length - 1],
      rates,
      chart: { labels, values }
    }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/rates', ratesRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/currencies', currenciesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/manager', managerRoutes);

app.use(notFound);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Currenty Backend API running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

const gracefulShutdown = async () => {
  console.log('Shutting down gracefully...');
  server.close(() => {
    console.log('HTTP server closed');
    pool.end(() => {
      console.log('Database pool closed');
      process.exit(0);
    });
  });

  setTimeout(() => {
    console.error('Forced shutdown');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

export default app;
