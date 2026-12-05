const { createClient } = require('@supabase/supabase-js');

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.'
  );
}

// IMPORTANT: this must always be the SERVICE ROLE key, never the anon key.
// The service role key bypasses Row Level Security, which is intentional
// here since this backend is the only thing allowed to touch the tables
// (see supabase/schema.sql — RLS is enabled with zero client policies).
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false },
  }
);

module.exports = supabase;
