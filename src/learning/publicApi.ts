// Leituras do site público. Sempre com colunas explícitas: o papel anon não tem acesso às privadas.
import { calendarStart } from './calendar';
import { getPublicClient } from './supabase';
import type { ActivityCategory, PublicActivity, PublicRecap } from './types';

export const PUBLIC_ACTIVITY_COLUMNS = 'id, title, category, activity_date, duration_minutes, project_id, certificate_id';
export const PUBLIC_RECAP_COLUMNS =
  'id, year, month, title, summary, learned, built, challenges, next_goals, project_ids, skill_names, status, published_at';
export const CATEGORY_COLUMNS = 'slug, label_pt, label_en, sort_order';

export interface JourneyData {
  categories: ActivityCategory[];
  /** Atividades dos últimos 12 meses (o período do calendário) */
  activities: PublicActivity[];
  /** Retrospectivas publicadas, da mais recente para a mais antiga */
  recaps: PublicRecap[];
}

export async function fetchJourney(today: string): Promise<JourneyData> {
  const db = await getPublicClient();
  const [categories, activities, recaps] = await Promise.all([
    db.from('activity_categories').select(CATEGORY_COLUMNS).order('sort_order'),
    db
      .from('learning_activities')
      .select(PUBLIC_ACTIVITY_COLUMNS)
      .gte('activity_date', calendarStart(today))
      .lte('activity_date', today)
      .order('activity_date', { ascending: false })
      .limit(5000),
    db
      .from('monthly_recaps')
      .select(PUBLIC_RECAP_COLUMNS)
      // O RLS já esconde os rascunhos; o filtro deixa a intenção explícita
      .eq('status', 'published')
      .order('year', { ascending: false })
      .order('month', { ascending: false }),
  ]);

  const error = categories.error ?? activities.error ?? recaps.error;
  if (error) throw error;
  return {
    categories: (categories.data ?? []) as ActivityCategory[],
    activities: (activities.data ?? []) as PublicActivity[],
    recaps: (recaps.data ?? []) as PublicRecap[],
  };
}
