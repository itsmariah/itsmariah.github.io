import { describe, expect, it } from 'vitest';
import { projects } from '../data/projects';
import { certificates } from '../data/certificates';
import { isIsoDate, todayIso, validateActivity, validateRecap, type ActivityFormValues, type RecapFormValues } from './validation';
import { skillNames } from './references';

const categories = ['programming', 'other'];
const today = '2026-12-10';
const activity = (patch: Partial<ActivityFormValues> = {}): ActivityFormValues => ({
  title: 'Estudei RLS', category: 'programming', activity_date: '2026-12-01', duration: '', notes: '', project_id: '', certificate_id: '',
  ...patch,
});
const recap = (patch: Partial<RecapFormValues> = {}): RecapFormValues => ({
  year: '2026', month: '11', title: 'Novembro', summary: '', learned: '', built: '', challenges: '', next_goals: '',
  project_ids: [], skill_names: [], ...patch,
});

describe('datas', () => {
  it('aceita só datas que existem', () => {
    expect(isIsoDate('2026-02-28')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('10/12/2026')).toBe(false);
  });

  it('hoje no fuso local', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('validateActivity', () => {
  it('normaliza um registro válido (campos opcionais vazios viram null)', () => {
    const result = validateActivity(activity({ title: '  Estudei RLS  ', duration: '45' }), { categories, today });
    expect(result).toEqual({
      ok: true,
      value: {
        title: 'Estudei RLS', category: 'programming', activity_date: '2026-12-01', duration_minutes: 45,
        notes: null, project_id: null, certificate_id: null,
      },
    });
  });

  it('aceita referências a projetos e cursos que existem', () => {
    const result = validateActivity(activity({ project_id: projects[0].id, certificate_id: certificates[0].id }), { categories, today });
    expect(result.ok).toBe(true);
  });

  it.each([
    ['title', { title: '   ' }],
    ['title', { title: 'x'.repeat(161) }],
    ['category', { category: '' }],
    ['category', { category: 'nope' }],
    ['activity_date', { activity_date: '' }],
    ['activity_date', { activity_date: '2026-12-11' }],
    ['activity_date', { activity_date: '1999-12-31' }],
    ['duration', { duration: '0' }],
    ['duration', { duration: '1.5' }],
    ['duration', { duration: '1441' }],
    ['notes', { notes: 'x'.repeat(2001) }],
    ['project_id', { project_id: 'nao-existe' }],
    ['certificate_id', { certificate_id: 'nao-existe' }],
  ] as const)('recusa %s inválido (%j)', (field, patch) => {
    const result = validateActivity(activity(patch), { categories, today });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual([field]);
  });
});

describe('validateRecap', () => {
  it('rascunho pode ficar sem resumo', () => {
    expect(validateRecap(recap(), 'draft').ok).toBe(true);
  });

  it('publicar exige resumo', () => {
    const result = validateRecap(recap(), 'published');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.summary).toBeTruthy();
  });

  it('normaliza e remove referências repetidas', () => {
    const result = validateRecap(recap({
      summary: ' Um mês bom. ', project_ids: [projects[0].id, projects[0].id], skill_names: [skillNames[0]],
    }), 'published');
    expect(result.ok && result.value).toMatchObject({
      year: 2026, month: 11, summary: 'Um mês bom.', project_ids: [projects[0].id], skill_names: [skillNames[0]], status: 'published',
    });
  });

  it.each([
    ['month', { month: '13' }],
    ['year', { year: '1999' }],
    ['title', { title: '' }],
    ['learned', { learned: 'x'.repeat(6001) }],
    ['project_ids', { project_ids: ['nao-existe'] }],
    ['skill_names', { skill_names: ['COBOL'] }],
  ] satisfies [string, Partial<RecapFormValues>][])('recusa %s inválido', (field, patch) => {
    const result = validateRecap(recap(patch), 'draft');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual([field]);
  });
});
