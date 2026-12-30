import { useCallback, useEffect, useState } from 'react';
import { Clock, FileText, FolderOpen, Pencil, Plus, RotateCw, Trash2 } from 'lucide-react';
import { categoryLabel, formatDay } from '../components/learning/format';
import { deleteActivity, listActivities, listCategories, type ActivityFilters } from '../learning/adminApi';
import { friendlyMessage } from '../learning/errors';
import { certificateById, projectById } from '../learning/references';
import type { Activity, ActivityCategory } from '../learning/types';
import { ActivityForm } from './ActivityForm';
import { ActivityVisibility } from './ActivityVisibility';
import { ConfirmDialog } from './ConfirmDialog';
import { DuolingoStatus } from './DuolingoStatus';
import { useFeedback } from './Feedback';

type Load = 'loading' | 'ready' | 'error';

export function ActivitiesPanel() {
  const notify = useFeedback();
  const [categories, setCategories] = useState<ActivityCategory[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [load, setLoad] = useState<Load>('loading');
  const [filters, setFilters] = useState<ActivityFilters>({});
  const [editing, setEditing] = useState<Activity | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoad('loading');
    try {
      const [cats, list] = await Promise.all([listCategories(), listActivities(filters)]);
      setCategories(cats);
      setActivities(list);
      setLoad('ready');
    } catch {
      setLoad('error');
    }
  }, [filters]);

  useEffect(() => { void reload(); }, [reload]);

  const onSaved = (saved: Activity) => {
    setEditing(null);
    setHighlight(saved.id);
    void reload();
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteActivity(toDelete.id);
      setActivities((list) => list.filter((a) => a.id !== toDelete.id));
      notify('Atividade excluída.');
      setToDelete(null);
    } catch (err) {
      notify(friendlyMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const setFilter = (key: keyof ActivityFilters) => (e: { target: { value: string } }) =>
    setFilters((f) => ({ ...f, [key]: e.target.value || undefined }));
  const hasFilters = Boolean(filters.category || filters.from || filters.to);
  const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to);

  return (
    <section className="admin-panel" aria-labelledby="activities-title">
      <div className="admin-panel-head">
        <div>
          <h1 className="admin-title" id="activities-title">Atividades</h1>
          <p className="admin-muted">Cada registro vira um quadradinho no calendário público. Observações ficam só aqui.</p>
        </div>
        {editing === null && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
            <Plus size={16} aria-hidden="true" />
            Nova atividade
          </button>
        )}
      </div>

      <ActivityVisibility />
      <DuolingoStatus />

      {editing !== null && (
        <ActivityForm
          key={editing === 'new' ? 'new' : editing.id}
          activity={editing === 'new' ? undefined : editing}
          categories={categories}
          onSaved={onSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      <fieldset className="admin-filters">
        <legend className="visually-hidden">Filtros</legend>
        <div className="form-group">
          <label htmlFor="filter-category">Categoria</label>
          <select id="filter-category" value={filters.category ?? ''} onChange={setFilter('category')}>
            <option value="">Todas</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.label_pt}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="filter-from">De</label>
          <input id="filter-from" type="date" value={filters.from ?? ''} onChange={setFilter('from')} />
        </div>
        <div className="form-group">
          <label htmlFor="filter-to">Até</label>
          <input id="filter-to" type="date" value={filters.to ?? ''} onChange={setFilter('to')} />
        </div>
        {hasFilters && (
          <button type="button" className="btn btn-secondary admin-filters-clear" onClick={() => setFilters({})}>Limpar filtros</button>
        )}
      </fieldset>
      {invalidRange && <p className="admin-error" role="alert">A data inicial é depois da final: nenhum registro vai aparecer.</p>}

      {load === 'loading' && <p className="admin-loading" role="status">Carregando atividades…</p>}
      {load === 'error' && (
        <div className="admin-card admin-state" role="alert">
          <p>Não foi possível carregar as atividades.</p>
          <button type="button" className="btn btn-secondary" onClick={() => void reload()}>
            <RotateCw size={16} aria-hidden="true" />
            Tentar de novo
          </button>
        </div>
      )}
      {load === 'ready' && activities.length === 0 && (
        <div className="admin-card admin-state">
          <p>{hasFilters ? 'Nenhuma atividade com esses filtros.' : 'Nenhuma atividade registrada ainda.'}</p>
        </div>
      )}
      {load === 'ready' && activities.length > 0 && (
        <>
          <p className="admin-count" aria-live="polite">
            {activities.length === 1 ? '1 atividade' : `${activities.length} atividades`}
          </p>
          <ul className="admin-list">
            {activities.map((activity) => {
              const project = activity.project_id ? projectById.get(activity.project_id) : undefined;
              const certificate = activity.certificate_id ? certificateById.get(activity.certificate_id) : undefined;
              return (
                <li key={activity.id} className={`admin-item${highlight === activity.id ? ' is-new' : ''}`}>
                  <div className="admin-item-body">
                    <span className="admin-item-meta">
                      {formatDay(activity.activity_date, 'pt')} · {categoryLabel(categories, activity.category, 'pt')}
                    </span>
                    <span className="admin-item-title">{activity.title}</span>
                    <span className="admin-item-extra">
                      {activity.duration_minutes != null && <span><Clock size={13} aria-hidden="true" />{activity.duration_minutes} min</span>}
                      {project && <span><FolderOpen size={13} aria-hidden="true" />{project.name}</span>}
                      {certificate && <span><FileText size={13} aria-hidden="true" />{certificate.name.pt}</span>}
                    </span>
                    {activity.notes && <span className="admin-item-notes">{activity.notes}</span>}
                  </div>
                  <div className="admin-item-actions">
                    <button type="button" className="icon-btn" onClick={() => setEditing(activity)} aria-label={`Editar: ${activity.title}`} title="Editar">
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button type="button" className="icon-btn admin-icon-danger" onClick={() => setToDelete(activity)} aria-label={`Excluir: ${activity.title}`} title="Excluir">
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Excluir atividade?"
          message={`"${toDelete.title}" (${formatDay(toDelete.activity_date, 'pt')}) será removida do calendário. Não dá para desfazer.`}
          confirmLabel="Excluir"
          busy={deleting}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setToDelete(null)}
        />
      )}
    </section>
  );
}
