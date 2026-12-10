import { Fragment, useRef } from 'react';
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';

// Opacidade de uma palavra ainda "apagada"
const DIM = 0.2;

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [DIM, 1]);
  return <m.span style={{ opacity }}>{word}</m.span>;
}

/**
 * Parágrafo que "acende" palavra por palavra conforme a página rola: começa quando o topo
 * do parágrafo chega a 85% da tela e termina quando o fim dele passa do meio.
 * Leitores de tela recebem o texto inteiro de uma vez; com movimento reduzido, é texto comum.
 */
export function ScrollRevealText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.5'] });

  if (reduceMotion) return <p ref={ref} className={className}>{text}</p>;

  const words = text.split(' ');
  const step = 1 / words.length;

  return (
    <p ref={ref} className={className}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <Word word={word} progress={scrollYProgress} range={[i * step, (i + 1) * step]} />
          </Fragment>
        ))}
      </span>
    </p>
  );
}
