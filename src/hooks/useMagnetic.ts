import type { PointerEvent } from 'react';
import { useReducedMotion, useSpring } from 'motion/react';

const SPRING = { stiffness: 220, damping: 15, mass: 0.4 };

/**
 * Efeito "magnético": o elemento é puxado na direção do cursor enquanto o mouse passa por cima
 * e volta com mola ao sair. Espalhe o retorno num elemento `m.*` (style + handlers).
 */
export function useMagnetic(strength = 0.3) {
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);
  const reduceMotion = useReducedMotion();

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (reduceMotion || e.pointerType !== 'mouse') return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (left + width / 2)) * strength);
    y.set((e.clientY - (top + height / 2)) * strength);
  };

  const onPointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  return { style: { x, y }, onPointerMove, onPointerLeave };
}
