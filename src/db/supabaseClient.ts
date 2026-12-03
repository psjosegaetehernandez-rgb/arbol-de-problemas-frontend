import { createClient } from '@supabase/supabase-js';

// La clave "publishable" (anon) es pública por diseño: la seguridad real la dan
// las políticas RLS de supabase/schema.sql. Se puede sobreescribir con variables
// de entorno (Vercel > Settings > Environment Variables).
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://smpmyhqppfryvhsyzuza.supabase.co';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_RcjM7DwIkSAk_WuX5Bxowg_baUgHd6s';

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});
