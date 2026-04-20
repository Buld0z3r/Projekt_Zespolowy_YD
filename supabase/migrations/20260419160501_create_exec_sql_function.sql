/*
  # Create exec_sql helper function for backend

  Creates a security definer function that allows executing raw SQL queries
  via Supabase RPC from the backend using the service role.
  This is needed because the direct pg connection (pooler) is not working.
*/

CREATE OR REPLACE FUNCTION exec_sql(sql text, params text[] DEFAULT '{}')
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result json;
BEGIN
  EXECUTE 'SELECT json_agg(t) FROM (' || sql || ') t' INTO result;
  RETURN COALESCE(result, '[]'::json);
END;
$$;
