import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { m, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useI18n } from '../../i18n/I18nProvider';
import type { Project } from '../../data/projects';
import { ProjectCard } from './ProjectCard';

// Rolagem "presa" só com mouse e tela larga; no toque, prender a rolagem vertical atrapalha
const PINNED_QUERY = '(min-width: 961px) and (hover: hover) and (pointer: fine)';
// No carrossel, setas só com mouse: no toque, arrastar é o natural
const MOUSE_QUERY = '(hover: hover) and (pointer: fine)';

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/** Largura visível da faixa: a do viewport sem o padding (que só dá folga para sombras e foco) */
function visibleWidth(viewport: HTMLElement) {
  const style = getComputedStyle(viewport);
  return viewport.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
}

interface ProjectRailProps {
  title: string;
  projects: Project[];
  onOpen: (id: string) => void;
}

/**
 * Faixa horizontal com os outros projetos.
 * - Desktop com mouse: a seção fica presa na tela (sticky) e a rolagem vertical anda com a faixa
 *   para o lado. A altura do bloco é a da tela + o quanto a faixa precisa andar.
 * - Toque, tela estreita ou "reduzir movimento": carrossel nativo de arrastar, com scroll-snap.
 * Nos dois, uma barra mostra quanto da faixa já passou.
 */
export function ProjectRail(props: ProjectRailProps) {
  const pinnedMedia = useMediaQuery(PINNED_QUERY);
  const reduceMotion = useReducedMotion();
  return pinnedMedia && !reduceMotion ? <PinnedRail {...props} /> : <SwipeRail {...props} />;
}

interface RailHeadProps {
  title: string;
  progress: MotionValue<number>;
  /** Dica de como andar com a faixa: rolar a página (painel preso) ou deslizar (carrossel) */
  hint: string;
  /** Botões extras no fim do cabeçalho (setas do carrossel) */
  controls?: ReactNode;
}

function RailHead({ title, progress, hint, controls }: RailHeadProps) {
  // A dica some logo que a faixa começa a andar e volta se a pessoa retornar ao início
  const hintOpacity = useTransform(progress, [0, 0.08], [1, 0]);
  return (
    <div className="grid-head rail-head">
      <h3 className="grid-title">{title}</h3>
      <div className="rail-head-end">
        {/* Só visual: com teclado ou leitor de tela, a lista já é percorrida item a item */}
        <m.span className="rail-hint" style={{ opacity: hintOpacity }} aria-hidden="true">
          {hint}
          <ArrowRight size={14} />
        </m.span>
        <span className="rail-progress" aria-hidden="true">
          <m.span className="rail-progress-bar" style={{ scaleX: progress }} />
        </span>
        {controls}
      </div>
    </div>
  );
}

