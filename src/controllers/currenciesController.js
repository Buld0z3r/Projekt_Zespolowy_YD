import { getCurrencyList } from '../config/currencies.js';

export const getAllCurrencies = (req, res) => {
  const currencies = getCurrencyList();

  res.json({
    success: true,
    data: currencies
  });
};
