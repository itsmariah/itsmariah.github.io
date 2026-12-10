import { useI18n } from '../../i18n/I18nProvider';

/** Espaço reservado enquanto os dados chegam: mesma altura aproximada, sem pular a página */
export function JourneySkeleton() {
  const { t } = useI18n();
  return (
    <div className="lj-skeleton" role="status" aria-busy="true">
      <span className="visually-hidden">{t.learning.loading}</span>
      <div className="lj-skeleton-line" style={{ width: '38%' }} />
      <div className="lj-skeleton-stats">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="lj-skeleton-block" />)}
      </div>
      <div className="lj-skeleton-block lj-skeleton-calendar" />
      <div className="lj-skeleton-line" style={{ width: '26%' }} />
      <div className="lj-skeleton-block lj-skeleton-recap" />
    </div>
  );
}
