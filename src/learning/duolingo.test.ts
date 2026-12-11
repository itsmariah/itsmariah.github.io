import { describe, expect, it } from 'vitest';
import { dailyXp, isStale, XP_DAYS } from './duolingo';
import type { DuolingoSnapshot } from './types';

const snap = (snapshot_date: string, total_xp: number): DuolingoSnapshot => ({
  snapshot_date, total_xp, username: 'u', streak: 1, streak_start: null, courses: [], fetched_at: `${snapshot_date}T12:00:00Z`,
});

describe('dailyXp', () => {
  it('XP do dia = total do dia menos o do dia anterior; sem uma das fotos, null', () => {
    const days = dailyXp([snap('2026-12-10', 1100), snap('2026-12-09', 1000), snap('2026-12-07', 900)], '2026-12-10');
    expect(days).toHaveLength(XP_DAYS);
    expect(days.at(-1)).toEqual({ date: '2026-12-10', xp: 100 });
    expect(days.at(-2)).toEqual({ date: '2026-12-09', xp: null }); // falta 08/12
    expect(days.at(-4)).toEqual({ date: '2026-12-07', xp: null }); // falta 06/12
    expect(days[0].date).toBe('2026-11-11');
  });

  it('nunca fica negativo (ex.: o Duolingo corrigiu o total)', () => {
    expect(dailyXp([snap('2026-12-10', 900), snap('2026-12-09', 1000)], '2026-12-10', 1)).toEqual([{ date: '2026-12-10', xp: 0 }]);
  });
});

describe('isStale', () => {
  it('avisa depois de 2 dias sem foto nova', () => {
    const now = Date.parse('2026-12-10T12:00:00Z');
    expect(isStale({ fetched_at: '2026-12-09T12:00:00Z' }, now)).toBe(false);
    expect(isStale({ fetched_at: '2026-12-08T11:00:00Z' }, now)).toBe(true);
  });
});
