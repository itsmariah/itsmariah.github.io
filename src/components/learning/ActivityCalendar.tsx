import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { format, useI18n } from '../../i18n/I18nProvider';
import { addDays, MAX_LEVEL, WEEKS, type Calendar, type CalendarDay } from '../../learning/calendar';
import { capitalizeFirst, formatDay, formatMonthShort } from './format';

interface ActivityCalendarProps {
  calendar: Calendar;
  selected: string | null;
  onSelect: (date: string) => void;
}

// Setas: esquerda/direita andam uma semana; cima/baixo, um dia (as linhas são os dias da semana)
const STEPS: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };

/**
 * Calendário estilo "contribuições" do GitHub, mas só com o registro manual de estudos.
 * Uma tabela (linhas = dias da semana, colunas = semanas) com um único botão no Tab
 * e navegação pelas setas; Home/End vão para o primeiro e o último dia.
 */
export function ActivityCalendar({ calendar, selected, onSelect }: ActivityCalendarProps) {
  const { t, lang } = useI18n();
  const a = t.learning.activity;
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [focused, setFocused] = useState(selected ?? calendar.end);
  const [hover, setHover] = useState<{ day: CalendarDay; x: number; y: number } | null>(null);

  useEffect(() => { if (selected) setFocused(selected); }, [selected]);

  // No celular o calendário rola na horizontal: começa mostrando as semanas mais recentes
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const dayLabel = (day: CalendarDay) => {
    const date = formatDay(day.date, lang);
    if (day.count === 0) return format(a.day.none, { date });
    return day.count === 1 ? format(a.day.one, { date }) : format(a.day.other, { count: day.count, date });
  };

  // Colunas que cada mês ocupa no cabeçalho
  const monthSpans = useMemo(() => {
    const spans: { key: string; label: string; span: number }[] = [];
    const first = calendar.months[0]?.week ?? WEEKS;
    if (first > 0) spans.push({ key: 'lead', label: '', span: first });
    calendar.months.forEach((mark, i) => {
      const next = calendar.months[i + 1]?.week ?? WEEKS;
      spans.push({ key: `${mark.year}-${mark.month}`, label: formatMonthShort(mark.month, lang), span: next - mark.week });
    });
    return spans;
  }, [calendar.months, lang]);

  const weekdayNames = useMemo(
    () => Array.from({ length: 7 }, (_, d) => capitalizeFirst(
      new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-US', { weekday: 'short', timeZone: 'UTC' })
        .format(new Date(Date.UTC(2026, 10, 1 + d))) // 1º/11/2026 foi um domingo
        .replace('.', ''))),
    [lang],
  );

  const focusDate = (date: string) => {
    setFocused(date);
    tableRef.current?.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    let next: string | null = null;
    if (event.key in STEPS) next = addDays(focused, STEPS[event.key]);
    else if (event.key === 'Home') next = calendar.start;
    else if (event.key === 'End') next = calendar.end;
    if (!next) return;
    event.preventDefault();
    if (next < calendar.start || next > calendar.end) return;
    focusDate(next);
  };

  const showHover = (day: CalendarDay, target: HTMLElement) => {
    setHover({ day, x: target.offsetLeft + target.offsetWidth / 2, y: target.offsetTop });
  };

  return (
    <div className="lj-calendar">
      <div className="lj-calendar-scroll" ref={scrollRef}>
        <div className="lj-calendar-inner" onMouseLeave={() => setHover(null)}>
          <table className="lj-calendar-grid" role="grid" aria-label={a.calendarLabel} ref={tableRef} onKeyDown={onKeyDown}>
            <thead aria-hidden="true">
              <tr>
                <td />
                {monthSpans.map((m) => <td key={m.key} colSpan={m.span} className="lj-calendar-month">{m.label}</td>)}
              </tr>
            </thead>
            <tbody>
              {weekdayNames.map((name, d) => (
                <tr key={name}>
                  {/* Como no GitHub, só seg, qua e sex aparecem; o nome completo do dia vai no botão */}
                  <td className="lj-calendar-weekday" aria-hidden="true">{d % 2 === 1 ? name : ''}</td>
                  {calendar.weeks.map((week, w) => {
                    const day = week[d];
                    if (!day) return <td key={w} />;
                    const isSelected = day.date === selected;
                    return (
                      <td key={w} role="gridcell" aria-selected={isSelected}>
                        <button
                          type="button"
                          className={`lj-cell${isSelected ? ' is-selected' : ''}`}
                          data-level={day.level}
                          data-date={day.date}
                          tabIndex={day.date === focused ? 0 : -1}
                          aria-label={dayLabel(day)}
                          onClick={() => { setFocused(day.date); onSelect(day.date); }}
                          onFocus={(e) => { setFocused(day.date); showHover(day, e.currentTarget); }}
                          onBlur={() => setHover(null)}
                          onMouseEnter={(e) => showHover(day, e.currentTarget)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {hover && (
            <span className="lj-tooltip" style={{ left: hover.x, top: hover.y }} aria-hidden="true">
              {dayLabel(hover.day)}
            </span>
          )}
        </div>
      </div>

      <div className="lj-legend" aria-hidden="true">
        <span>{a.less}</span>
        {Array.from({ length: MAX_LEVEL + 1 }, (_, level) => <span key={level} className="lj-cell" data-level={level} />)}
        <span>{a.more}</span>
      </div>
    </div>
  );
}
