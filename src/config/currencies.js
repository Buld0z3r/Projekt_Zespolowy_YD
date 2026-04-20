export const SUPPORTED_CURRENCIES = [
  'EUR',
  'USD',
  'GBP',
  'CHF',
  'JPY',
  'CZK',
  'DKK',
  'NOK',
  'SEK',
  'AUD',
  'CAD',
  'HUF',
  'RON',
  'BGN',
  'TRY',
  'ILS',
  'NZD',
  'SGD',
  'HKD',
  'MXN',
  'ZAR',
  'BRL',
  'INR',
  'CNY',
  'KRW',
  'THB',
  'MYR',
  'IDR',
  'PHP',
  'CLP',
  'ISK',
  'HRK'
];

export const getCurrencyList = () => {
  return SUPPORTED_CURRENCIES.map(code => ({
    code,
    name: code
  }));
};

export const isSupportedCurrency = (code) => {
  return SUPPORTED_CURRENCIES.includes(code.toUpperCase());
};
