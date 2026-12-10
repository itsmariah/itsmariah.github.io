import { useEffect, useRef, useState, type FormEvent } from 'react';
import { certificates } from '../data/certificates';
import { projects } from '../data/projects';
import { createActivity, updateActivity } from '../learning/adminApi';
import { friendlyMessage } from '../learning/errors';
import type { Activity, ActivityCategory } from '../learning/types';
import { LIMITS, todayIso, validateActivity, type ActivityField, type ActivityFormValues, type FieldErrors } from '../learning/validation';
import { Field } from './Field';
import { useFeedback } from './Feedback';

interface ActivityFormProps {
  /** Atividade sendo editada; sem ela, o formulário cria uma nova */
  activity?: Activity;
  categories: ActivityCategory[];
  onSaved: (activity: Activity) => void;
  onCancel: () => void;
}

const valuesFrom = (activity?: Activity): ActivityFormValues => ({
  title: activity?.title ?? '',
  category: activity?.category ?? '',
  activity_date: activity?.activity_date ?? todayIso(),
  duration: activity?.duration_minutes != null ? String(activity.duration_minutes) : '',
  notes: activity?.notes ?? '',
  project_id: activity?.project_id ?? '',
  certificate_id: activity?.certificate_id ?? '',
});

export function ActivityForm({ activity, categories, onSaved, onCancel }: ActivityFormProps) {
  const notify = useFeedback();
  const [values, setValues] = useState(() => valuesFrom(activity));
  const [errors, setErrors] = useState<FieldErrors<ActivityField>>({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const today = todayIso();

  // Ao abrir, leva o formulário para a tela e foca o primeiro campo
  useEffect(() => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formRef.current?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true });
  }, [activity?.id]);

  const set = (field: ActivityField) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = validateActivity(values, { categories: categories.map((c) => c.slug), today });
    if (!result.ok) {
      setErrors(result.errors);
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setBusy(true);
    try {
      const saved = activity ? await updateActivity(activity.id, result.value) : await createActivity(result.value);
      notify(activity ? 'Atividade atualizada.' : 'Atividade registrada.');
      onSaved(saved);
    } catch (err) {
      notify(friendlyMessage(err), 'error');
      setBusy(false);
    }
  };

  return (
    <form className="admin-card admin-form" onSubmit={submit} noValidate ref={formRef} aria-labelledby="activity-form-title">
      <h2 className="admin-subtitle" id="activity-form-title">{activity ? 'Editar atividade' : 'Nova atividade'}</h2>

      <Field label="Título ou descrição" error={errors.title}>
        <input type="text" value={values.title} onChange={set('title')} maxLength={LIMITS.title} placeholder="Ex.: Estudei Row Level Security no Supabase" />
      </Field>

      <div className="admin-row">
        <Field label="Categoria" error={errors.category}>
          <select value={values.category} onChange={set('category')}>
            <option value="">Escolha…</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.label_pt}</option>)}
          </select>
        </Field>
        <Field label="Data" error={errors.activity_date}>
          <input type="date" value={values.activity_date} onChange={set('activity_date')} max={today} min="2000-01-01" />
        </Field>
        <Field label="Duração em minutos" optional error={errors.duration}>
          <input type="number" inputMode="numeric" min={1} max={LIMITS.durationMax} step={1} value={values.duration} onChange={set('duration')} />
        </Field>
      </div>

      <div className="admin-row">
        <Field label="Projeto relacionado" optional error={errors.project_id}>
          <select value={values.project_id} onChange={set('project_id')}>
            <option value="">Nenhum</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Curso relacionado" optional error={errors.certificate_id}>
          <select value={values.certificate_id} onChange={set('certificate_id')}>
            <option value="">Nenhum</option>
            {certificates.map((c) => <option key={c.id} value={c.id}>{c.name.pt} ({c.platform})</option>)}
          </select>
        </Field>
      </div>

      <Field label="Observações" optional hint="Privadas: não aparecem no site." error={errors.notes}>
        <textarea rows={3} value={values.notes} onChange={set('notes')} maxLength={LIMITS.notes} />
      </Field>

      <div className="admin-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Salvando…' : activity ? 'Salvar alterações' : 'Registrar atividade'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
      </div>
    </form>
  );
}
