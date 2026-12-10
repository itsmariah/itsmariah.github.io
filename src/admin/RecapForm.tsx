import { useEffect, useRef, useState, type FormEvent } from 'react';
import { projects } from '../data/projects';
import { formatMonthYear } from '../components/learning/format';
import { createRecap, updateRecap } from '../learning/adminApi';
import { friendlyMessage } from '../learning/errors';
import { skillNames } from '../learning/references';
import type { Recap, RecapSection, RecapStatus } from '../learning/types';
import { LIMITS, validateRecap, type FieldErrors, type RecapField, type RecapFormValues } from '../learning/validation';
import { Field } from './Field';
import { useFeedback } from './Feedback';

interface RecapFormProps {
  recap?: Recap;
  onSaved: (recap: Recap) => void;
  onCancel: () => void;
}

const SECTIONS: { key: RecapSection; label: string }[] = [
  { key: 'learned', label: 'What I Learned — o que aprendi' },
  { key: 'built', label: 'What I Built — o que construí' },
  { key: 'challenges', label: 'Challenges — desafios' },
  { key: 'next_goals', label: 'Next Month Goals — próximos objetivos' },
];

const LIST_HINT = 'Uma linha começando com "- " vira item de lista. Linha em branco separa parágrafos.';

/** Retrospectiva nova começa no mês anterior: ela é escrita depois que o mês acaba */
function previousMonth(now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

const valuesFrom = (recap?: Recap): RecapFormValues => {
  const fallback = previousMonth();
  return {
    year: String(recap?.year ?? fallback.year),
    month: String(recap?.month ?? fallback.month),
    title: recap?.title ?? '',
    summary: recap?.summary ?? '',
    learned: recap?.learned ?? '',
    built: recap?.built ?? '',
    challenges: recap?.challenges ?? '',
    next_goals: recap?.next_goals ?? '',
    project_ids: recap?.project_ids ?? [],
    skill_names: recap?.skill_names ?? [],
  };
};

export function RecapForm({ recap, onSaved, onCancel }: RecapFormProps) {
  const notify = useFeedback();
  const [values, setValues] = useState(() => valuesFrom(recap));
  const [errors, setErrors] = useState<FieldErrors<RecapField>>({});
  const [busy, setBusy] = useState<RecapStatus | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear + 1 - 2020 + 1 }, (_, i) => currentYear + 1 - i);
  const isPublished = recap?.status === 'published';

  useEffect(() => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formRef.current?.querySelector<HTMLElement>('select, input, textarea')?.focus({ preventScroll: true });
  }, [recap?.id]);

  const set = (field: Exclude<RecapField, 'project_ids' | 'skill_names'>) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }));
  };

  const toggle = (field: 'project_ids' | 'skill_names', value: string) => {
    setValues((v) => ({
      ...v,
      [field]: v[field].includes(value) ? v[field].filter((x) => x !== value) : [...v[field], value],
    }));
  };

  const save = async (status: RecapStatus) => {
    const result = validateRecap(values, status);
    if (!result.ok) {
      setErrors(result.errors);
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setErrors({});
    setBusy(status);
    try {
      const saved = recap ? await updateRecap(recap.id, result.value) : await createRecap(result.value);
      notify(
        status === 'published'
          ? isPublished ? 'Retrospectiva atualizada no site.' : 'Retrospectiva publicada.'
          : isPublished ? 'Retrospectiva despublicada e salva como rascunho.' : 'Rascunho salvo.',
      );
      onSaved(saved);
    } catch (err) {
      notify(friendlyMessage(err), 'error');
      setBusy(null);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void save(isPublished ? 'published' : 'draft');
  };

  const period = formatMonthYear(Number(values.year), Number(values.month), 'pt');

  return (
    <form className="admin-card admin-form" onSubmit={onSubmit} noValidate ref={formRef} aria-labelledby="recap-form-title">
      <h2 className="admin-subtitle" id="recap-form-title">
        {recap ? 'Editar retrospectiva' : 'Nova retrospectiva'}
        {isPublished && <span className="admin-badge is-published">Publicada</span>}
      </h2>

      <div className="admin-row">
        <Field label="Mês" error={errors.month}>
          <select value={values.month} onChange={set('month')}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{formatMonthYear(2026, i + 1, 'pt').replace(/ de \d+$/, '')}</option>
            ))}
          </select>
        </Field>
        <Field label="Ano" error={errors.year}>
          <select value={values.year} onChange={set('year')}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Título" error={errors.title}>
        <input type="text" value={values.title} onChange={set('title')} maxLength={LIMITS.title} placeholder={`Ex.: ${period}: o mês do back-end`} />
      </Field>

      <Field label="Introdução ou resumo do mês" hint="Obrigatório para publicar." error={errors.summary}>
        <textarea rows={4} value={values.summary} onChange={set('summary')} maxLength={LIMITS.summary} />
      </Field>

      {SECTIONS.map(({ key, label }) => (
        <Field key={key} label={label} optional hint={LIST_HINT} error={errors[key]}>
          <textarea rows={5} value={values[key]} onChange={set(key)} maxLength={LIMITS.section} />
        </Field>
      ))}

      <fieldset className="admin-choices" aria-describedby={errors.project_ids ? 'recap-projects-error' : undefined}>
        <legend>Projetos do mês <span className="admin-optional">(opcional)</span></legend>
        <div className="admin-choice-grid">
          {projects.map((p) => (
            <label key={p.id} className="admin-choice">
              <input type="checkbox" checked={values.project_ids.includes(p.id)} onChange={() => toggle('project_ids', p.id)} />
              {p.name}
            </label>
          ))}
        </div>
        {errors.project_ids && <span className="admin-error" id="recap-projects-error">{errors.project_ids}</span>}
      </fieldset>

      <fieldset className="admin-choices" aria-describedby={errors.skill_names ? 'recap-skills-error' : undefined}>
        <legend>Habilidades desenvolvidas <span className="admin-optional">(opcional)</span></legend>
        <div className="admin-choice-grid">
          {skillNames.map((name) => (
            <label key={name} className="admin-choice">
              <input type="checkbox" checked={values.skill_names.includes(name)} onChange={() => toggle('skill_names', name)} />
              {name}
            </label>
          ))}
        </div>
        {errors.skill_names && <span className="admin-error" id="recap-skills-error">{errors.skill_names}</span>}
      </fieldset>

      <div className="admin-actions">
        <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void save('published')}>
          {busy === 'published' ? 'Publicando…' : isPublished ? 'Salvar alterações' : 'Publicar'}
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy !== null} onClick={() => void save('draft')}>
          {busy === 'draft' ? 'Salvando…' : isPublished ? 'Despublicar e salvar rascunho' : 'Salvar rascunho'}
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy !== null} onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
