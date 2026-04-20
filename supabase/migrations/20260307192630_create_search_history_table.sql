/*
  # Create search_history table - Historia wyszukiwań użytkowników

  1. New Tables
    - `search_history`
      - `id` (uuid, primary key) - Unikalny identyfikator wpisu
      - `user_id` (uuid, foreign key) - Powiązanie z tabelą users
      - `currency_code` (varchar(3)) - Kod szukanej waluty
      - `searched_at` (timestamp) - Dokładny czas kliknięcia przycisku "Sprawdź kurs"
      - `rate_date` (date) - Data kursu zwróconego użytkownikowi
      - `rate_value` (decimal(10,4)) - Wartość kursu w momencie wyszukania
  
  2. Foreign Keys
    - user_id references users(id) with CASCADE delete
      (when user is deleted, their search history is also deleted)
  
  3. Indexes
    - Index on user_id for fast retrieval of user's search history
    - Index on searched_at for chronological ordering
  
  4. Security
    - Enable RLS on `search_history` table
    - Users can only read their own search history
    - Users can only insert their own search history
    - Users can delete their own search history
  
  5. Important Notes
    - Search history is personal data tied to specific users
    - Limited to last 50 searches per user (enforced in application logic)
    - Stores snapshot of rate at time of search for historical accuracy
*/

CREATE TABLE IF NOT EXISTS search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  currency_code VARCHAR(3) NOT NULL,
  searched_at TIMESTAMP DEFAULT now(),
  rate_date DATE NOT NULL,
  rate_value DECIMAL(10,4) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_search_history_user ON search_history(user_id);
CREATE INDEX IF NOT EXISTS idx_search_history_searched_at ON search_history(searched_at);

ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own search history"
  ON search_history
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own search history"
  ON search_history
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own search history"
  ON search_history
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);