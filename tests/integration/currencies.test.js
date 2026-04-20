import { describe, test, expect, beforeAll } from '@jest/globals';
import request from 'supertest';
import { createTestApp } from '../helpers/testApp.js';

describe('Currencies Endpoint', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  test('GET /api/currencies returns 200', async () => {
    const response = await request(app).get('/api/currencies');
    expect(response.status).toBe(200);
  });

  test('GET /api/currencies response has success: true', async () => {
    const response = await request(app).get('/api/currencies');
    expect(response.body.success).toBe(true);
  });

  test('GET /api/currencies returns data.currencies array', async () => {
    const response = await request(app).get('/api/currencies');
    expect(response.body.data).toBeDefined();
    expect(Array.isArray(response.body.data.currencies)).toBe(true);
  });

  test('GET /api/currencies includes EUR as first currency', async () => {
    const response = await request(app).get('/api/currencies');
    const currencies = response.body.data.currencies;
    expect(currencies[0].code).toBe('EUR');
  });

  test('GET /api/currencies contains all required frontend dropdown currencies', async () => {
    const response = await request(app).get('/api/currencies');
    const codes = response.body.data.currencies.map(c => c.code);
    const required = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CZK', 'DKK', 'NOK', 'SEK', 'AUD', 'CAD', 'HUF', 'RON', 'BGN', 'TRY', 'ILS', 'NZD', 'SGD', 'HKD', 'MXN', 'ZAR'];
    required.forEach(code => {
      expect(codes).toContain(code);
    });
  });

  test('GET /api/currencies each currency has code and name', () => {
    return request(app).get('/api/currencies').then(response => {
      response.body.data.currencies.forEach(currency => {
        expect(currency).toHaveProperty('code');
        expect(currency).toHaveProperty('name');
        expect(currency.code).toMatch(/^[A-Z]{3}$/);
      });
    });
  });

  test('GET /api/currencies does not require authentication', async () => {
    const response = await request(app)
      .get('/api/currencies')
      .set('Authorization', '');
    expect(response.status).toBe(200);
  });
});
