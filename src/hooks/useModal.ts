import { useEffect, type RefObject } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Camadas abertas ao mesmo tempo (ex.: o resumo saindo enquanto o estudo de caso entra):
// o scroll da página só volta quando a última fecha
let scrollLocks = 0;

/**
 * Trava o scroll da página. O html tem `scrollbar-gutter: stable`, mas, com o scroll travado,
 * essa faixa reservada ficava vazia ao lado das camadas em tela cheia (que têm a própria rolagem).
 * Então, enquanto trava, troca a faixa por um padding da mesma largura: o conteúdo não se mexe
 * e as camadas cobrem a tela inteira. `--scrollbar-gap` deixa os elementos fixos (navbar,
 * voltar ao topo) compensarem a mesma largura.
 */
function lockScroll() {
  const html = document.documentElement;
  // No jsdom clientWidth é 0; no celular a barra flutua e a diferença já é 0
  const gap = html.clientWidth > 0 ? Math.max(0, window.innerWidth - html.clientWidth) : 0;
  html.style.overflow = 'hidden';
  if (gap === 0) return;
  html.style.scrollbarGutter = 'auto';
  html.style.paddingRight = `${gap}px`;
  html.style.setProperty('--scrollbar-gap', `${gap}px`);
}

function unlockScroll() {
  const html = document.documentElement;
  html.style.overflow = '';
  html.style.scrollbarGutter = '';
  html.style.paddingRight = '';
  html.style.removeProperty('--scrollbar-gap');
}

/**
 * Comportamento de modal enquanto o componente estiver montado:
 * trava o scroll da página, prende o Tab dentro de `ref`, fecha com Esc
 * e, ao desmontar, devolve o foco para o elemento que abriu o modal.
 */
export function useModal(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusables = () => [...node.querySelectorAll<HTMLElement>(FOCUSABLE)];

    scrollLocks += 1;
    if (scrollLocks === 1) lockScroll();
    // Foca o próprio diálogo (precisa de tabIndex={-1}); o leitor de tela anuncia o título
    node.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      scrollLocks -= 1;
      if (scrollLocks === 0) unlockScroll();
      // Só devolve o foco se ele ainda estava nesta camada (outra camada pode já ter assumido)
      // e se quem abriu ainda existe na página
      const active = document.activeElement;
      const focusWasHere = !active || active === document.body || node.contains(active);
      if (focusWasHere && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [ref, onClose]);
}
