import { describe, expect, it } from 'vitest';
import { addDays, buildCalendar, calendarStart, computeStats, countByDay, levelFor, weekday, WEEKS } from './calendar';
import type { PublicActivity } from './types';

let nextId = 0;
const act = (activity_date: string, category = 'programming', duration_minutes: number | null = null): PublicActivity => ({
  id: String(++nextId), title: 't', category, activity_date, duration_minutes, project_id: null, certificate_id: null,
});

describe('datas', () => {
  it('soma dias atravessando meses e anos bissextos', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('dia da semana (0 = domingo)', () => {
    expect(weekday('2026-11-01')).toBe(0);
    expect(weekday('2026-12-10')).toBe(4);
  });
});

describe('níveis de intensidade', () => {
  it('vai de 0 a 4 conforme a quantidade', () => {
    expect([0, 1, 2, 3, 4, 9].map(levelFor)).toEqual([0, 1, 2, 3, 4, 4]);
  });
});

describe('buildCalendar', () => {
  const today = '2026-12-10'; // quinta-feira
  const calendar = buildCalendar(today, countByDay([act('2026-12-10'), act('2026-12-10'), act('2026-01-05')]));

  it('cobre os últimos 12 meses, começando num domingo', () => {
    expect(calendar.weeks).toHaveLength(WEEKS);
    expect(calendar.start).toBe(calendarStart(today));
    expect(weekday(calendar.start)).toBe(0);
    expect(calendar.start <= addDays(today, -365)).toBe(true);
  });

  it('não mostra dias depois de hoje', () => {
    const last = calendar.weeks[WEEKS - 1];
    expect(last[4]?.date).toBe(today);
    expect(last.slice(5)).toEqual([null, null]);
  });

  it('conta atividades por dia e calcula o nível', () => {
    const days = calendar.weeks.flat().filter((d) => d !== null);
    expect(days.find((d) => d.date === today)).toMatchObject({ count: 2, level: 2 });
    expect(days.find((d) => d.date === '2026-01-05')).toMatchObject({ count: 1, level: 1 });
    expect(days.filter((d) => d.count > 0)).toHaveLength(2);
  });

  it('marca o começo de cada mês sem rótulos colados', () => {
    const months = calendar.months;
    expect(months.at(-1)).toMatchObject({ month: 11, year: 2026 });
    for (let i = 1; i < months.length; i++) expect(months[i].week - months[i - 1].week).toBeGreaterThanOrEqual(3);
  });
});

describe('computeStats', () => {
  const today = '2026-12-10';

  it('soma atividades, dias, minutos e distribui por categoria', () => {
    const stats = computeStats([
      act('2026-12-10', 'programming', 60),
      act('2026-12-10', 'language', 30),
      act('2026-12-09', 'programming'),
      act('2026-12-01', 'reading', 45),
    ], today);
    expect(stats).toMatchObject({ total: 4, activeDays: 3, totalMinutes: 135 });
    expect(stats.byCategory.map((c) => [c.category, c.count])).toEqual([['programming', 2], ['language', 1], ['reading', 1]]);
  });

  it('sequência atual termina hoje ou ontem; maior sequência é a mais longa', () => {
    const list = ['2026-12-09', '2026-12-08', '2026-12-07', '2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04'].map((d) => act(d));
    expect(computeStats(list, today)).toMatchObject({ currentStreak: 3, longestStreak: 4 });
    expect(computeStats(list, '2026-12-11').currentStreak).toBe(0);
  });

  it('sem atividades, tudo zero', () => {
    expect(computeStats([], today)).toMatchObject({ total: 0, activeDays: 0, totalMinutes: 0, currentStreak: 0, longestStreak: 0, byCategory: [] });
  });
});
