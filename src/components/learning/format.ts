import { format, type Lang } from '../../i18n/I18nProvider';
import type { ActivityCategory } from '../../learning/types';

const LOCALE: Record<Lang, string> = { pt: 'pt-BR', en: 'en-US' };

/** Só a primeira letra maiúscula ("quinta-feira, 10 de dezembro" → "Quinta-feira, 10 de dezembro").
 * text-transform: capitalize no CSS deixaria "De Dezembro De". */
export const capitalizeFirst = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** Data AAAA-MM-DD por extenso (em UTC, para o fuso não trocar o dia) */
export function formatDay(iso: string, lang: Lang, style: 'short' | 'long' = 'short') {
  const [y, m, d] = iso.split('-').map(Number);
  return capitalizeFirst(new Intl.DateTimeFormat(LOCALE[lang], {
    timeZone: 'UTC',
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
    ...(style === 'long' ? { weekday: 'long' as const } : {}),
  }).format(new Date(Date.UTC(y, m - 1, d))));
}

/** "novembro de 2026" / "November 2026" (`month` de 1 a 12) */
export function formatMonthYear(year: number, month: number, lang: Lang) {
  return capitalizeFirst(new Intl.DateTimeFormat(LOCALE[lang], { timeZone: 'UTC', month: 'long', year: 'numeric' })
    .format(new Date(Date.UTC(year, month - 1, 1))));
}

/** Nome curto do mês para o topo do calendário (`month` de 0 a 11) */
export function formatMonthShort(month: number, lang: Lang) {
  return capitalizeFirst(new Intl.DateTimeFormat(LOCALE[lang], { timeZone: 'UTC', month: 'short' })
    .format(new Date(Date.UTC(2026, month, 1)))
    .replace('.', ''));
}

/** Rótulo da categoria no idioma atual; categoria nova sem rótulo cai no próprio slug */
export function categoryLabel(categories: readonly ActivityCategory[], slug: string, lang: Lang) {
  const category = categories.find((c) => c.slug === slug);
  if (!category) return slug;
  return lang === 'pt' ? category.label_pt : category.label_en;
}

export function plural(forms: { one: string; other: string }, count: number) {
  return count === 1 ? forms.one : format(forms.other, { count });
}

export function formatHours(minutes: number, lang: Lang) {
  const hours = minutes / 60;
  return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: hours < 10 ? 1 : 0 }).format(hours);
}
