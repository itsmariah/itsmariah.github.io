import { useEffect, useRef } from 'react';
import { RETRO_CURSOR_VARS, startPointerTrail } from '../effects/retroCursor';
import { useCursorStyle } from '../hooks/useCursorStyle';

// Campos de texto mantêm o cursor nativo (I-beam): o customizado some sobre eles
const TEXT_FIELD =
  'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="reset"]), textarea, select, [contenteditable="true"]';
// Elemento clicável mais próximo; com data-cursor, o anel vira um círculo com esse texto
const INTERACTIVE = '[data-cursor], a[href], button, [role="button"], summary, label, input';

// Quanto o anel anda em direção ao mouse a cada quadro de 60 Hz (o resto vira o "atraso" suave)
const FOLLOW = 0.2;

type CursorState = 'hidden' | 'default' | 'link' | 'label';

/**
 * Cursor customizado: um ponto na posição exata do mouse e um anel que o segue com atraso.
 * Os dois invertem as cores do que está embaixo (mix-blend-mode: difference), então funcionam
 * nos dois temas. Sobre links e botões o anel cresce; sobre elementos com data-cursor (os cards
 * de projeto), vira um círculo com o texto do atributo.
 *
 * Só liga com mouse (hover + pointer fino) e sem "reduzir movimento"; no resto, fica o cursor
 * nativo. Tudo é feito direto no DOM, num requestAnimationFrame, sem re-renderizar o React.
 *
 * O estilo vem do botão da navbar (useCursorStyle): "ring" é o anel acima; "retro" troca o
 * cursor nativo por uma seta e uma mão em pixel art, com rastro do ponteiro; "retroPlain" é o
 * mesmo sem o rastro; "native" não faz nada.
 */
export function CustomCursor() {
  const { style } = useCursorStyle();
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!dot || !ring || !label) return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const html = document.documentElement;

    const setState = (state: CursorState) => {
      dot.dataset.state = state;
      ring.dataset.state = state;
    };

    /** Liga o cursor e devolve a função que o desliga */
    const start = () => {
      let mouseX = 0;
      let mouseY = 0;
      let ringX = 0;
      let ringY = 0;
      let active = false;
      let frame = 0;
      let lastTime = 0;

      const place = (el: HTMLElement, x: number, y: number) => {
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      };

      const tick = (time: number) => {
        // Mesma velocidade em telas de 60 ou 120 Hz
        const steps = lastTime ? (time - lastTime) / (1000 / 60) : 1;
        lastTime = time;
        const k = 1 - Math.pow(1 - FOLLOW, steps);
        ringX += (mouseX - ringX) * k;
        ringY += (mouseY - ringY) * k;
        place(ring, ringX, ringY);
        if (Math.abs(mouseX - ringX) > 0.1 || Math.abs(mouseY - ringY) > 0.1) {
          frame = requestAnimationFrame(tick);
        } else {
          frame = 0;
          lastTime = 0;
        }
      };

      const follow = () => {
        frame ||= requestAnimationFrame(tick);
      };

      const updateTarget = (target: EventTarget | null) => {
        if (!(target instanceof Element)) return;
        if (target.closest(TEXT_FIELD)) {
          setState('hidden');
          return;
        }
        const el = target.closest<HTMLElement>(INTERACTIVE);
        const text = el?.dataset.cursor;
        if (text) {
          if (label.textContent !== text) label.textContent = text;
          setState('label');
        } else {
          setState(el ? 'link' : 'default');
        }
      };

      const hide = () => {
        active = false;
        setState('hidden');
        html.classList.remove('has-custom-cursor');
      };

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') {
          if (active) hide();
          return;
        }
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (!active) {
          // Só esconde o cursor nativo quando o customizado já tem onde aparecer
          active = true;
          ringX = mouseX;
          ringY = mouseY;
          place(ring, ringX, ringY);
          html.classList.add('has-custom-cursor');
        }
        place(dot, mouseX, mouseY);
        updateTarget(e.target);
        follow();
      };

      // Rolando a página, o elemento sob o mouse muda sem o mouse se mexer
      let scrollFrame = 0;
      const onScroll = () => {
        if (!active || scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          updateTarget(document.elementFromPoint(mouseX, mouseY));
        });
      };

      const onLeave = (e: MouseEvent) => {
        if (!e.relatedTarget) hide();
      };
      const onDown = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') ring.dataset.pressed = '';
      };
      const onUp = () => {
        delete ring.dataset.pressed;
      };

      document.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerdown', onDown, { passive: true });
      document.addEventListener('pointerup', onUp, { passive: true });
      document.addEventListener('mouseout', onLeave);
      // Captura: pega também a rolagem das camadas em tela cheia (estudo de caso, modal)
      document.addEventListener('scroll', onScroll, { capture: true, passive: true });
      window.addEventListener('blur', hide);

      return () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerdown', onDown);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('mouseout', onLeave);
        document.removeEventListener('scroll', onScroll, { capture: true });
        window.removeEventListener('blur', hide);
        cancelAnimationFrame(frame);
        cancelAnimationFrame(scrollFrame);
        onUp();
        hide();
      };
    };

    /** Retrô: o cursor é nativo (imagens no CSS); o rastro é opcional e nunca com "reduzir movimento" */
    const startRetro = (trail: boolean) => {
      Object.entries(RETRO_CURSOR_VARS).forEach(([name, value]) => html.style.setProperty(name, value));
      html.classList.add('has-retro-cursor');
      const stopTrail = trail && !reducedMotion.matches ? startPointerTrail() : undefined;
      return () => {
        stopTrail?.();
        html.classList.remove('has-retro-cursor');
        Object.keys(RETRO_CURSOR_VARS).forEach((name) => html.style.removeProperty(name));
      };
    };

    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = undefined;
      if (!finePointer.matches) return;
      // O anel se move sozinho: com "reduzir movimento", fica o nativo (useCursorStyle já não o oferece)
      if (style === 'ring' && !reducedMotion.matches) stop = start();
      else if (style === 'retro' || style === 'retroPlain') stop = startRetro(style === 'retro');
    };

    sync();
    finePointer.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);
    return () => {
      finePointer.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
      stop?.();
    };
  }, [style]);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" data-state="hidden" aria-hidden="true">
        <span className="cursor-ring-shape" />
        <span ref={labelRef} className="cursor-label" />
      </div>
      <div ref={dotRef} className="cursor-dot" data-state="hidden" aria-hidden="true" />
    </>
  );
}
