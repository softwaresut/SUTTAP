import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

let cachedClient = null;
let cachedSig = '';

function cleanEnv(val) {
  return String(val || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

export function isSupabaseConfigured() {
  return Boolean(cleanEnv(process.env.SUPABASE_URL) && cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export function getSupabaseAdmin() {
  const url = cleanEnv(process.env.SUPABASE_URL);
  const key = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) return null;

  const sig = `${url}|${key.slice(0, 12)}`;
  if (cachedClient && cachedSig === sig) return cachedClient;

  cachedClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { transport: WebSocket },
  });
  cachedSig = sig;
  return cachedClient;
}
