import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { pt, type Dictionary } from './pt';
import { en } from './en';

export type Lang = 'pt' | 'en';
/** Texto de conteúdo com versão em cada idioma */
export type Localized = Record<Lang, string>;

const STORAGE_KEY = 'portfolio-lang';
const DICTIONARIES: Record<Lang, Dictionary> = { pt, en };
const HTML_LANG: Record<Lang, string> = { pt: 'pt-BR', en: 'en' };

// Sem escolha salva, segue o idioma do navegador: português abre em PT, o resto em EN
// (mesma regra do script inline do index.html)
function initialLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'pt' || stored === 'en') return stored;
  } catch { /* storage bloqueado */ }
  return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dictionary;
  /** Escolhe a versão do idioma atual de um texto de conteúdo */
  l: (text: string | Localized) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

interface I18nProviderProps {
  children: ReactNode;
  /** Título da aba em cada idioma (padrão: o título do site) */
  pageTitle?: (t: Dictionary) => string;
}

const defaultTitle = (t: Dictionary) => t.meta.title;

export function I18nProvider({ children, pageTitle = defaultTitle }: I18nProviderProps) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage bloqueado */ }
  }, []);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = pageTitle(DICTIONARIES[lang]);
    // Buscadores renderizam a página no idioma deles (o Google, em inglês): a descrição acompanha o título.
    // Só a página principal tem essa meta (a 404 é noindex)
    document.querySelector('meta[name="description"]')?.setAttribute('content', DICTIONARIES[lang].hero.description);
  }, [lang, pageTitle]);

  const value = useMemo<I18nValue>(() => ({
    lang,
    setLang,
    t: DICTIONARIES[lang],
    l: (text) => (typeof text === 'string' ? text : text[lang]),
  }), [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n precisa estar dentro de <I18nProvider>');
  return ctx;
}

/** Substitui {chave} pelos valores informados */
export function format(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}
