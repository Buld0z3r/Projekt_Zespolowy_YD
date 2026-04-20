import * as nbpService from '../services/nbpService.js';
import * as searchHistoryService from '../services/searchHistoryService.js';

export const getCurrentRate = async (req, res, next) => {
  try {
    const { currency } = req.params;
    const { date } = req.query;

    const rate = await nbpService.getExchangeRate(currency.toUpperCase(), date);

    if (!rate) {
      return res.status(404).json({
        success: false,
        error: 'Exchange rate not found for the specified currency and date'
      });
    }

    if (req.user) {
      await searchHistoryService.addSearchHistory(
        req.user.userId,
        rate.currency,
        rate.date,
        rate.rate
      );
    }

    res.json({
      success: true,
      data: {
        currency: rate.currency,
        date: rate.date,
        rate: rate.rate,
        formattedRate: `${rate.rate.toFixed(4)} PLN`
      }
    });
  } catch (error) {
    next(error);
  }
};

const lastWorkday = (from = new Date()) => {
  const d = new Date(from);
  const day = d.getDay();
  if (day === 0) d.setDate(d.getDate() - 2);
  else if (day === 6) d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

export const getRateHistory = async (req, res, next) => {
  try {
    const { currency } = req.params;
    let { startDate, endDate, days } = req.query;

    if (!days && (!startDate || !endDate)) {
      days = 30;
    }

    if (days) {
      const end = new Date();
      const start = new Date();
      start.setDate(start.getDate() - parseInt(days));

      endDate = lastWorkday(end);
      startDate = start.toISOString().split('T')[0];
    }

    const history = await nbpService.getRateHistory(
      currency.toUpperCase(),
      startDate,
      endDate
    );

    const chartData = {
      labels: history.map(h => h.date),
      values: history.map(h => h.rate)
    };

    res.json({
      success: true,
      data: {
        currency: currency.toUpperCase(),
        startDate,
        endDate,
        rates: history,
        chart: chartData
      }
    });
  } catch (error) {
    next(error);
  }
};
