import { useCallback, useSyncExternalStore } from 'react';

export type CursorStyle = 'ring' | 'retro' | 'native';
const STYLES: CursorStyle[] = ['ring', 'retro', 'native'];
const STORAGE_KEY = 'portfolio-cursor';

const reducedMotionQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)');

function storedStyle(): CursorStyle {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (STYLES.includes(saved as CursorStyle)) return saved as CursorStyle;
  } catch { /* storage bloqueado */ }
  return 'ring';
}

let chosen: CursorStyle = storedStyle();

/** Estilos disponíveis: o anel se move sozinho, então sai do ciclo com "reduzir movimento" */
function available(): CursorStyle[] {
  return reducedMotionQuery().matches ? STYLES.filter((s) => s !== 'ring') : STYLES;
}

/** Estilo em uso: o escolhido, ou o nativo se o escolhido não estiver disponível agora */
function current(): CursorStyle {
  return available().includes(chosen) ? chosen : 'native';
}

// Store mínima, como a do tema: o botão da navbar troca e o cursor se atualiza
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Ligar ou desligar "reduzir movimento" muda os estilos disponíveis
  const mq = reducedMotionQuery();
  mq.addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    mq.removeEventListener('change', listener);
  };
}

/** Estilo do cursor (anel, retrô ou o do sistema), salvo entre visitas. */
export function useCursorStyle() {
  const style = useSyncExternalStore(subscribe, current);

  /** Passa para o próximo estilo disponível e devolve o novo */
  const cycle = useCallback(() => {
    const options = available();
    const next = options[(options.indexOf(current()) + 1) % options.length];
    chosen = next;
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage bloqueado */ }
    listeners.forEach((listener) => listener());
    return next;
  }, []);

  return { style, cycle };
}
