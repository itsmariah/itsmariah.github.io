import { useMemo, useState } from 'react';
import { ArrowUpRight, Clock, FileText, FolderOpen } from 'lucide-react';
import { format, useI18n } from '../../i18n/I18nProvider';
import { profile } from '../../data/profile';
import { buildCalendar, computeStats, countByDay } from '../../learning/calendar';
import { certificateById, projectById } from '../../learning/references';
import type { ActivityCategory, PublicActivity } from '../../learning/types';
import { ActivityCalendar } from './ActivityCalendar';
import { categoryLabel, formatDay, formatHours, plural } from './format';

interface ActivityOverviewProps {
  activities: PublicActivity[];
  categories: ActivityCategory[];
  today: string;
}

export function ActivityOverview({ activities, categories, today }: ActivityOverviewProps) {
  const { t, lang } = useI18n();
  const a = t.learning.activity;

  const calendar = useMemo(() => buildCalendar(today, countByDay(activities)), [activities, today]);
  const stats = useMemo(() => computeStats(activities, today), [activities, today]);
  // Começa no dia mais recente com registro, para o painel de detalhes já mostrar algo
  const [selected, setSelected] = useState<string | null>(() => activities[0]?.activity_date ?? null);
  const dayActivities = activities.filter((x) => x.activity_date === selected);
  const maxCount = stats.byCategory[0]?.count ?? 0;
  const days = (count: number) => plural(a.stats.days, count);

  return (
    <div className="lj-activity">
      <header className="lj-block-head">
        <div>
          <h3 className="lj-block-title">{a.title}</h3>
          <p className="lj-source">
            <span className="lj-source-badge">{a.source}</span>
            {a.sourceNote}
          </p>
        </div>
        {/* Fonte separada: as contribuições do GitHub ficam no GitHub, nunca somadas aqui */}
        <a className="lj-github-link" href={profile.links.github} target="_blank" rel="noopener noreferrer">
          {a.github}
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </header>

      {activities.length === 0 ? (
        <p className="lj-empty">{a.empty}</p>
      ) : (
        <>
          <dl className="lj-stats">
            <div className="lj-stat">
              <dt>{a.stats.total}</dt>
              <dd>{stats.total}</dd>
            </div>
            <div className="lj-stat">
              <dt>{a.stats.activeDays}</dt>
              <dd>{stats.activeDays}</dd>
            </div>
            <div className="lj-stat">
              <dt>{a.stats.hours}</dt>
              <dd>{formatHours(stats.totalMinutes, lang)}</dd>
            </div>
            <div className="lj-stat">
              <dt>{a.stats.streak}</dt>
              <dd>
                {days(stats.currentStreak)}
                <span className="lj-stat-note">{format(a.stats.longest, { value: days(stats.longestStreak) })}</span>
              </dd>
            </div>
          </dl>

          <ActivityCalendar calendar={calendar} selected={selected} onSelect={setSelected} />

          <div className="lj-activity-grid">
            <section className="lj-day" aria-live="polite" aria-label={selected ? formatDay(selected, lang, 'long') : a.hint}>
              {selected ? (
                <>
                  <h4 className="lj-day-title">{formatDay(selected, lang, 'long')}</h4>
                  {dayActivities.length === 0 ? (
                    <p className="lj-muted">{a.dayEmpty}</p>
                  ) : (
                    <ul className="lj-day-list">
                      {dayActivities.map((activity) => <DayItem key={activity.id} activity={activity} categories={categories} />)}
                    </ul>
                  )}
                </>
              ) : (
                <p className="lj-muted">{a.hint}</p>
              )}
            </section>

            <section className="lj-categories" aria-labelledby="lj-categories-title">
              <h4 className="lj-small-title" id="lj-categories-title">{a.byCategory}</h4>
              <ul>
                {stats.byCategory.map((share) => {
                  const percent = Math.round((share.count / stats.total) * 100);
                  return (
                    <li key={share.category} className="lj-category">
                      <span className="lj-category-name">{categoryLabel(categories, share.category, lang)}</span>
                      <span className="lj-category-value">{format(a.share, { count: share.count, percent })}</span>
                      <span className="lj-category-bar" aria-hidden="true">
                        <span style={{ width: `${(share.count / maxCount) * 100}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function DayItem({ activity, categories }: { activity: PublicActivity; categories: ActivityCategory[] }) {
  const { t, l, lang } = useI18n();
  const a = t.learning.activity;
  const project = activity.project_id ? projectById.get(activity.project_id) : undefined;
  const certificate = activity.certificate_id ? certificateById.get(activity.certificate_id) : undefined;

  return (
    <li className="lj-day-item">
      <span className="lj-day-category">{categoryLabel(categories, activity.category, lang)}</span>
      <span className="lj-day-name">{activity.title}</span>
      <span className="lj-day-meta">
        {activity.duration_minutes !== null && (
          <span><Clock size={13} aria-hidden="true" />{format(a.minutes, { count: activity.duration_minutes })}</span>
        )}
        {project && (
          <a href={`#projeto/${project.id}`} aria-label={`${a.project}: ${project.name}`}>
            <FolderOpen size={13} aria-hidden="true" />
            {project.name}
          </a>
        )}
        {certificate && (
          <a href={certificate.file} target="_blank" rel="noopener noreferrer" aria-label={`${a.course}: ${l(certificate.name)} (PDF)`}>
            <FileText size={13} aria-hidden="true" />
            {l(certificate.name)}
          </a>
        )}
      </span>
    </li>
  );
}
