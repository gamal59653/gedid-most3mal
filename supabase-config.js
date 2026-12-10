
const SUPABASE_URL = "https://iloquygqboodvdldapts.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_MW5WkgwUEm8vtoQZ-kHAHw_peSQrcHo";

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
