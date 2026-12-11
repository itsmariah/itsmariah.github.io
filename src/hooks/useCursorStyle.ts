import { useCallback, useSyncExternalStore } from 'react';

// 'retro' é o retrô com rastro (o nome ficou o mesmo para quem já tinha a escolha salva)
export type CursorStyle = 'ring' | 'retro' | 'retroPlain' | 'native';
const STYLES: CursorStyle[] = ['ring', 'retro', 'retroPlain', 'native'];
// Os que se movem sozinhos (o anel e o rastro) saem do ciclo com "reduzir movimento"
const MOVING: CursorStyle[] = ['ring', 'retro'];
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

/** Estilos disponíveis agora */
function available(): CursorStyle[] {
  return reducedMotionQuery().matches ? STYLES.filter((s) => !MOVING.includes(s)) : STYLES;
}

/** Estilo em uso: o escolhido ou, se ele não estiver disponível agora, o parente parado dele */
function current(): CursorStyle {
  if (available().includes(chosen)) return chosen;
  return chosen === 'retro' ? 'retroPlain' : 'native';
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
