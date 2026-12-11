/**
 * Cursor "retrô": seta e mãozinha em pixel art, no espírito dos sistemas dos anos 90, desenhadas
 * aqui pixel a pixel (# = contorno preto, . = preenchimento branco, espaço = transparente).
 * Viram SVGs em data URI usados no `cursor` do CSS, então são cursores nativos de verdade
 * (sem atraso). O rastro do ponteiro, opcional, são cópias da seta que seguem o mouse.
 */

const ARROW = [
  '#           ',
  '##          ',
  '#.#         ',
  '#..#        ',
  '#...#       ',
  '#....#      ',
  '#.....#     ',
  '#......#    ',
  '#.......#   ',
  '#........#  ',
  '#.........# ',
  '#......#####',
  '#...#..#    ',
  '#..# #..#   ',
  '#.#  #..#   ',
  '##    #..#  ',
  '#     #..#  ',
  '       #..# ',
  '        ##  ',
];

const HAND = [
  '     ##       ',
  '    #..#      ',
  '    #..#      ',
  '    #..#      ',
  '    #..##     ',
  '    #..#.##   ',
  '    #..#..### ',
  ' ## #..#..#..#',
  '#..##........#',
  '#...#........#',
  ' #...........#',
  '  #..........#',
  '  #..........#',
  '   #........# ',
  '   #........# ',
  '    #......#  ',
  '    #......#  ',
  '    ########  ',
];

// Cada pixel do desenho vira um quadrado de 1,5×1,5 na tela (nítido em telas de alta densidade)
const SCALE = 1.5;

function pixelSvg(rows: string[]) {
  const width = Math.max(...rows.map((row) => row.length));
  const rects: string[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === ' ') return;
      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${char === '#' ? '#000' : '#fff'}"/>`);
    });
  });
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width * SCALE)}" height="${Math.round(rows.length * SCALE)}" ` +
    `viewBox="0 0 ${width} ${rows.length}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const RETRO_ARROW = pixelSvg(ARROW);
export const RETRO_HAND = pixelSvg(HAND);

/** Valores do `cursor` no CSS: imagem, ponto ativo (ponta da seta / ponta do dedo) e reserva */
export const RETRO_CURSOR_VARS = {
  '--retro-arrow': `url("${RETRO_ARROW}") 0 0, auto`,
  '--retro-hand': `url("${RETRO_HAND}") ${Math.round(5.5 * SCALE)} 0, pointer`,
};

// Quantas cópias formam o rastro e de quantos quadros de atraso fica cada uma
const TRAIL_LENGTH = 6;
const TRAIL_SPACING = 3;

/**
 * Rastro do ponteiro: cópias da seta que seguem o mouse com atraso, cada vez mais apagadas.
 * Quando o mouse para, elas o alcançam e somem. Devolve a função que desliga o rastro.
 */
export function startPointerTrail(): () => void {
  const ghosts = Array.from({ length: TRAIL_LENGTH }, (_, i) => {
    const img = document.createElement('img');
    img.src = RETRO_ARROW;
    img.alt = '';
    img.className = 'retro-trail';
    img.setAttribute('aria-hidden', 'true');
    img.style.opacity = '0';
    img.dataset.index = String(i);
    document.body.appendChild(img);
    return img;
  });

  // Posições dos últimos quadros (a mais recente no fim)
  const history: { x: number; y: number }[] = [];
  let mouse: { x: number; y: number } | null = null;
  let frame = 0;

  const tick = () => {
    if (!mouse) return;
    history.push({ ...mouse });
    const max = TRAIL_LENGTH * TRAIL_SPACING + 1;
    if (history.length > max) history.shift();

    let moving = false;
    ghosts.forEach((ghost, i) => {
      const past = history[history.length - 1 - (i + 1) * TRAIL_SPACING];
      // Fantasma já em cima do ponteiro (mouse parado): some
      if (!past || (past.x === mouse!.x && past.y === mouse!.y)) {
        ghost.style.opacity = '0';
        return;
      }
      moving = true;
      ghost.style.transform = `translate3d(${past.x}px, ${past.y}px, 0)`;
      ghost.style.opacity = String(0.55 * (1 - i / TRAIL_LENGTH));
    });

    // Continua enquanto algum fantasma ainda não alcançou o ponteiro
    frame = moving || history.length < 2 ? requestAnimationFrame(tick) : 0;
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mouse = { x: e.clientX, y: e.clientY };
    frame ||= requestAnimationFrame(tick);
  };

  const hide = () => {
    mouse = null;
    history.length = 0;
    ghosts.forEach((ghost) => { ghost.style.opacity = '0'; });
  };
  const onLeave = (e: MouseEvent) => {
    if (!e.relatedTarget) hide();
  };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('mouseout', onLeave);
  window.addEventListener('blur', hide);

  return () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('mouseout', onLeave);
    window.removeEventListener('blur', hide);
    cancelAnimationFrame(frame);
    ghosts.forEach((ghost) => ghost.remove());
  };
}
