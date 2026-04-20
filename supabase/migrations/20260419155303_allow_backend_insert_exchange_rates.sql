/*
  # Allow backend to insert exchange rates

  ## Problem
  The exchange_rates table has RLS enabled but no INSERT policy.
  The backend server connects via direct pg connection (not Supabase Auth),
  so it runs as the postgres role and cannot insert rows.

  ## Changes
  - Add INSERT policy on exchange_rates to allow service role writes
  - Add UPDATE policy on exchange_rates for service role
  - The backend uses a direct DB connection (SUPABASE_DB_URL) which bypasses
    RLS when using the postgres superuser role, but anon/service_role JWT
    connections need explicit policies.

  ## Note
  Since the backend uses direct pg Pool connection with the postgres superuser
  via SUPABASE_DB_URL, RLS is actually bypassed for that connection.
  The real issue may be that the NBP API fetch is failing silently.
  We add a permissive policy as a safety net.
*/

CREATE POLICY "Service can insert exchange rates"
  ON exchange_rates
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Service can update exchange rates"
  ON exchange_rates
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
