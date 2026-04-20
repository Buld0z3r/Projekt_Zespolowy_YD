/*
  # Create exchange_rates table - Archiwum kursów NBP

  1. New Tables
    - `exchange_rates`
      - `id` (uuid, primary key) - Unikalny identyfikator rekordu
      - `currency_code` (varchar(3)) - Trzyliterowy kod waluty (EUR, USD, CHF...)
      - `rate_date` (date, unique composite) - Dzień, którego dotyczy kurs NBP
      - `rate_value` (decimal(10,4)) - Średni kurs w stosunku do PLN (4 miejsca dziesiętne)
      - `fetched_at` (timestamp) - Czas fizycznego zapisu do bazy
  
  2. Indexes
    - Composite unique index on (currency_code, rate_date) - INSERT ON CONFLICT DO NOTHING
    - Index on rate_date for date range queries
    - Index on currency_code for filtering
  
  3. Security
    - Enable RLS on `exchange_rates` table
    - All authenticated users can read exchange rates (public data from NBP)
    - Only service/admin can insert new rates (application logic, not end users)
  
  4. Important Notes
    - Data is sourced from NBP API (api.nbp.pl)
    - Composite unique constraint prevents duplicate entries for same currency + date
    - Rate values stored with 4 decimal precision for accuracy
*/

CREATE TABLE IF NOT EXISTS exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  currency_code VARCHAR(3) NOT NULL,
  rate_date DATE NOT NULL,
  rate_value DECIMAL(10,4) NOT NULL,
  fetched_at TIMESTAMP DEFAULT now(),
  UNIQUE(currency_code, rate_date)
);

CREATE INDEX IF NOT EXISTS idx_exchange_rates_date ON exchange_rates(rate_date);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_currency ON exchange_rates(currency_code);

ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read exchange rates"
  ON exchange_rates
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Public access to exchange rates"
  ON exchange_rates
  FOR SELECT
  TO anon
  USING (true);