function PinnedRail({ title, projects, onOpen }: ProjectRailProps) {
  const { t } = useI18n();
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  // distance: quanto a faixa anda para o lado (largura da faixa − largura visível).
  // panel: altura do painel preso. Em telas baixas ele é mais alto que a tela e se prende pela
  // borda de baixo (top negativo), para os cards nunca ficarem cortados enquanto a faixa anda
  const [size, setSize] = useState({ distance: 0, panel: 0, top: 0 });
  const { distance } = size;

  useLayoutEffect(() => {
    const sticky = stickyRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!sticky || !viewport || !track) return;
    const measure = () => {
      const panel = sticky.offsetHeight;
      setSize({
        distance: Math.max(0, track.scrollWidth - visibleWidth(viewport)),
        panel,
        top: Math.min(0, window.innerHeight - panel),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sticky);
    observer.observe(viewport);
    observer.observe(track);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Progresso do trecho preso: 0 quando o painel prende (topo dele em size.top) e 1 depois de
  // mais `distance` pixels de rolagem. Calculado da posição real do bloco, vale também em tela baixa
  const progress = useMotionValue(0);
  const x = useMotionValue(0);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const update = () => {
    const outer = outerRef.current;
    const { distance: d, top } = sizeRef.current;
    if (!outer || d === 0) {
      progress.set(0);
      x.set(0);
      return;
    }
    const p = Math.min(1, Math.max(0, (top - outer.getBoundingClientRect().top) / d));
    progress.set(p);
    x.set(-p * d);
  };
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', update);
  // Remede a posição quando o tamanho muda (ex.: ao redimensionar a janela)
  useLayoutEffect(update, [size]);

  // Tab até um card fora da vista: rola a página até o ponto em que a faixa o mostra inteiro
  const onFocus = (e: FocusEvent<HTMLUListElement>) => {
    const card = (e.target as HTMLElement).closest('li');
    const outer = outerRef.current;
    const viewport = viewportRef.current;
    if (!card || !outer || !viewport || distance === 0) return;
    const shown = -x.get();
    const left = card.offsetLeft;
    const right = left + card.offsetWidth;
    let target = shown;
    if (left < shown) target = left;
    else if (right > shown + visibleWidth(viewport)) target = right - visibleWidth(viewport);
    if (target === shown) return;
    // O trecho preso começa quando o painel encosta no topo (ou, em tela baixa, quando sua base
    // encosta na base da tela) e dura `distance` pixels de rolagem
    const start = outer.getBoundingClientRect().top + window.scrollY - size.top;
    window.scrollTo({ top: start + Math.min(target, distance), behavior: 'instant' });
  };

  return (
    <div
      ref={outerRef}
      className={`rail-pinned${distance > 0 ? ' is-pinned' : ''}`}
      style={distance > 0 ? { height: size.panel + distance } : undefined}
    >
      <div ref={stickyRef} className="rail-sticky" style={distance > 0 ? { top: size.top } : undefined}>
        <RailHead title={title} progress={progress} hint={t.projects.railHintScroll} />
        <div ref={viewportRef} className="rail-viewport">
          <m.ul ref={trackRef} className="rail-track" style={{ x }} aria-label={title} onFocus={onFocus}>
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} onOpen={() => onOpen(project.id)} layout={false} />
            ))}
          </m.ul>
        </div>
      </div>
    </div>
  );
}

function SwipeRail({ title, projects, onOpen }: ProjectRailProps) {
  const { t } = useI18n();
  const trackId = useId();
  const trackRef = useRef<HTMLUListElement>(null);
  const { scrollXProgress } = useScroll({ container: trackRef });
  const mouse = useMediaQuery(MOUSE_QUERY);
  const reduceMotion = useReducedMotion();

  // Onde a faixa está: as setas das pontas ficam desativadas, e somem se tudo já cabe na tela
  const [edges, setEdges] = useState({ start: true, end: false, scrollable: false });
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      setEdges({ start: track.scrollLeft <= 1, end: track.scrollLeft >= max - 1, scrollable: max > 1 });
    };
    update();
    track.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(track);
    return () => {
      track.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, []);

  /** Anda um card (largura + espaço entre eles); o scroll-snap alinha no fim */
  const step = (direction: 1 | -1) => {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null;
    if (!track || !card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const arrows = mouse && edges.scrollable;
  const controls = arrows && (
    <div className="rail-arrows">
      <button
        type="button"
        className="icon-btn"
        onClick={() => step(-1)}
        disabled={edges.start}
        aria-label={t.projects.railPrev}
        aria-controls={trackId}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => step(1)}
        disabled={edges.end}
        aria-label={t.projects.railNext}
        aria-controls={trackId}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div className="rail-swipe">
      <RailHead
        title={title}
        progress={scrollXProgress}
        hint={arrows ? t.projects.railHintArrows : t.projects.railHintSwipe}
        controls={controls}
      />
      <ul ref={trackRef} id={trackId} className="rail-track" aria-label={title}>
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} onOpen={() => onOpen(project.id)} layout={false} />
        ))}
      </ul>
    </div>
  );
}
