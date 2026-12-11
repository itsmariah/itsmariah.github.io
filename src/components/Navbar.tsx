import { useRef, useState } from 'react';
import { CircleDot, Menu, Moon, MousePointer2, Search, Sun, X } from 'lucide-react';
import { m } from 'motion/react';
import { format, useI18n, type Lang } from '../i18n/I18nProvider';
import { SECTIONS, sectionLabel } from '../data/sections';
import { useActiveSection } from '../hooks/useActiveSection';
import { useScrollFrame, useScrolledPast } from '../hooks/useScroll';
import { useTheme } from '../hooks/useTheme';
import { useCursorStyle, type CursorStyle } from '../hooks/useCursorStyle';
import { RETRO_ARROW } from '../effects/retroCursor';
import { useToast } from './Toast';
import { shortcutLabel } from './CommandPalette';

const LANGS: Lang[] = ['pt', 'en'];

export function Navbar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const cursor = useCursorStyle();
  const notify = useToast();
  const scrolled = useScrolledPast(24);
  const active = useActiveSection(SECTIONS);
  const [menuOpen, setMenuOpen] = useState(false);

  // Atualiza a barra direto no DOM para não re-renderizar a navbar a cada frame
  const progressRef = useRef<HTMLDivElement>(null);
  useScrollFrame((_, progress) => {
    progressRef.current?.style.setProperty('transform', `scaleX(${progress})`);
  });

  return (
    <nav className={`navbar${scrolled || menuOpen ? ' scrolled' : ''}`}>
      <div className="scroll-progress" ref={progressRef} aria-hidden="true" />
      <div className="container navbar-inner">
        <a href="#" className="logo">itsmariah<span aria-hidden="true">.</span></a>

        <ul className={`nav-links${menuOpen ? ' open' : ''}`} id="navLinks">
          {SECTIONS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={active === id ? 'active' : undefined}
                aria-current={active === id ? 'true' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {/* Pílula que desliza até a seção ativa */}
                {active === id && (
                  <m.span
                    layoutId="nav-indicator"
                    className="nav-indicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                {sectionLabel(t, id)}
              </a>
            </li>
          ))}
        </ul>

        <div className="navbar-actions">
          <button
            className="icon-btn palette-trigger"
            type="button"
            onClick={onOpenPalette}
            aria-haspopup="dialog"
            aria-keyshortcuts={shortcutLabel === '⌘K' ? 'Meta+K' : 'Control+K'}
          >
            <Search size={16} aria-hidden="true" />
            {/* O nome acessível inclui o atalho visível (WCAG 2.5.3: rótulo contém o texto visível) */}
            <span className="visually-hidden">{t.nav.commandPalette} </span>
            <kbd className="kbd">{shortcutLabel}</kbd>
          </button>

          {/* Só aparece com mouse (CSS): no toque não há cursor */}
          <button
            className="icon-btn cursor-toggle"
            type="button"
            onClick={() => notify(format(t.nav.cursorChanged, { name: t.nav.cursorNames[cursor.cycle()] }))}
            aria-label={format(t.nav.cursorStyle, { name: t.nav.cursorNames[cursor.style] })}
            title={t.nav.cursorNames[cursor.style]}
          >
            <CursorIcon style={cursor.style} />
          </button>

          <button className="icon-btn" type="button" onClick={(e) => toggle(e.currentTarget)} aria-label={t.nav.themeToggle}>
            {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
          </button>

          <div className="lang-toggle" role="group" aria-label={t.nav.language}>
            {LANGS.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            className="icon-btn hamburger"
            type="button"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={menuOpen}
            aria-controls="navLinks"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </nav>
  );
}

/** Ícone do estilo de cursor em uso: anel, a própria seta em pixel art ou a seta do sistema */
function CursorIcon({ style }: { style: CursorStyle }) {
  if (style === 'ring') return <CircleDot size={18} aria-hidden="true" />;
  if (style === 'retroPlain') return <img className="cursor-toggle-pixel" src={RETRO_ARROW} alt="" aria-hidden="true" />;
  if (style === 'retro') {
    // Com rastro: uma seta "fantasma" apagada atrás da principal
    return (
      <span className="cursor-toggle-trail" aria-hidden="true">
        <img className="cursor-toggle-pixel is-ghost" src={RETRO_ARROW} alt="" />
        <img className="cursor-toggle-pixel" src={RETRO_ARROW} alt="" />
      </span>
    );
  }
  return <MousePointer2 size={18} aria-hidden="true" />;
}
