import { useLayoutEffect, type RefObject } from 'react';
import { useReducedMotion } from 'motion/react';

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Faz o nome gigante do hero "encolher até a navbar" conforme a página rola:
 * ele sobe, diminui até o tamanho do logo e, ao chegar, dá lugar ao logo.
 *
 * - `nameRef`: o bloco do nome, que recebe o transform (origem no canto superior esquerdo).
 * - `anchorRef`: um ancestral sem transform (o <h1>), de onde vem a posição "original" do nome.
 *
 * O trajeto termina exatamente quando o conteúdo abaixo alcançaria o nome encolhido,
 * então os dois nunca se sobrepõem. Tudo é escrito direto no DOM, sem re-renderizar.
 * Sem efeito (logo sempre visível) com movimento reduzido ou quando o nome quebra em duas linhas.
 */
export function useNameDock(nameRef: RefObject<HTMLElement | null>, anchorRef: RefObject<HTMLElement | null>) {
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const name = nameRef.current;
    const anchor = anchorRef.current;
    const logo = document.querySelector<HTMLElement>('.navbar .logo');
    if (!name || !anchor || !logo) return;

    const reset = () => {
      name.style.transform = '';
      name.style.opacity = '';
      name.style.pointerEvents = '';
      logo.style.opacity = '';
    };

    let ticking = false;
    const update = () => {
      ticking = false;
      const nameStyle = getComputedStyle(name);
      const lineHeight = parseFloat(nameStyle.lineHeight) || parseFloat(nameStyle.fontSize);
      const height = name.offsetHeight;
      // Em duas linhas (celular estreito) o nome não "cabe" no lugar do logo: fica parado
      if (height > lineHeight * 1.5) return reset();

      const scale = parseFloat(getComputedStyle(logo).fontSize) / parseFloat(nameStyle.fontSize);
      const start = anchor.getBoundingClientRect(); // posição sem transform, já descontado o scroll
      const target = logo.getBoundingClientRect();
      // Centro vertical do nome encolhido alinhado ao centro do logo
      const targetTop = target.top + target.height / 2 - (height * scale) / 2;
      const startTop = start.top + window.scrollY; // topo do nome com a página no início

      // Distância de scroll em que o nome chega: o quanto ele encolhe + o quanto ele sobe
      const distance = height * (1 - scale) + (startTop - targetTop);
      const p = distance > 0 ? clamp01(window.scrollY / distance) : 1;

      const x = lerp(0, target.left - start.left, p);
      const y = lerp(startTop, targetTop, p) - start.top;
      const s = lerp(1, scale, p);
      name.style.transform = p === 0 ? '' : `translate3d(${x}px, ${y}px, 0) scale(${s})`;
      // Em movimento ele passa por cima da navbar: não pode roubar os cliques dela
      name.style.pointerEvents = p === 0 ? '' : 'none';

      // Troca de bastão no fim do trajeto: o nome some primeiro e só então o logo aparece,
      // para os dois textos (diferentes) não ficarem sobrepostos
      name.style.opacity = String(1 - clamp01((p - 0.72) / 0.2));
      logo.style.opacity = String(clamp01((p - 0.9) / 0.1));
    };

    if (reduceMotion) {
      reset();
      return;
    }

    const schedule = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    if (window.scrollY > 0) {
      // Página aberta já rolada: posiciona antes da primeira pintura para o nome não "pular"
      update();
    } else {
      // No topo o nome já está no lugar e o logo fica escondido: dá para medir no próximo frame,
      // sem forçar o layout da página inteira dentro do commit do React
      logo.style.opacity = '0';
      schedule();
    }
    // A fonte do nome pode chegar depois da primeira medida
    document.fonts?.ready.then(schedule, () => {});
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // A navbar muda de tamanho com uma transição ao rolar: remede quando ela termina
    const navbar = logo.closest('.navbar');
    navbar?.addEventListener('transitionend', schedule);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      navbar?.removeEventListener('transitionend', schedule);
      reset();
    };
  }, [nameRef, anchorRef, reduceMotion]);
}
