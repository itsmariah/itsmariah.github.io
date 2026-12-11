import { useEffect, useState } from 'react';
import { About } from './components/About';
import { Backdrop } from './components/Backdrop';
import { BackToTop } from './components/BackToTop';
import { CommandPalette } from './components/CommandPalette';
import { Contact } from './components/Contact';
import { CustomCursor } from './components/CustomCursor';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { KonamiEasterEgg } from './components/KonamiEasterEgg';
import { LearningJourney } from './components/learning/LearningJourney';
import { Navbar } from './components/Navbar';
import { ProjectFilterProvider } from './components/projects/ProjectFilter';
import { Projects } from './components/projects/Projects';
import { Resume } from './components/Resume';
import { Skills } from './components/Skills';
import { ToastProvider } from './components/Toast';
import { projectIdFromHash } from './hooks/useProjectRoute';
import { useSpotlight } from './hooks/useSpotlight';
import { useI18n } from './i18n/I18nProvider';

export function App() {
  const { t } = useI18n();
  useSpotlight();
  const [paletteOpen, setPaletteOpen] = useState(false);

  // O conteúdo é montado depois do carregamento, então o navegador não acha a âncora
  // de links como /#projetos sozinho — rolamos até ela manualmente.
  // Link de projeto (#projeto/<id>): rola até Projetos, e a seção abre o modal.
  useEffect(() => {
    const id = projectIdFromHash() ? 'projetos' : decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <ToastProvider>
      <ProjectFilterProvider>
        <a href="#conteudo" className="skip-link">{t.a11y.skipToContent}</a>
        <Backdrop />
        <Navbar onOpenPalette={() => setPaletteOpen(true)} />
        <Hero />
        <main id="conteudo" tabIndex={-1}>
          <About />
          <Skills />
          <Projects />
          <Resume />
          <LearningJourney />
          <Contact />
        </main>
        <Footer />
        <BackToTop />
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        <KonamiEasterEgg />
        <CustomCursor />
      </ProjectFilterProvider>
    </ToastProvider>
  );
}
