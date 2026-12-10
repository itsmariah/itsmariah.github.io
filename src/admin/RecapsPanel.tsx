import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, RotateCw, Trash2 } from 'lucide-react';
import { formatMonthYear } from '../components/learning/format';
import { deleteRecap, listRecaps, setRecapStatus } from '../learning/adminApi';
import { friendlyMessage } from '../learning/errors';
import type { Recap } from '../learning/types';
import { ConfirmDialog } from './ConfirmDialog';
import { useFeedback } from './Feedback';
import { RecapForm } from './RecapForm';

type Load = 'loading' | 'ready' | 'error';

const updatedAt = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

export function RecapsPanel() {
  const notify = useFeedback();
  const [recaps, setRecaps] = useState<Recap[]>([]);
  const [load, setLoad] = useState<Load>('loading');
  const [editing, setEditing] = useState<Recap | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Recap | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoad('loading');
    try {
      setRecaps(await listRecaps());
      setLoad('ready');
    } catch {
      setLoad('error');
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const replace = (saved: Recap) => setRecaps((list) => list.map((r) => (r.id === saved.id ? saved : r)));

  const togglePublished = async (recap: Recap) => {
    const next = recap.status === 'published' ? 'draft' : 'published';
    if (next === 'published' && !recap.summary.trim()) {
      notify('Para publicar, escreva o resumo do mês. Abra a retrospectiva para editar.', 'error');
      return;
    }
    setPending(recap.id);
    try {
      replace(await setRecapStatus(recap.id, next));
      notify(next === 'published' ? 'Retrospectiva publicada.' : 'Retrospectiva despublicada.');
    } catch (err) {
      notify(friendlyMessage(err), 'error');
    } finally {
      setPending(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteRecap(toDelete.id);
      setRecaps((list) => list.filter((r) => r.id !== toDelete.id));
      notify('Retrospectiva excluída.');
      setToDelete(null);
    } catch (err) {
      notify(friendlyMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="recaps-title">
      <div className="admin-panel-head">
        <div>
          <h1 className="admin-title" id="recaps-title">Retrospectivas</h1>
          <p className="admin-muted">Escritas e revisadas por você. Só as publicadas aparecem no site.</p>
        </div>
        {editing === null && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
            <Plus size={16} aria-hidden="true" />
            Nova retrospectiva
          </button>
        )}
      </div>

      {editing !== null && (
        <RecapForm
          key={editing === 'new' ? 'new' : editing.id}
          recap={editing === 'new' ? undefined : editing}
          onSaved={() => { setEditing(null); void reload(); }}
          onCancel={() => setEditing(null)}
        />
      )}

      {load === 'loading' && <p className="admin-loading" role="status">Carregando retrospectivas…</p>}
      {load === 'error' && (
        <div className="admin-card admin-state" role="alert">
          <p>Não foi possível carregar as retrospectivas.</p>
          <button type="button" className="btn btn-secondary" onClick={() => void reload()}>
            <RotateCw size={16} aria-hidden="true" />
            Tentar de novo
          </button>
        </div>
      )}
      {load === 'ready' && recaps.length === 0 && (
        <div className="admin-card admin-state"><p>Nenhuma retrospectiva ainda.</p></div>
      )}
      {load === 'ready' && recaps.length > 0 && (
        <ul className="admin-list">
          {recaps.map((recap) => {
            const published = recap.status === 'published';
            return (
              <li key={recap.id} className="admin-item">
                <div className="admin-item-body">
                  <span className="admin-item-meta">
                    {formatMonthYear(recap.year, recap.month, 'pt')}
                    <span className={`admin-badge ${published ? 'is-published' : 'is-draft'}`}>{published ? 'Publicada' : 'Rascunho'}</span>
                  </span>
                  <span className="admin-item-title">{recap.title}</span>
                  <span className="admin-item-extra">Atualizada em {updatedAt(recap.updated_at)}</span>
                </div>
                <div className="admin-item-actions">
                  <button type="button" className="icon-btn" onClick={() => setEditing(recap)} aria-label={`Editar: ${recap.title}`} title="Editar">
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void togglePublished(recap)}
                    disabled={pending === recap.id}
                    aria-label={`${published ? 'Despublicar' : 'Publicar'}: ${recap.title}`}
                    title={published ? 'Despublicar' : 'Publicar'}
                  >
                    {published ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                  <button type="button" className="icon-btn admin-icon-danger" onClick={() => setToDelete(recap)} aria-label={`Excluir: ${recap.title}`} title="Excluir">
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Excluir retrospectiva?"
          message={`"${toDelete.title}" (${formatMonthYear(toDelete.year, toDelete.month, 'pt')}) será apagada${toDelete.status === 'published' ? ' e sairá do site' : ''}. Não dá para desfazer.`}
          confirmLabel="Excluir"
          busy={deleting}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setToDelete(null)}
        />
      )}
    </section>
  );
}
