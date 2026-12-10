// Validação dos formulários do painel. As mesmas regras existem no banco (checks da migração);
// aqui elas dão mensagens claras antes de enviar e checam as referências a src/data, que o banco não conhece.
import { isCertificateId, isProjectId, isSkillName } from './references';
import { RECAP_SECTIONS, type ActivityInput, type RecapInput, type RecapStatus } from './types';

export const LIMITS = {
  title: 160,
  notes: 2000,
  durationMax: 1440,
  summary: 4000,
  section: 6000,
  recapProjects: 20,
  recapSkills: 30,
  minYear: 2000,
  maxYear: 2100,
} as const;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;
export type Validation<T, K extends string> = { ok: true; value: T } | { ok: false; errors: FieldErrors<K> };

/** Valores do formulário de atividade, como vêm dos campos */
export interface ActivityFormValues {
  title: string;
  category: string;
  activity_date: string;
  duration: string;
  notes: string;
  project_id: string;
  certificate_id: string;
}

export type ActivityField = keyof ActivityFormValues;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** AAAA-MM-DD que existe no calendário (recusa 2026-02-30) */
export function isIsoDate(value: string) {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Data de hoje no fuso de quem usa (AAAA-MM-DD) */
export function todayIso(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function validateActivity(
  values: ActivityFormValues,
  options: { categories: readonly string[]; today: string },
): Validation<ActivityInput, ActivityField> {
  const errors: FieldErrors<ActivityField> = {};
  const title = values.title.trim();
  const notes = values.notes.trim();
  const duration = values.duration.trim();

  if (!title) errors.title = 'Informe o título da atividade.';
  else if (title.length > LIMITS.title) errors.title = `Use no máximo ${LIMITS.title} caracteres.`;

  if (!values.category) errors.category = 'Escolha uma categoria.';
  else if (!options.categories.includes(values.category)) errors.category = 'Categoria desconhecida.';

  if (!values.activity_date) errors.activity_date = 'Informe a data.';
  else if (!isIsoDate(values.activity_date)) errors.activity_date = 'Data inválida.';
  else if (values.activity_date < `${LIMITS.minYear}-01-01`) errors.activity_date = `A data precisa ser a partir de ${LIMITS.minYear}.`;
  else if (values.activity_date > options.today) errors.activity_date = 'A data não pode estar no futuro.';

  let durationMinutes: number | null = null;
  if (duration) {
    durationMinutes = Number(duration);
    if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > LIMITS.durationMax) {
      errors.duration = `Use um número inteiro de 1 a ${LIMITS.durationMax} minutos.`;
    }
  }

  if (notes.length > LIMITS.notes) errors.notes = `Use no máximo ${LIMITS.notes} caracteres.`;
  if (values.project_id && !isProjectId(values.project_id)) errors.project_id = 'Projeto não encontrado.';
  if (values.certificate_id && !isCertificateId(values.certificate_id)) errors.certificate_id = 'Curso não encontrado.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title,
      category: values.category,
      activity_date: values.activity_date,
      duration_minutes: durationMinutes,
      notes: notes || null,
      project_id: values.project_id || null,
      certificate_id: values.certificate_id || null,
    },
  };
}

/** Valores do formulário de retrospectiva */
export interface RecapFormValues {
  year: string;
  month: string;
  title: string;
  summary: string;
  learned: string;
  built: string;
  challenges: string;
  next_goals: string;
  project_ids: string[];
  skill_names: string[];
}

export type RecapField = keyof RecapFormValues;

export function validateRecap(values: RecapFormValues, status: RecapStatus): Validation<RecapInput, RecapField> {
  const errors: FieldErrors<RecapField> = {};
  const year = Number(values.year);
  const month = Number(values.month);
  const title = values.title.trim();
  const summary = values.summary.trim();

  if (!Number.isInteger(year) || year < LIMITS.minYear || year > LIMITS.maxYear) {
    errors.year = `Ano entre ${LIMITS.minYear} e ${LIMITS.maxYear}.`;
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) errors.month = 'Escolha o mês.';

  if (!title) errors.title = 'Informe o título.';
  else if (title.length > LIMITS.title) errors.title = `Use no máximo ${LIMITS.title} caracteres.`;

  if (summary.length > LIMITS.summary) errors.summary = `Use no máximo ${LIMITS.summary} caracteres.`;
  else if (status === 'published' && !summary) errors.summary = 'Para publicar, escreva o resumo do mês.';

  for (const key of RECAP_SECTIONS) {
    if (values[key].trim().length > LIMITS.section) errors[key] = `Use no máximo ${LIMITS.section} caracteres.`;
  }

  if (values.project_ids.length > LIMITS.recapProjects) errors.project_ids = `Escolha no máximo ${LIMITS.recapProjects} projetos.`;
  else if (!values.project_ids.every(isProjectId)) errors.project_ids = 'Há um projeto que não existe mais.';

  if (values.skill_names.length > LIMITS.recapSkills) errors.skill_names = `Escolha no máximo ${LIMITS.recapSkills} tecnologias.`;
  else if (!values.skill_names.every(isSkillName)) errors.skill_names = 'Há uma tecnologia que não existe mais.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      year,
      month,
      title,
      summary,
      learned: values.learned.trim(),
      built: values.built.trim(),
      challenges: values.challenges.trim(),
      next_goals: values.next_goals.trim(),
      project_ids: [...new Set(values.project_ids)],
      skill_names: [...new Set(values.skill_names)],
      status,
    },
  };
}
