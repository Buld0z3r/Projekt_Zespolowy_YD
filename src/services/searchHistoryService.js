import { supabase } from '../config/database.js';

const MAX_HISTORY_ITEMS = 50;

export const addSearchHistory = async (userId, currencyCode, rateDate, rateValue) => {
  await supabase.from('search_history').insert({ user_id: userId, currency_code: currencyCode, rate_date: rateDate, rate_value: rateValue });

  const { count } = await supabase.from('search_history').select('id', { count: 'exact', head: true }).eq('user_id', userId);

  if (count > MAX_HISTORY_ITEMS) {
    const { data: oldest } = await supabase
      .from('search_history')
      .select('id')
      .eq('user_id', userId)
      .order('searched_at', { ascending: true })
      .limit(count - MAX_HISTORY_ITEMS);

    if (oldest && oldest.length > 0) {
      await supabase.from('search_history').delete().in('id', oldest.map(r => r.id));
    }
  }
};

export const getUserSearchHistory = async (userId, limit = 50) => {
  const { data } = await supabase
    .from('search_history')
    .select('currency_code, searched_at, rate_date, rate_value')
    .eq('user_id', userId)
    .order('searched_at', { ascending: false })
    .limit(limit);

  return (data || []).map(row => ({
    currency: row.currency_code,
    searchedAt: row.searched_at,
    date: row.rate_date,
    rate: parseFloat(row.rate_value)
  }));
};
