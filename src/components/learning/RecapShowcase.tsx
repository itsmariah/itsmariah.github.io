import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { knownProjects, knownSkills, projectById } from '../../learning/references';
import { RECAP_SECTIONS, type PublicRecap } from '../../learning/types';
import { formatMonthYear } from './format';
import { RichText } from './RichText';

/** Retrospectiva mais recente em destaque e, abaixo, as anteriores (só as publicadas chegam aqui) */
export function RecapShowcase({ recaps }: { recaps: PublicRecap[] }) {
  const { t, lang } = useI18n();
  const r = t.learning.recap;
  const [selectedId, setSelectedId] = useState(recaps[0]?.id ?? null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const recap = recaps.find((x) => x.id === selectedId) ?? recaps[0];

  const open = (id: string) => {
    setSelectedId(id);
    // Depois de trocar, leva a leitura (e o foco) para o começo da retrospectiva escolhida
    requestAnimationFrame(() => {
      headingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      headingRef.current?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="lj-recaps">
      <header className="lj-block-head">
        <h3 className="lj-block-title">{r.title}</h3>
      </header>

      {!recap ? (
        <p className="lj-empty">{r.empty}</p>
      ) : (
        <>
          <article className="lj-recap" key={recap.id} aria-labelledby="lj-recap-title">
            <p className="lj-recap-eyebrow">
              <span>{formatMonthYear(recap.year, recap.month, lang)}</span>
              {recap.id === recaps[0].id && <span className="lj-recap-latest">{r.latest}</span>}
            </p>
            <h4 className="lj-recap-title" id="lj-recap-title" tabIndex={-1} ref={headingRef}>{recap.title}</h4>
            <RichText text={recap.summary} className="lj-recap-lead" />

            <div className="lj-recap-sections">
              {RECAP_SECTIONS.filter((key) => recap[key].trim()).map((key) => (
                <section key={key} className="lj-recap-section">
                  <h5 className="lj-small-title">{r.sections[key]}</h5>
                  <RichText text={recap[key]} className="lj-prose" />
                </section>
              ))}
            </div>

            <RecapLinks recap={recap} />
          </article>

          {recaps.length > 1 && (
            <nav className="lj-history" aria-label={r.history}>
              <h4 className="lj-small-title">{r.history}</h4>
              <ol>
                {recaps.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="lj-history-item"
                      aria-current={item.id === recap.id ? 'true' : undefined}
                      onClick={() => open(item.id)}
                    >
                      <span className="lj-history-month">{formatMonthYear(item.year, item.month, lang)}</span>
                      <span className="lj-history-title">{item.title}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

/** Projetos e habilidades citados: sempre lidos de src/data (ids que não existem mais são ignorados) */
function RecapLinks({ recap }: { recap: PublicRecap }) {
  const { t } = useI18n();
  const r = t.learning.recap;
  const projectIds = knownProjects(recap.project_ids);
  const skills = knownSkills(recap.skill_names);
  if (!projectIds.length && !skills.length) return null;

  return (
    <div className="lj-recap-links">
      {projectIds.length > 0 && (
        <div>
          <h5 className="lj-small-title">{r.projects}</h5>
          <ul className="lj-chips">
            {projectIds.map((id) => (
              <li key={id}><a className="lj-chip is-link" href={`#projeto/${id}`}>{projectById.get(id)!.name}</a></li>
            ))}
          </ul>
        </div>
      )}
      {skills.length > 0 && (
        <div>
          <h5 className="lj-small-title">{r.skills}</h5>
          <ul className="lj-chips">
            {skills.map((name) => <li key={name}><span className="lj-chip">{name}</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
