import { describe, test, expect } from '@jest/globals';
import { getCurrencyList, isSupportedCurrency, SUPPORTED_CURRENCIES } from '../../src/config/currencies.js';

describe('Currencies Config', () => {
  describe('SUPPORTED_CURRENCIES', () => {
    test('contains required currencies from frontend dropdown', () => {
      const required = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CZK', 'DKK', 'NOK', 'SEK', 'AUD', 'CAD', 'HUF', 'RON', 'BGN', 'TRY', 'ILS', 'NZD', 'SGD', 'HKD', 'MXN', 'ZAR'];
      required.forEach(code => {
        expect(SUPPORTED_CURRENCIES).toContain(code);
      });
    });

    test('contains at least 21 currencies matching frontend dropdown', () => {
      expect(SUPPORTED_CURRENCIES.length).toBeGreaterThanOrEqual(21);
    });

    test('all currency codes are 3 uppercase letters', () => {
      SUPPORTED_CURRENCIES.forEach(code => {
        expect(code).toMatch(/^[A-Z]{3}$/);
      });
    });

    test('no duplicate currency codes', () => {
      const unique = new Set(SUPPORTED_CURRENCIES);
      expect(unique.size).toBe(SUPPORTED_CURRENCIES.length);
    });
  });

  describe('getCurrencyList()', () => {
    test('returns array of objects with code and name', () => {
      const list = getCurrencyList();
      expect(Array.isArray(list)).toBe(true);
      list.forEach(item => {
        expect(item).toHaveProperty('code');
        expect(item).toHaveProperty('name');
      });
    });

    test('returns correct number of currencies', () => {
      const list = getCurrencyList();
      expect(list.length).toBe(SUPPORTED_CURRENCIES.length);
    });

    test('first currency is EUR matching frontend default', () => {
      const list = getCurrencyList();
      expect(list[0].code).toBe('EUR');
    });
  });

  describe('isSupportedCurrency()', () => {
    test('returns true for supported currency', () => {
      expect(isSupportedCurrency('EUR')).toBe(true);
      expect(isSupportedCurrency('USD')).toBe(true);
      expect(isSupportedCurrency('GBP')).toBe(true);
    });

    test('returns false for unsupported currency', () => {
      expect(isSupportedCurrency('XXX')).toBe(false);
      expect(isSupportedCurrency('ABC')).toBe(false);
    });

    test('handles lowercase input', () => {
      expect(isSupportedCurrency('eur')).toBe(true);
      expect(isSupportedCurrency('usd')).toBe(true);
    });
  });
});
