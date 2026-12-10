// Clientes do Supabase (carregados sob demanda: a biblioteca só é baixada quando alguém precisa dela).
// Só a chave pública entra no site; quem decide o que pode ser lido ou escrito é o RLS do banco.
import type { SupabaseClient } from '@supabase/supabase-js';
import { LearningError } from './errors';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

/** O site foi construído com as variáveis do Supabase? (ver docs/supabase-setup.md) */
export const isSupabaseConfigured = Boolean(url && key);

const notConfigured = () =>
  new LearningError('O Supabase ainda não foi configurado (VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY).', 'not-configured');

let publicClient: Promise<SupabaseClient> | null = null;
let adminClient: Promise<SupabaseClient> | null = null;

/**
 * Cliente do site público: nunca usa sessão, então sempre consulta como visitante (papel anon),
 * mesmo que a administradora esteja logada no mesmo navegador.
 */
export function getPublicClient() {
  if (!isSupabaseConfigured) return Promise.reject(notConfigured());
  publicClient ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }),
  );
  return publicClient;
}

/** Cliente do painel: guarda a sessão de login neste navegador */
export function getAdminClient() {
  if (!isSupabaseConfigured) return Promise.reject(notConfigured());
  adminClient ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'portfolio-admin-auth' },
    }),
  );
  return adminClient;
}
