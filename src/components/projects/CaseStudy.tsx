import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Link2, X } from 'lucide-react';
import { AnimatePresence, m, useIsPresent, useReducedMotion, type Variants } from 'motion/react';
import { useI18n } from '../../i18n/I18nProvider';
import type { Project } from '../../data/projects';
import { useCopyText } from '../../hooks/useClipboard';
import { useModal } from '../../hooks/useModal';
import { projectUrl } from '../../hooks/useProjectRoute';
import { GitHubIcon } from '../Icons';
import { ProjectBadges, TagList } from './ProjectBadges';
import { Gallery } from './ProjectGallery';

/** Retângulo (na viewport) do resumo que abriu a página: a página nasce e termina nele. */
export type OriginRect = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left'>;

const EASE = [0.22, 1, 0.36, 1] as const;
const FULL = 'inset(0px 0px 0px 0px round 0px)';

// Cortina do "próximo estudo": sobe de baixo cobrindo a tela, o conteúdo troca por baixo dela
// e ela sai pelo topo. O nome do próximo projeto acompanha, entrando por baixo e saindo por cima
const CURTAIN_EASE = [0.76, 0, 0.24, 1] as const;
const curtainVariants: Variants = {
  hidden: { clipPath: 'inset(100% 0% 0% 0%)' },
  covering: { clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: 0.6, ease: CURTAIN_EASE } },
  leaving: { clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: 0.65, ease: CURTAIN_EASE, delay: 0.45 } },
};
const curtainTextVariants: Variants = {
  hidden: { opacity: 0, y: 48 },
  covering: { opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.2, ease: EASE } },
  leaving: { opacity: 0, y: -40, transition: { duration: 0.45, delay: 0.4, ease: CURTAIN_EASE } },
};

function clipFrom(rect: OriginRect) {
  const right = window.innerWidth - rect.right;
  const bottom = window.innerHeight - rect.bottom;
  return `inset(${rect.top}px ${right}px ${bottom}px ${rect.left}px round 28px)`;
}

function CaseSection({ num, title, children }: { num: string; title: string; children: ReactNode }) {
  return (
    <section className="case-section">
      <h2 className="case-section-title">
        <span className="section-num" aria-hidden="true">{num}</span>
        {title}
      </h2>
      <div className="case-section-body">{children}</div>
    </section>
  );
}

interface CaseStudyProps {
  project: Project;
  /** Caixa do resumo de onde a página saiu; sem ela (link direto ou "próximo"), entra com um fade */
  origin: OriginRect | null;
  /** Próximo projeto com estudo de caso */
  next: Project;
  onNext: () => void;
  /** Volta ao resumo do projeto (botão "voltar" e Esc) */
  onBack: () => void;
  /** Fecha tudo e volta para a página */
  onClose: () => void;
}

