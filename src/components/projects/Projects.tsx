import { lazy, Suspense, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, LayoutGroup } from 'motion/react';
import { format, useI18n } from '../../i18n/I18nProvider';
import { projects } from '../../data/projects';
import { reveal } from '../../hooks/reveal';
import { useProjectRoute } from '../../hooks/useProjectRoute';
import { casePath, summaryPath, trackPageview } from '../../utils/analytics';
import { prefetchWhenIdle } from '../../utils/prefetch';
import { FeaturedProject } from './FeaturedProject';
import type { OriginRect } from './CaseStudy';
import { ProjectCard } from './ProjectCard';
import { ProjectRail } from './ProjectRail';
import { projectCountByTag, useProjectFilter } from './ProjectFilter';

const tags = [...projectCountByTag.keys()];
const featured = projects.filter((p) => p.featured);
const others = projects.filter((p) => !p.featured);
const projectIds = new Set(projects.map((p) => p.id));
const caseStudies = projects.filter((p) => p.caseStudy);

/** Próximo estudo de caso, em ciclo */
const nextCaseStudy = (id: string) => caseStudies[(caseStudies.findIndex((p) => p.id === id) + 1) % caseStudies.length];

// O modal só é baixado quando o navegador fica ocioso (ou no primeiro clique)
const loadModal = () => import('./ProjectModal');
const ProjectModal = lazy(() => loadModal().then((mod) => ({ default: mod.ProjectModal })));
const loadCaseStudy = () => import('./CaseStudy');
const CaseStudy = lazy(() => loadCaseStudy().then((mod) => ({ default: mod.CaseStudy })));

export function Projects() {
  const { t } = useI18n();
  const { filter, setFilter } = useProjectFilter();
  // O projeto aberto fica no hash da URL (#projeto/<id>, ou #projeto/<id>/estudo para o estudo de caso),
  // então dá para compartilhar o link
  const { openId, view, open, openCase, switchTo, backToSummary, close } = useProjectRoute(projectIds);
  const openProject = projects.find((p) => p.id === openId) ?? null;
  const showCase = view === 'case' && Boolean(openProject?.caseStudy);
  // Caixa do resumo de onde o estudo de caso saiu (a página se expande a partir dela e volta para ela).
  // Guarda também o id: aberto por outro caminho (link direto, "próximo"), não há de onde expandir
  const [origin, setOrigin] = useState<{ id: string; rect: OriginRect } | null>(null);

  // Métricas: o resumo e o estudo de caso contam como páginas (só existem no hash)
  const openName = openProject?.name;
  useEffect(() => {
    if (!openId || !openName) return;
    if (showCase) trackPageview(casePath(openId), `${openName} — Estudo de caso`);
    else trackPageview(summaryPath(openId), `${openName} — Resumo`);
  }, [openId, openName, showCase]);

  useEffect(() => prefetchWhenIdle(loadModal), []);
  useEffect(() => prefetchWhenIdle(loadCaseStudy), []);

  // Com filtro ativo, todos os projetos que batem viram cards numa grade só
  const grid = filter === null ? [] : projects.filter((p) => p.tags.includes(filter));
  const count = grid.length;

  return (
    <section id="projetos" className="section container">
      <div className="section-head reveal" ref={reveal}>
        <h2 className="section-title">
          <span className="section-num" aria-hidden="true">03</span>
          {t.projects.title}
        </h2>
        <p className="section-intro">{t.projects.intro}</p>
      </div>

      <div className="filter-bar" role="group" aria-label={t.projects.filterLabel}>
        {[null, ...tags].map((tag) => (
          <button
            key={tag ?? 'all'}
            type="button"
            className={`filter-btn${filter === tag ? ' active' : ''}`}
            aria-pressed={filter === tag}
            onClick={() => setFilter(tag)}
          >
            {tag ?? t.projects.filterAll}
          </button>
        ))}
      </div>

      <LayoutGroup>
        {filter === null && (
          <div className="features">
            {featured.map((project, i) => (
              <FeaturedProject
                key={project.id}
                project={project}
                reversed={i % 2 === 1}
                onOpen={() => open(project.id)}
              />
            ))}
          </div>
        )}

        {filter === null ? (
          // Sem filtro, os outros projetos passam numa faixa horizontal
          <ProjectRail title={t.projects.others} projects={others} onOpen={open} />
        ) : (
          <>
            <div className="grid-head">
              <p className="grid-title" role="status">
                {format(count === 1 ? t.projects.showingOne : t.projects.showing, { count, tag: filter })}
              </p>
              <button type="button" className="clear-filter" onClick={() => setFilter(null)}>
                <X size={15} aria-hidden="true" />
                {t.projects.clearFilter}
              </button>
            </div>

            <ul className="projects-grid">
              <AnimatePresence mode="popLayout" initial={false}>
                {grid.map((project) => (
                  <ProjectCard key={project.id} project={project} onOpen={() => open(project.id)} />
                ))}
              </AnimatePresence>
            </ul>
          </>
        )}

        <Suspense fallback={null}>
          <AnimatePresence>
            {openProject && showCase && (
              // Mesma key para todos os estudos: "próximo" troca o conteúdo sem fechar a página
              <CaseStudy
                key="case-study"
                project={openProject}
                origin={origin?.id === openProject.id ? origin.rect : null}
                next={nextCaseStudy(openProject.id)}
                onNext={() => {
                  setOrigin(null);
                  switchTo(nextCaseStudy(openProject.id).id);
                }}
                onBack={backToSummary}
                onClose={close}
              />
            )}
            {openProject && !showCase && (
              <ProjectModal
                key={openProject.id}
                project={openProject}
                onClose={close}
                onOpenCase={openProject.caseStudy ? (rect) => {
                  const { top, right, bottom, left } = rect;
                  setOrigin({ id: openProject.id, rect: { top, right, bottom, left } });
                  openCase(openProject.id);
                } : undefined}
              />
            )}
          </AnimatePresence>
        </Suspense>
      </LayoutGroup>
    </section>
  );
}
