// Tipos da Learning Journey (tabelas em supabase/migrations; decisões em docs/learning-journey.md)

/** Categorias iniciais. Outras podem ser criadas no banco: por isso `category` é string. */
export const DEFAULT_CATEGORY_SLUGS = ['programming', 'language', 'design', 'courses', 'projects', 'reading', 'other'] as const;

export interface ActivityCategory {
  slug: string;
  label_pt: string;
  label_en: string;
  sort_order: number;
}

/** O que o visitante pode ler de uma atividade (sem as observações) */
export interface PublicActivity {
  id: string;
  title: string;
  category: string;
  /** AAAA-MM-DD */
  activity_date: string;
  duration_minutes: number | null;
  project_id: string | null;
  certificate_id: string | null;
}

export interface Activity extends PublicActivity {
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ActivityInput = Omit<Activity, 'id' | 'created_at' | 'updated_at'>;

export type RecapStatus = 'draft' | 'published';

/** Os quatro blocos de texto de uma retrospectiva, na ordem em que aparecem */
export const RECAP_SECTIONS = ['learned', 'built', 'challenges', 'next_goals'] as const;
export type RecapSection = (typeof RECAP_SECTIONS)[number];

export interface PublicRecap extends Record<RecapSection, string> {
  id: string;
  year: number;
  month: number;
  title: string;
  summary: string;
  project_ids: string[];
  skill_names: string[];
  status: RecapStatus;
  published_at: string | null;
}

export interface Recap extends PublicRecap {
  created_at: string;
  updated_at: string;
}

export type RecapInput = Omit<Recap, 'id' | 'published_at' | 'created_at' | 'updated_at'>;

/** Foto diária do perfil público do Duolingo (tabela duolingo_snapshots, preenchida pelo agendador) */
export interface DuolingoCourse {
  id: string;
  title: string;
  /** Código do idioma estudado (en, fr, de…) */
  language: string;
  xp: number;
}

export interface DuolingoSnapshot {
  /** AAAA-MM-DD, no horário de Brasília */
  snapshot_date: string;
  username: string;
  streak: number;
  streak_start: string | null;
  total_xp: number;
  courses: DuolingoCourse[];
  fetched_at: string;
}
