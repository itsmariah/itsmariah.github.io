import { useCallback, useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { fetchJourney, type JourneyData } from '../../learning/publicApi';
import { isSupabaseConfigured } from '../../learning/supabase';
import { todayIso } from '../../learning/validation';
import { ActivityOverview } from './ActivityOverview';
import { DuolingoOverview } from './DuolingoOverview';
import { JourneySkeleton } from './JourneySkeleton';
import { RecapShowcase } from './RecapShowcase';
import './learning.css';

const EMPTY: JourneyData = { showActivity: true, categories: [], activities: [], recaps: [], duolingo: [] };

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: JourneyData };

/** Conteúdo da Learning Journey (carregado sob demanda pela seção, junto com o cliente do Supabase) */
export default function JourneyContent() {
  const { t } = useI18n();
  const [today] = useState(() => todayIso());
  // Sem Supabase configurado no build, a seção mostra os estados vazios em vez de um erro
  const [state, setState] = useState<State>(isSupabaseConfigured ? { status: 'loading' } : { status: 'ready', data: EMPTY });

  const load = useCallback(() => {
    if (!isSupabaseConfigured) return () => {};
    let active = true;
    setState({ status: 'loading' });
    fetchJourney(today)
      .then((data) => { if (active) setState({ status: 'ready', data }); })
      .catch(() => { if (active) setState({ status: 'error' }); });
    return () => { active = false; };
  }, [today]);

  useEffect(() => load(), [load]);

  if (state.status === 'loading') return <JourneySkeleton />;

  if (state.status === 'error') {
    return (
      <div className="lj-error" role="alert">
        <p>{t.learning.error}</p>
        <button type="button" className="btn btn-secondary" onClick={() => load()}>
          <RotateCw size={16} aria-hidden="true" />
          {t.learning.retry}
        </button>
      </div>
    );
  }

  const { showActivity, activities, categories, recaps, duolingo } = state.data;
  return (
    <div className="lj-content">
      {showActivity && <ActivityOverview activities={activities} categories={categories} today={today} />}
      <DuolingoOverview snapshots={duolingo} today={today} besideActivity={showActivity} />
      <RecapShowcase recaps={recaps} />
    </div>
  );
}
