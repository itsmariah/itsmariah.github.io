import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { reveal } from '../../hooks/reveal';
import { JourneySkeleton } from './JourneySkeleton';

// O conteúdo (e o cliente do Supabase) só é baixado quando a seção chega perto da tela
const JourneyContent = lazy(() => import('./JourneyContent'));

function useNearViewport<T extends Element>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    // Link direto para a seção (#aprendizado): carrega já
    if (window.location.hash === '#aprendizado') {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true);
    }, { rootMargin: '800px 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [near]);

  return [ref, near] as const;
}

/** Seção Learning Journey: atividade de estudo (registro manual) e retrospectivas mensais */
export function LearningJourney() {
  const { t } = useI18n();
  const [ref, near] = useNearViewport<HTMLDivElement>();

  return (
    <section id="aprendizado" className="section container">
      <div className="section-head reveal" ref={reveal}>
        <h2 className="section-title">
          <span className="section-num" aria-hidden="true">05</span>
          {t.learning.title}
        </h2>
        <p className="section-intro">{t.learning.intro}</p>
      </div>

      <div ref={ref}>
        {near ? (
          <Suspense fallback={<JourneySkeleton />}>
            <JourneyContent />
          </Suspense>
        ) : (
          <JourneySkeleton />
        )}
      </div>
    </section>
  );
}
