import { createClient } from "@supabase/supabase-js";

// Somente no servidor (route handlers). A chave service role nunca vai ao navegador.
export function supabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase não configurado");
  return createClient(url, key, { auth: { persistSession: false } });
}
