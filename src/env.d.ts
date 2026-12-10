/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL do projeto no Supabase (Project Settings → API) */
  readonly VITE_SUPABASE_URL?: string;
  /** Chave pública (publishable ou anon). Nunca a service_role. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
