// Leituras do site público. Sempre com colunas explícitas: o papel anon não tem acesso às privadas.
import { calendarStart } from './calendar';
import { isMissingTable } from './errors';
import { getPublicClient } from './supabase';
import type { ActivityCategory, DuolingoSnapshot, PublicActivity, PublicRecap } from './types';

export const PUBLIC_ACTIVITY_COLUMNS = 'id, title, category, activity_date, duration_minutes, project_id, certificate_id';
export const PUBLIC_RECAP_COLUMNS =
  'id, year, month, title, summary, learned, built, challenges, next_goals, project_ids, skill_names, status, published_at';
export const CATEGORY_COLUMNS = 'slug, label_pt, label_en, sort_order';
export const DUOLINGO_COLUMNS = 'snapshot_date, username, streak, streak_start, total_xp, courses, fetched_at';

export interface JourneyData {
  /** O bloco "Atividade de estudo" aparece? (escolhido no painel) */
  showActivity: boolean;
  categories: ActivityCategory[];
  /** Atividades dos últimos 12 meses (o período do calendário) */
  activities: PublicActivity[];
  /** Retrospectivas publicadas, da mais recente para a mais antiga */
  recaps: PublicRecap[];
  /** Fotos do Duolingo, da mais recente para a mais antiga (vazio se a busca automática não foi ligada) */
  duolingo: DuolingoSnapshot[];
}

export async function fetchJourney(today: string): Promise<JourneyData> {
  const db = await getPublicClient();
  const [settings, categories, activities, recaps, duolingo] = await Promise.all([
    db.from('journey_settings').select('show_activity').maybeSingle(),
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
    // Os últimos 31 dias bastam para o gráfico de XP por dia (cada dia precisa do anterior)
    db.from('duolingo_snapshots').select(DUOLINGO_COLUMNS).order('snapshot_date', { ascending: false }).limit(31),
  ]);

  // Sem a tabela de preferências (migração não rodada), o bloco aparece, como sempre foi
  const settingsError = isMissingTable(settings.error) ? null : settings.error;
  const error = settingsError ?? categories.error ?? activities.error ?? recaps.error;
  if (error) throw error;
  // O Duolingo é um extra: se a tabela ainda não existe ou falhar, o resto da seção aparece normalmente
  return {
    showActivity: (settings.data as { show_activity: boolean } | null)?.show_activity ?? true,
    categories: (categories.data ?? []) as ActivityCategory[],
    activities: (activities.data ?? []) as PublicActivity[],
    recaps: (recaps.data ?? []) as PublicRecap[],
    duolingo: duolingo.error ? [] : ((duolingo.data ?? []) as DuolingoSnapshot[]),
  };
}
