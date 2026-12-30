import { useMemo, useState } from 'react';
import { ArrowUpRight, Flame } from 'lucide-react';
import { format, useI18n, type Lang } from '../../i18n/I18nProvider';
import { addDays } from '../../learning/calendar';
import { dailyXp, isStale } from '../../learning/duolingo';
import type { DuolingoSnapshot } from '../../learning/types';
import { capitalizeFirst, formatDay, plural } from './format';

const LOCALE: Record<Lang, string> = { pt: 'pt-BR', en: 'en-US' };

/** Nome do idioma no idioma do site ("fr" → "Francês" / "French"); cai no título do curso se não souber */
function languageName(code: string, fallback: string, lang: Lang) {
  try {
    return capitalizeFirst(new Intl.DisplayNames([LOCALE[lang]], { type: 'language' }).of(code) ?? fallback);
  } catch {
    return fallback;
  }
}

interface DuolingoOverviewProps {
  /** Da mais recente para a mais antiga */
  snapshots: DuolingoSnapshot[];
  today: string;
  /** O calendário do registro manual aparece acima? (muda a explicação da fonte) */
  besideActivity: boolean;
}

/** Bloco do Duolingo: dados automáticos, mostrados à parte do registro manual de estudos */
export function DuolingoOverview({ snapshots, today, besideActivity }: DuolingoOverviewProps) {
  const { t, lang } = useI18n();
  const d = t.learning.duolingo;
  const latest = snapshots[0];
  const days = useMemo(() => dailyXp(snapshots, today), [snapshots, today]);
  const [hover, setHover] = useState<number | null>(null);
  if (!latest) return null;

  const number = new Intl.NumberFormat(LOCALE[lang]);
  const maxCourseXp = latest.courses[0]?.xp ?? 0;
  const known = days.filter((day) => day.xp !== null);
  const maxDayXp = Math.max(1, ...known.map((day) => day.xp ?? 0));
  const firstKnown = known[0]?.date;
  const updated = new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(latest.fetched_at));
  const dayLabel = (i: number) => {
    const day = days[i];
    const date = formatDay(day.date, lang);
    return day.xp === null ? format(d.dayUnknown, { date }) : format(d.dayXp, { xp: number.format(day.xp), date });
  };

  return (
    <div className="lj-duo">
      <header className="lj-block-head">
        <div>
          <h3 className="lj-block-title">{d.title}</h3>
          <p className="lj-source">
            <span className="lj-source-badge is-auto">{d.source}</span>
            {besideActivity ? d.sourceNote : d.sourceNoteAlone}
          </p>
        </div>
        <a className="lj-github-link" href={`https://www.duolingo.com/profile/${encodeURIComponent(latest.username)}`} target="_blank" rel="noopener noreferrer">
          {d.profile}
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </header>

      <div className="lj-duo-grid">
        <dl className="lj-duo-stats">
          <div className="lj-stat">
            <dt>{d.streak}</dt>
            <dd>
              <span className="lj-duo-streak">
                <Flame size={26} aria-hidden="true" />
                {plural(t.learning.activity.stats.days, latest.streak)}
              </span>
              {latest.streak_start && <span className="lj-stat-note">{format(d.since, { date: formatDay(latest.streak_start, lang) })}</span>}
            </dd>
          </div>
          <div className="lj-stat">
            <dt>{d.totalXp}</dt>
            <dd>{number.format(latest.total_xp)}</dd>
          </div>
        </dl>

        <section className="lj-categories" aria-labelledby="lj-duo-languages">
          <h4 className="lj-small-title" id="lj-duo-languages">{d.languages}</h4>
          <ul>
            {latest.courses.map((course) => (
              <li key={course.id} className="lj-category">
                <span className="lj-category-name">{languageName(course.language, course.title, lang)}</span>
                <span className="lj-category-value">{number.format(course.xp)} XP</span>
                <span className="lj-category-bar" aria-hidden="true">
                  <span style={{ width: `${maxCourseXp ? (course.xp / maxCourseXp) * 100 : 0}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {known.length > 0 && (
        <section className="lj-duo-daily" aria-labelledby="lj-duo-daily-title">
          <h4 className="lj-small-title" id="lj-duo-daily-title">{d.dailyXp}</h4>
          <div className="lj-duo-bars-wrap" onMouseLeave={() => setHover(null)}>
            <ol className="lj-duo-bars" aria-label={d.dailyXpLabel}>
              {days.map((day, i) => (
                <li
                  key={day.date}
                  className={`lj-duo-bar${day.xp === null ? ' is-empty' : ''}`}
                  onMouseEnter={() => setHover(i)}
                >
                  <span className="visually-hidden">{dayLabel(i)}</span>
                  <span aria-hidden="true" style={{ height: day.xp === null ? undefined : `${Math.max((day.xp / maxDayXp) * 100, day.xp > 0 ? 4 : 0)}%` }} />
                </li>
              ))}
            </ol>
            {hover !== null && (
              // Perto das bordas, a dica se alinha pela borda para não sair da caixa
              <span
                className={`lj-tooltip lj-duo-tooltip${hover < 5 ? ' is-start' : hover >= days.length - 5 ? ' is-end' : ''}`}
                style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}
                aria-hidden="true"
              >
                {dayLabel(hover)}
              </span>
            )}
          </div>
          {firstKnown && firstKnown !== days[0].date && (
            <p className="lj-stat-note">{format(d.dailyXpNote, { date: formatDay(addDays(firstKnown, -1), lang) })}</p>
          )}
        </section>
      )}

      <p className="lj-duo-updated">
        {format(d.updated, { date: updated })}
        {isStale(latest) && <span className="lj-duo-stale"> {d.stale}</span>}
      </p>
    </div>
  );
}
