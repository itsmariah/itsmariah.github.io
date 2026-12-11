import { useEffect, type RefObject } from 'react';

// Caracteres sorteados conforme a largura da letra real (em em), para o aleatório não invadir as vizinhas
const GLYPHS = {
  narrow: 'iljrtf1!|:;/',
  medium: 'abcdeghknopqsuvxyz023456789?+<>=',
  wide: 'ABDGHKMNOQRUVWX#%&',
};
const widthClass = (el: HTMLElement): keyof typeof GLYPHS => {
  const em = el.offsetWidth / (parseFloat(getComputedStyle(el).fontSize) || 1);
  return em < 0.35 ? 'narrow' : em > 0.7 ? 'wide' : 'medium';
};

// De quanto em quanto tempo cada letra troca de caractere enquanto embaralha
const SWAP_MS = 55;

// Entrada: casa com a subida de cada letra no CSS (.hero-letter: 120ms + índice × 40ms)
const ENTRY = { start: (i: number) => 120 + i * 40, resolve: (i: number) => 120 + i * 40 + 450 };
// Replay (mouse ou toque): todas embaralham juntas e se resolvem numa onda da esquerda para a direita
const REPLAY = { start: () => 0, resolve: (i: number) => 160 + i * 45 };

type Timing = typeof ENTRY | typeof REPLAY;

const pick = (set: string) => set[Math.floor(Math.random() * set.length)];

/**
 * Efeito de "decodificação": as letras de `selector` dentro de `ref` passam por caracteres
 * aleatórios até chegar na letra certa. Roda na entrada e de novo ao passar o mouse (ou tocar).
 *
 * O caractere aleatório vai em data-glyph e é desenhado por cima pelo CSS (::after), enquanto
 * a letra real continua ocupando o espaço: o nome nunca muda de largura no meio do efeito.
 * Tudo direto no DOM, num requestAnimationFrame. Sem efeito com movimento reduzido.
 */
export function useScramble(ref: RefObject<HTMLElement | null>, selector: string) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const letters = [...root.querySelectorAll<HTMLElement>(selector)];
    // Medida a cada execução: a fonte do nome pode chegar depois da primeira
    let sets: string[] = [];
    let frame = 0;

    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      letters.forEach((el) => delete el.dataset.glyph);
    };

    const run = (timing: Timing) => {
      clear();
      sets = letters.map((el) => GLYPHS[widthClass(el)]);
      const begin = performance.now();
      const nextSwap = letters.map(() => 0);

      const tick = (now: number) => {
        const elapsed = now - begin;
        let pending = false;
        letters.forEach((el, i) => {
          if (elapsed >= timing.resolve(i)) {
            delete el.dataset.glyph;
            return;
          }
          pending = true;
          if (elapsed < timing.start(i) || now < nextSwap[i]) return;
          el.dataset.glyph = pick(sets[i]);
          nextSwap[i] = now + SWAP_MS;
        });
        frame = pending ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    };

    // Replay só depois que o efeito anterior terminou: passar o mouse de novo não reinicia no meio
    const replay = () => {
      if (!frame) run(REPLAY);
    };
    const onPointerEnter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') replay();
    };

    run(ENTRY);
    root.addEventListener('pointerenter', onPointerEnter);
    root.addEventListener('click', replay);
    return () => {
      root.removeEventListener('pointerenter', onPointerEnter);
      root.removeEventListener('click', replay);
      clear();
    };
  }, [ref, selector]);
}
