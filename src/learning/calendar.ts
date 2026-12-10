// Cálculos do calendário de atividade (estilo "contribuições" do GitHub) e das estatísticas.
// Datas são strings AAAA-MM-DD; a aritmética é feita em UTC para o fuso não deslocar dias.
import type { PublicActivity } from './types';

const DAY_MS = 86_400_000;
/** Semanas mostradas: 52 completas + a atual = os últimos 12 meses */
export const WEEKS = 53;
/** Níveis de intensidade: 0 = nenhum registro, 4 = quatro ou mais */
export const MAX_LEVEL = 4;

const toMs = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  return toIso(toMs(iso) + days * DAY_MS);
}

/** 0 = domingo … 6 = sábado */
export const weekday = (iso: string) => new Date(toMs(iso)).getUTCDay();

export function levelFor(count: number) {
  return Math.min(Math.max(count, 0), MAX_LEVEL);
}

export interface CalendarDay {
  date: string;
  count: number;
  level: number;
}

export interface MonthMark {
  week: number;
  /** 0 = janeiro */
  month: number;
  year: number;
}

export interface Calendar {
  /** Colunas de domingo a sábado; dias depois de hoje são null */
  weeks: (CalendarDay | null)[][];
  months: MonthMark[];
  start: string;
  end: string;
}

/** Primeiro dia mostrado: o domingo de 52 semanas atrás */
export function calendarStart(today: string) {
  return addDays(today, -weekday(today) - (WEEKS - 1) * 7);
}

export function countByDay(activities: readonly Pick<PublicActivity, 'activity_date'>[]) {
  const counts = new Map<string, number>();
  for (const { activity_date } of activities) counts.set(activity_date, (counts.get(activity_date) ?? 0) + 1);
  return counts;
}

export function buildCalendar(today: string, counts: ReadonlyMap<string, number>): Calendar {
  const start = calendarStart(today);
  const weeks: (CalendarDay | null)[][] = [];
  const months: MonthMark[] = [];

  for (let w = 0; w < WEEKS; w++) {
    const week: (CalendarDay | null)[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d);
      if (date > today) {
        week.push(null);
        continue;
      }
      const count = counts.get(date) ?? 0;
      week.push({ date, count, level: levelFor(count) });
      const [y, m, day] = date.split('-').map(Number);
      // O rótulo do mês fica na coluna onde ele começa (a primeira coluna recebe o mês corrente)
      if (day === 1 || (w === 0 && d === 0)) months.push({ week: w, month: m - 1, year: y });
    }
    weeks.push(week);
  }

  // Rótulo da primeira coluna colado no do mês seguinte: some, para não sobrepor
  if (months.length > 1 && months[1].week - months[0].week < 3) months.shift();
  return { weeks, months, start, end: today };
}

export interface CategoryShare {
  category: string;
  count: number;
  minutes: number;
}

export interface ActivityStats {
  total: number;
  activeDays: number;
  totalMinutes: number;
  /** Dias seguidos com registro, terminando hoje ou ontem (o dia de hoje ainda pode ganhar registro) */
  currentStreak: number;
  longestStreak: number;
  /** Da categoria com mais atividades para a com menos */
  byCategory: CategoryShare[];
}

export function computeStats(activities: readonly PublicActivity[], today: string): ActivityStats {
  const days = [...new Set(activities.map((a) => a.activity_date))].sort();
  const daySet = new Set(days);

  let longestStreak = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of days) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    previous = day;
  }

  let currentStreak = 0;
  let cursor = daySet.has(today) ? today : addDays(today, -1);
  while (daySet.has(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  const shares = new Map<string, CategoryShare>();
  for (const a of activities) {
    const share = shares.get(a.category) ?? { category: a.category, count: 0, minutes: 0 };
    share.count++;
    share.minutes += a.duration_minutes ?? 0;
    shares.set(a.category, share);
  }

  return {
    total: activities.length,
    activeDays: days.length,
    totalMinutes: activities.reduce((sum, a) => sum + (a.duration_minutes ?? 0), 0),
    currentStreak,
    longestStreak,
    byCategory: [...shares.values()].sort((a, b) => b.count - a.count || a.category.localeCompare(b.category)),
  };
}
