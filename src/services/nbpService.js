import { supabase } from '../config/database.js';

const NBP_API_BASE = 'https://api.nbp.pl/api/exchangerates/rates/a';
const CACHE_TTL = 3600000;

const cache = new Map();

const fetchFromNBP = async (currencyCode, date = null) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const url = date
      ? `${NBP_API_BASE}/${currencyCode}/${date}/?format=json`
      : `${NBP_API_BASE}/${currencyCode}/?format=json`;

    const response = await fetch(url, { signal: controller.signal });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`NBP API error: ${response.status}`);
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('NBP API request timeout');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const fetchHistoryFromNBP = async (currencyCode, startDate, endDate) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const url = `${NBP_API_BASE}/${currencyCode}/${startDate}/${endDate}/?format=json`;
    const response = await fetch(url, { signal: controller.signal });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`NBP API error: ${response.status}`);
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('NBP API request timeout');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

export const getExchangeRate = async (currencyCode, date = null) => {
  const cacheKey = `${currencyCode}_${date || 'latest'}`;

  if (cache.has(cacheKey)) {
    const cached = cache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL) return cached.data;
    cache.delete(cacheKey);
  }

  try {
    let q = supabase.from('exchange_rates').select('*').eq('currency_code', currencyCode);
    if (date) {
      q = q.eq('rate_date', date).maybeSingle();
    } else {
      q = q.order('rate_date', { ascending: false }).limit(1).maybeSingle();
    }
    const { data: row } = await q;
    if (row) {
      const cacheData = { currency: currencyCode, date: row.rate_date, rate: parseFloat(row.rate_value), source: 'database' };
      cache.set(cacheKey, { data: cacheData, timestamp: Date.now() });
      return cacheData;
    }
  } catch {
  }

  let nbpData = await fetchFromNBP(currencyCode, date);
  if (!nbpData || !nbpData.rates || nbpData.rates.length === 0) {
    if (date) nbpData = await fetchFromNBP(currencyCode, null);
    if (!nbpData || !nbpData.rates || nbpData.rates.length === 0) return null;
  }

  const rate = nbpData.rates[0];
  const rateDate = rate.effectiveDate;
  const rateValue = rate.mid;

  try {
    await supabase.from('exchange_rates').upsert(
      { currency_code: currencyCode, rate_date: rateDate, rate_value: rateValue },
      { onConflict: 'currency_code,rate_date', ignoreDuplicates: true }
    );
  } catch {
  }

  const result = { currency: currencyCode, date: rateDate, rate: rateValue, source: 'nbp' };
  cache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
};

const countWorkdays = (start, end) => {
  let count = 0;
  const d = new Date(start);
  const e = new Date(end);
  while (d <= e) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) count++;
    d.setDate(d.getDate() + 1);
  }
  return count;
};

export const getRateHistory = async (currencyCode, startDate, endDate) => {
  const expectedDays = countWorkdays(startDate, endDate);
  const minRequired = Math.max(2, Math.floor(expectedDays * 0.7));

  try {
    const { data: rows } = await supabase
      .from('exchange_rates')
      .select('currency_code, rate_date, rate_value')
      .eq('currency_code', currencyCode)
      .gte('rate_date', startDate)
      .lte('rate_date', endDate)
      .order('rate_date', { ascending: true });

    if (rows && rows.length >= minRequired) {
      return rows.map(row => ({ currency: row.currency_code, date: row.rate_date, rate: parseFloat(row.rate_value) }));
    }
  } catch {
  }

  try {
    const nbpData = await fetchHistoryFromNBP(currencyCode, startDate, endDate);
    if (!nbpData || !nbpData.rates || nbpData.rates.length === 0) return [];

    try {
      await supabase.from('exchange_rates').upsert(
        nbpData.rates.map(r => ({ currency_code: currencyCode, rate_date: r.effectiveDate, rate_value: r.mid })),
        { onConflict: 'currency_code,rate_date', ignoreDuplicates: true }
      );
    } catch {
    }

    return nbpData.rates.map(r => ({ currency: currencyCode, date: r.effectiveDate, rate: r.mid }));
  } catch {
    return [];
  }
};

setInterval(() => cache.clear(), CACHE_TTL);
