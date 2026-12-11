// Cálculos sobre as fotos diárias do Duolingo
import { addDays } from './calendar';
import type { DuolingoSnapshot } from './types';

/** Dias mostrados no gráfico de XP por dia */
export const XP_DAYS = 30;
/** Depois disso sem foto nova, o site avisa que os números podem estar desatualizados */
export const STALE_AFTER_MS = 2 * 86_400_000;

export interface DailyXp {
  date: string;
  /** XP feito no dia; null quando falta a foto do dia ou a do dia anterior */
  xp: number | null;
}

/**
 * XP de cada um dos últimos `days` dias até `today`: diferença do XP total entre a foto do dia e a do dia anterior.
 * O perfil público não tem histórico, então só há valores a partir do dia em que a busca começou.
 */
export function dailyXp(snapshots: readonly DuolingoSnapshot[], today: string, days = XP_DAYS): DailyXp[] {
  const totals = new Map(snapshots.map((s) => [s.snapshot_date, s.total_xp]));
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    const total = totals.get(date);
    const previous = totals.get(addDays(date, -1));
    return { date, xp: total === undefined || previous === undefined ? null : Math.max(total - previous, 0) };
  });
}

export const isStale = (snapshot: Pick<DuolingoSnapshot, 'fetched_at'>, now = Date.now()) =>
  now - new Date(snapshot.fetched_at).getTime() > STALE_AFTER_MS;