export function CaseStudy({ project, origin, next, onNext, onBack, onClose }: CaseStudyProps) {
  const { t, l, lang } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const copyText = useCopyText();
  const reduceMotion = useReducedMotion();
  const isPresent = useIsPresent();
  // Próximo projeto a caminho (cortina na tela) e se o conteúdo atual chegou por ela
  const [curtain, setCurtain] = useState<Project | null>(null);
  const [arriving, setArriving] = useState(false);
  // Esc desfaz uma camada: volta ao resumo
  useModal(dialogRef, onBack);

  const cs = project.caseStudy!;
  const c = t.projects.caseStudy;
  const titleId = 'case-title';

  // Ao trocar de projeto ("próximo"), volta ao topo da página e põe o foco no diálogo:
  // o botão clicado some com o conteúdo antigo, e o leitor de tela anuncia o novo título
  useEffect(() => {
    dialogRef.current?.scrollTo({ top: 0 });
    dialogRef.current?.focus({ preventScroll: true });
  }, [project.id]);

  const goNext = () => {
    if (reduceMotion) onNext();
    else setCurtain(next);
  };

  // Cortina cobriu a tela: troca o estudo por baixo dela e a manda embora.
  // Se o estudo foi fechado no meio do caminho (Esc), não reabre outro
  const onCurtainDone = (definition: unknown) => {
    if (definition !== 'covering' || !isPresent) return;
    setArriving(true);
    onNext();
    setCurtain(null);
  };

  // Título da aba com o nome do projeto enquanto a página está aberta
  useEffect(() => {
    const previous = document.title;
    document.title = `${project.name} — ${c.label} | Maria Mariah`;
    return () => { document.title = previous; };
  }, [project.name, c.label, lang]);

  const expand = !reduceMotion && origin;
  const motionProps = expand
    ? {
        initial: { clipPath: clipFrom(origin) },
        animate: { clipPath: FULL, transition: { duration: 0.7, ease: EASE } },
        exit: { clipPath: clipFrom(origin), transition: { duration: 0.5, ease: EASE } },
      }
    : {
        initial: { opacity: 0, y: reduceMotion ? 0 : 24 },
        animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
        exit: { opacity: 0, transition: { duration: 0.25 } },
      };

  const story = project.story;

  return (
    <m.div
      ref={dialogRef}
      className="case"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      {...motionProps}
    >
      <header className="case-bar">
        <div className="container case-bar-inner">
          <button type="button" className="case-back" onClick={onBack}>
            <ArrowLeft size={18} aria-hidden="true" />
            {c.back}
          </button>
          <span className="case-bar-title" aria-hidden="true">{project.name}</span>
          <div className="case-bar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => copyText(projectUrl(project.id, 'case'), t.projects.linkCopied)}
              aria-label={t.projects.copyLink}
            >
              <Link2 size={18} aria-hidden="true" />
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t.projects.close}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* O conteúdo troca com um fade quando se navega para o próximo estudo */}
      <m.article
        key={project.id}
        className={`container case-content${arriving ? ' is-arriving' : ''}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.45, delay: expand ? 0.25 : 0 } }}
      >
        <header className="case-hero">
          <p className="case-eyebrow">{c.label}</p>
          <h1 id={titleId} className="case-title">{project.name}</h1>
          <p className="case-lead">{l(project.description)}</p>
          <ProjectBadges project={project} />

          <dl className="case-meta">
            <div>
              <dt>{c.role}</dt>
              <dd>{l(cs.role)}</dd>
            </div>
            <div>
              <dt>{c.period}</dt>
              <dd>{l(cs.period)}</dd>
            </div>
            <div>
              <dt>{c.stack}</dt>
              <dd><TagList tags={project.tags} /></dd>
            </div>
          </dl>

          <div className="case-actions">
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                {t.projects.viewLive}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
            <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
              <GitHubIcon size={18} />
              {t.projects.code}
            </a>
          </div>
        </header>

        <div className="case-gallery">
          <Gallery project={project} />
        </div>

        <CaseSection num="01" title={c.challenge}>
          {project.origin && <p className="case-text">{l(project.origin)}</p>}
          {story && <p className="case-text">{l(story.problem)}</p>}
        </CaseSection>

        <CaseSection num="02" title={c.solution}>
          {story && <p className="case-text">{l(story.solution)}</p>}
          <h3 className="case-subtitle">{c.built}</h3>
          <ul className="highlights">
            {project.highlights.map((h) => (
              <li key={h.pt}>
                <Check size={16} aria-hidden="true" />
                {l(h)}
              </li>
            ))}
          </ul>
        </CaseSection>

        <CaseSection num="03" title={c.decisions}>
          <ol className="case-decisions">
            {cs.decisions.map((d) => (
              <li className="case-decision spotlight" key={d.title.pt}>
                <h3>{l(d.title)}</h3>
                <p>{l(d.text)}</p>
              </li>
            ))}
          </ol>
        </CaseSection>

        <CaseSection num="04" title={c.result}>
          {story && <p className="case-text">{l(story.result)}</p>}
          {cs.metrics && cs.metrics.length > 0 && (
            <ul className="case-metrics">
              {cs.metrics.map((metric) => (
                <li key={metric.label.pt}>
                  <strong className="text-gradient">{l(metric.value)}</strong>
                  <span>{l(metric.label)}</span>
                </li>
              ))}
            </ul>
          )}
        </CaseSection>

        <CaseSection num="05" title={c.learnings}>
          <ul className="case-learnings">
            {cs.learnings.map((item) => <li key={item.pt}>{l(item)}</li>)}
          </ul>
        </CaseSection>

        {next.id !== project.id && (
          <button type="button" className="case-next" onClick={goNext}>
            <span className="case-next-label">{c.next}</span>
            <span className="case-next-name">
              {next.name}
              <ArrowRight aria-hidden="true" />
            </span>
          </button>
        )}
      </m.article>

      {/* No body, fora da rolagem do estudo: um transform no .case (entrada em fade) faria a cortina rolar junto */}
      {createPortal(
        <AnimatePresence>
          {curtain && (
            <m.div
              key="curtain"
              className="case-curtain"
              style={{ '--project-accent': curtain.accent } as CSSProperties}
              aria-hidden="true"
              variants={curtainVariants}
              initial="hidden"
              animate="covering"
              exit="leaving"
              onAnimationComplete={onCurtainDone}
            >
              <m.div className="case-curtain-inner" variants={curtainTextVariants}>
                <span className="case-curtain-label">{c.next}</span>
                <span className="case-curtain-name">{curtain.name}</span>
              </m.div>
            </m.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </m.div>
  );
}
