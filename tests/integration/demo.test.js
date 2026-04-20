import { describe, test, expect, beforeAll } from '@jest/globals';
import request from 'supertest';
import { createTestApp } from '../helpers/testApp.js';

describe('Demo Endpoints (for frontend offline mode)', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('GET /api/demo/rate', () => {
    test('returns demo rate for EUR without auth', async () => {
      const response = await request(app).get('/api/demo/rate?currency=EUR');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.demo).toBe(true);
    });

    test('returns data structure matching real rates endpoint', async () => {
      const response = await request(app).get('/api/demo/rate?currency=EUR');
      const { data } = response.body;
      expect(data).toHaveProperty('currency');
      expect(data).toHaveProperty('date');
      expect(data).toHaveProperty('rate');
      expect(data).toHaveProperty('formattedRate');
    });

    test('formattedRate includes PLN suffix', async () => {
      const response = await request(app).get('/api/demo/rate?currency=EUR');
      expect(response.body.data.formattedRate).toContain('PLN');
    });

    test('defaults to EUR when no currency specified', async () => {
      const response = await request(app).get('/api/demo/rate');
      expect(response.body.data.currency).toBe('EUR');
    });

    test('returns numeric rate value', async () => {
      const response = await request(app).get('/api/demo/rate?currency=USD');
      expect(typeof response.body.data.rate).toBe('number');
      expect(response.body.data.rate).toBeGreaterThan(0);
    });

    test('accepts date parameter', async () => {
      const response = await request(app).get('/api/demo/rate?currency=EUR&date=2026-02-05');
      expect(response.body.data.date).toBe('2026-02-05');
    });
  });

  describe('GET /api/demo/history', () => {
    test('returns demo history without auth', async () => {
      const response = await request(app).get('/api/demo/history?currency=EUR&days=30');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.demo).toBe(true);
    });

    test('returns chart data for Chart.js', async () => {
      const response = await request(app).get('/api/demo/history?currency=EUR&days=30');
      expect(response.body.data.chart).toHaveProperty('labels');
      expect(response.body.data.chart).toHaveProperty('values');
    });

    test('chart labels and values have same length', async () => {
      const response = await request(app).get('/api/demo/history?currency=EUR&days=7');
      const { chart } = response.body.data;
      expect(chart.labels.length).toBe(chart.values.length);
    });

    test('returns startDate and endDate', async () => {
      const response = await request(app).get('/api/demo/history?currency=EUR');
      expect(response.body.data).toHaveProperty('startDate');
      expect(response.body.data).toHaveProperty('endDate');
    });

    test('defaults to EUR when no currency specified', async () => {
      const response = await request(app).get('/api/demo/history');
      expect(response.body.data.currency).toBe('EUR');
    });

    test('returns rates array', async () => {
      const response = await request(app).get('/api/demo/history?currency=EUR&days=5');
      expect(Array.isArray(response.body.data.rates)).toBe(true);
    });
  });
});
