// Leituras e escritas do painel. Toda escrita passa pelo RLS do banco (só contas em `admins`);
// as checagens da interface são só conveniência.
import type { Session } from '@supabase/supabase-js';
import { isMissingTable } from './errors';
import { CATEGORY_COLUMNS } from './publicApi';
import { getAdminClient } from './supabase';
import type { Activity, ActivityCategory, ActivityInput, Recap, RecapInput, RecapStatus } from './types';

const ACTIVITY_COLUMNS = 'id, title, category, activity_date, duration_minutes, notes, project_id, certificate_id, created_at, updated_at';
const RECAP_COLUMNS =
  'id, year, month, title, summary, learned, built, challenges, next_goals, project_ids, skill_names, status, published_at, created_at, updated_at';

// ── Sessão ──

export async function getSession() {
  const db = await getAdminClient();
  const { data, error } = await db.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function onSessionChange(callback: (session: Session | null) => void) {
  const db = await getAdminClient();
  const { data } = db.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string) {
  const db = await getAdminClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  const db = await getAdminClient();
  const { error } = await db.auth.signOut();
  if (error) throw error;
}

/** A conta logada está na tabela admins? (o RLS deixa cada conta ver só a própria linha) */
export async function isAdmin(userId: string) {
  const db = await getAdminClient();
  const { data, error } = await db.from('admins').select('user_id').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data !== null;
}

// ── Categorias ──

export async function listCategories(): Promise<ActivityCategory[]> {
  const db = await getAdminClient();
  const { data, error } = await db.from('activity_categories').select(CATEGORY_COLUMNS).order('sort_order');
  if (error) throw error;
  return data as ActivityCategory[];
}

// ── Atividades ──

export interface ActivityFilters {
  category?: string;
  /** AAAA-MM-DD, inclusive */
  from?: string;
  to?: string;
}

export async function listActivities(filters: ActivityFilters = {}): Promise<Activity[]> {
  const db = await getAdminClient();
  let query = db.from('learning_activities').select(ACTIVITY_COLUMNS);
  if (filters.category) query = query.eq('category', filters.category);
  if (filters.from) query = query.gte('activity_date', filters.from);
  if (filters.to) query = query.lte('activity_date', filters.to);
  const { data, error } = await query
    .order('activity_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return data as Activity[];
}

export async function createActivity(input: ActivityInput): Promise<Activity> {
  const db = await getAdminClient();
  const { data, error } = await db.from('learning_activities').insert(input).select(ACTIVITY_COLUMNS).single();
  if (error) throw error;
  return data as Activity;
}

export async function updateActivity(id: string, input: ActivityInput): Promise<Activity> {
  const db = await getAdminClient();
  const { data, error } = await db.from('learning_activities').update(input).eq('id', id).select(ACTIVITY_COLUMNS).single();
  if (error) throw error;
  return data as Activity;
}

export async function deleteActivity(id: string) {
  const db = await getAdminClient();
  // Sem permissão, o RLS não dá erro: apenas não apaga nada. Por isso conferimos o retorno.
  const { data, error } = await db.from('learning_activities').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw { code: '42501' };
}

/** O bloco "Atividade de estudo" aparece no site? (null se a migração journey_settings ainda não rodou) */
export async function getActivityVisibility(): Promise<boolean | null> {
  const db = await getAdminClient();
  const { data, error } = await db.from('journey_settings').select('show_activity').maybeSingle();
  if (isMissingTable(error)) return null;
  if (error) throw error;
  return (data as { show_activity: boolean } | null)?.show_activity ?? null;
}

export async function setActivityVisibility(visible: boolean): Promise<boolean> {
  const db = await getAdminClient();
  // Como na exclusão: sem permissão, o RLS não dá erro, só não altera nada
  const { data, error } = await db.from('journey_settings').update({ show_activity: visible }).eq('id', true).select('show_activity');
  if (error) throw error;
  if (!data?.length) throw { code: '42501' };
  return (data[0] as { show_activity: boolean }).show_activity;
}

// ── Retrospectivas ──

export async function listRecaps(): Promise<Recap[]> {
  const db = await getAdminClient();
  const { data, error } = await db
    .from('monthly_recaps')
    .select(RECAP_COLUMNS)
    .order('year', { ascending: false })
    .order('month', { ascending: false });
  if (error) throw error;
  return data as Recap[];
}

export async function createRecap(input: RecapInput): Promise<Recap> {
  const db = await getAdminClient();
  const { data, error } = await db.from('monthly_recaps').insert(input).select(RECAP_COLUMNS).single();
  if (error) throw error;
  return data as Recap;
}

export async function updateRecap(id: string, input: Partial<RecapInput>): Promise<Recap> {
  const db = await getAdminClient();
  const { data, error } = await db.from('monthly_recaps').update(input).eq('id', id).select(RECAP_COLUMNS).single();
  if (error) throw error;
  return data as Recap;
}

export const setRecapStatus = (id: string, status: RecapStatus) => updateRecap(id, { status });

export async function deleteRecap(id: string) {
  const db = await getAdminClient();
  const { data, error } = await db.from('monthly_recaps').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw { code: '42501' };
}

// ── Duolingo ──

export interface DuolingoSyncStatus {
  ok: boolean;
  message: string | null;
  ran_at: string;
}

/** Resultado da última busca automática no Duolingo (null se ainda não rodou ou a tabela não existe) */
export async function getDuolingoSyncStatus(): Promise<DuolingoSyncStatus | null> {
  const db = await getAdminClient();
  const { data, error } = await db.from('duolingo_sync_log').select('ok, message, ran_at').order('ran_at', { ascending: false }).limit(1).maybeSingle();
  if (error) return null;
  return data as DuolingoSyncStatus | null;
}
