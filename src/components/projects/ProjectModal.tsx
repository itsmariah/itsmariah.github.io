import { useRef } from 'react';
import { ArrowRight, ArrowUpRight, Check, Link2, X } from 'lucide-react';
import { m } from 'motion/react';
import { useI18n } from '../../i18n/I18nProvider';
import type { Project } from '../../data/projects';
import { useCopyText } from '../../hooks/useClipboard';
import { useModal } from '../../hooks/useModal';
import { projectUrl } from '../../hooks/useProjectRoute';
import { GitHubIcon } from '../Icons';
import { ProjectBadges, ProjectOrigin, ProjectStory, TagList } from './ProjectBadges';
import type { OriginRect } from './CaseStudy';
import { Gallery } from './ProjectGallery';
import { RepoActivity } from './RepoActivity';

interface ProjectModalProps {
  project: Project;
  onClose: () => void;
  /** Abre o estudo de caso (só nos projetos que têm um); recebe a caixa do modal, de onde a página se expande */
  onOpenCase?: (from: OriginRect) => void;
}

export function ProjectModal({ project, onClose, onOpenCase }: ProjectModalProps) {
  const { t, l } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const copyText = useCopyText();
  useModal(dialogRef, onClose);
  const titleId = `modal-title-${project.id}`;

  return (
    <div className="modal-root">
      <m.div
        className="modal-backdrop"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />
      <m.div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label={t.projects.close}>
          <X size={20} aria-hidden="true" />
        </button>

        <Gallery project={project} />

        <div className="modal-body">
          <div className="modal-main">
            <ProjectBadges project={project} showFeatured />
            <h2 id={titleId} className="modal-title">{project.name}</h2>
            <p className="modal-description">{l(project.description)}</p>
            <ProjectOrigin project={project} />

            {project.story && (
              <>
                <h3 className="modal-subtitle">{t.projects.story.title}</h3>
                <ProjectStory project={project} />
              </>
            )}

            <h3 className="modal-subtitle">{t.projects.highlights}</h3>
            <ul className="highlights">
              {project.highlights.map((h) => (
                <li key={h.pt}>
                  <Check size={16} aria-hidden="true" />
                  {l(h)}
                </li>
              ))}
            </ul>

            {/* O resumo é a leitura rápida; quem quiser o processo completo abre o estudo de caso */}
            {onOpenCase && (
              <div className="case-cta">
                <div>
                  <p className="case-cta-title">{t.projects.caseStudy.ctaTitle}</p>
                  <p className="case-cta-text">{t.projects.caseStudy.ctaText}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const rect = dialogRef.current?.getBoundingClientRect();
                    if (rect) onOpenCase(rect);
                  }}
                >
                  {t.projects.caseStudy.read}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <aside className="modal-aside">
            <h3 className="modal-subtitle">{t.projects.stack}</h3>
            <TagList tags={project.tags} />
            <RepoActivity repoUrl={project.repoUrl} />
            <div className="modal-actions">
              {project.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  {t.projects.viewLive}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              )}
              <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                <GitHubIcon size={18} />
                {t.projects.code}
              </a>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => copyText(projectUrl(project.id), t.projects.linkCopied)}
              >
                <Link2 size={18} aria-hidden="true" />
                {t.projects.copyLink}
              </button>
            </div>
          </aside>
        </div>
      </m.div>
    </div>
  );
}
