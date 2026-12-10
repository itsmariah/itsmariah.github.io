import { useEffect, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { format, useI18n } from '../../i18n/I18nProvider';
import type { Project } from '../../data/projects';
import { EmptyCover, Frame } from './ProjectCover';

/** Galeria de imagens do projeto (modal e estudo de caso): setas, miniaturas e teclado. */
export function Gallery({ project }: { project: Project }) {
  const { t, l } = useI18n();
  const [index, setIndex] = useState(0);
  const { images } = project;
  const total = images.length;
  const go = (step: number) => setIndex((i) => (i + step + total) % total);

  // Setas do teclado trocam a imagem (Esc e Tab ficam com o useModal)
  useEffect(() => {
    if (total < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + total) % total);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % total);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [total]);

  if (total === 0) {
    return (
      <div className="gallery" style={{ '--project-accent': project.accent } as CSSProperties}>
        <div className="cover cover-modal"><EmptyCover project={project} /></div>
      </div>
    );
  }

  const image = images[index];

  return (
    <div className="gallery" style={{ '--project-accent': project.accent } as CSSProperties}>
      <div className="cover cover-modal">
        <Frame project={project}>
          <AnimatePresence initial={false} mode="popLayout">
            <m.img
              key={image.src}
              src={image.src}
              srcSet={image.srcSet}
              sizes="(max-width: 960px) 100vw, 900px"
              alt={`${project.name} — ${l(image.caption)}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            />
          </AnimatePresence>
        </Frame>

        {total > 1 && (
          <>
            <button type="button" className="gallery-nav is-prev" aria-label={t.slideshow.prev} onClick={() => go(-1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" className="gallery-nav is-next" aria-label={t.slideshow.next} onClick={() => go(1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="gallery-footer">
          <p className="gallery-caption" aria-live="polite">
            {l(image.caption)} <span>· {index + 1}/{total}</span>
          </p>
          <ul className="gallery-thumbs">
            {images.map((img, i) => (
              <li key={img.src}>
                <button
                  type="button"
                  className={`thumb${project.frame === 'app' ? ' is-portrait' : ''}`}
                  aria-label={format(t.slideshow.goTo, { n: i + 1, total })}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => setIndex(i)}
                >
                  <img src={img.thumb ?? img.src} alt="" loading="lazy" decoding="async" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
