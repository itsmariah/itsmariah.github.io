import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { getActivityVisibility, setActivityVisibility } from '../learning/adminApi';
import { friendlyMessage } from '../learning/errors';
import { useFeedback } from './Feedback';

type State = 'loading' | 'visible' | 'hidden' | 'missing' | 'error';

/** Mostra ou oculta o bloco "Atividade de estudo" no site público. Os registros continuam no painel. */
export function ActivityVisibility() {
  const notify = useFeedback();
  const [state, setState] = useState<State>('loading');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getActivityVisibility()
      .then((visible) => { if (active) setState(visible === null ? 'missing' : visible ? 'visible' : 'hidden'); })
      .catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, []);

  if (state === 'loading') return null;
  if (state === 'missing' || state === 'error') {
    return (
      <p className="admin-sync">
        {state === 'missing'
          ? 'Para ocultar a “Atividade de estudo” do site, rode antes a migração 20261230120000_journey_settings.sql no Supabase.'
          : 'Não foi possível conferir se a “Atividade de estudo” está visível no site. Recarregue a página para tentar de novo.'}
      </p>
    );
  }

  const visible = state === 'visible';
  const toggle = async () => {
    setBusy(true);
    try {
      const saved = await setActivityVisibility(!visible);
      setState(saved ? 'visible' : 'hidden');
      notify(saved ? 'Atividade de estudo visível no site.' : 'Atividade de estudo oculta do site.');
    } catch (err) {
      notify(friendlyMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-card admin-visibility" aria-labelledby="visibility-title">
      <div>
        <h2 className="admin-visibility-title" id="visibility-title">
          Atividade de estudo no site
          <span className={`admin-badge ${visible ? 'is-published' : 'is-draft'}`}>{visible ? 'Visível' : 'Oculta'}</span>
        </h2>
        <p className="admin-muted">
          {visible
            ? 'O calendário, os números e as categorias aparecem para os visitantes.'
            : 'Os visitantes não veem o calendário nem os registros. Você continua registrando normalmente.'}
        </p>
      </div>
      <button type="button" className="btn btn-secondary" onClick={() => void toggle()} disabled={busy}>
        {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        {busy ? 'Salvando…' : visible ? 'Ocultar do site' : 'Exibir no site'}
      </button>
    </section>
  );
}
