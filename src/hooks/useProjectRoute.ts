import { useCallback, useEffect, useRef, useState } from 'react';
import { casePagePath } from '../seo/casePages';

const PREFIX = 'projeto/';
const CASE_SUFFIX = '/estudo';

export type ProjectView = 'summary' | 'case';

/** Projeto e camada (resumo no modal ou estudo de caso) lidos do hash da URL, ou null. */
function routeFromHash(): { id: string; view: ProjectView } | null {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (!hash.startsWith(PREFIX)) return null;
  const rest = hash.slice(PREFIX.length);
  return rest.endsWith(CASE_SUFFIX)
    ? { id: rest.slice(0, -CASE_SUFFIX.length), view: 'case' }
    : { id: rest, view: 'summary' };
}

/** id do projeto no hash da URL (#projeto/<id> ou #projeto/<id>/estudo), ou null. */
export function projectIdFromHash() {
  return routeFromHash()?.id ?? null;
}

const hashFor = (id: string, view: ProjectView) => `#${PREFIX}${id}${view === 'case' ? CASE_SUFFIX : ''}`;

/**
 * Link compartilhável que abre o projeto direto no resumo (ou no estudo de caso).
 * O do estudo de caso aponta para a página própria dele, que tem a prévia certa ao ser compartilhada.
 */
export function projectUrl(id: string, view: ProjectView = 'summary') {
  const { origin, pathname } = window.location;
  if (view === 'case') return `${origin}${casePagePath(id)}`;
  return `${origin}${pathname}${hashFor(id, view)}`;
}

/**
 * Projeto aberto, guardado no hash da URL: o link pode ser compartilhado e o "voltar" do navegador
 * desfaz uma camada por vez (estudo de caso → resumo → página).
 */
export function useProjectRoute(validIds: ReadonlySet<string>) {
  const read = useCallback(() => {
    const route = routeFromHash();
    return route && validIds.has(route.id) ? route : null;
  }, [validIds]);

  const [route, setRoute] = useState(read);
  // Quantas entradas do histórico foram criadas aqui: fechar tudo = voltar esse tanto
  const depthRef = useRef(0);
  // Projeto cujo resumo está logo abaixo do estudo de caso no histórico
  const summaryBelowRef = useRef<string | null>(null);
  // "Fechar tudo" em andamento: o history.go dele ainda não terminou
  const closingRef = useRef(false);

  // Voltar/avançar no navegador ou editar o hash à mão
  useEffect(() => {
    const sync = () => {
      if (closingRef.current) {
        closingRef.current = false;
        // Quem chegou por um link de projeto e navegou entre as camadas volta até a entrada
        // do próprio link, que ainda tem o hash: tira o hash no lugar, como no fechar sem histórico
        if (routeFromHash()) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
          depthRef.current = 0;
          setRoute(null);
          return;
        }
      }
      const next = read();
      if (!next) depthRef.current = 0;
      else if (next.view === 'summary') depthRef.current = Math.min(depthRef.current, 1);
      setRoute(next);
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [read]);

  /** Abre o resumo do projeto (modal). */
  const open = useCallback((id: string) => {
    history.pushState(null, '', hashFor(id, 'summary'));
    depthRef.current = 1;
    setRoute({ id, view: 'summary' });
  }, []);

  /** Do resumo para o estudo de caso do mesmo projeto. */
  const openCase = useCallback((id: string) => {
    history.pushState(null, '', hashFor(id, 'case'));
    depthRef.current += 1;
    summaryBelowRef.current = id;
    setRoute({ id, view: 'case' });
  }, []);

  /** Troca o estudo de caso aberto sem criar entrada no histórico. */
  const switchTo = useCallback((id: string) => {
    history.replaceState(null, '', hashFor(id, 'case'));
    setRoute({ id, view: 'case' });
  }, []);

  /** Do estudo de caso de volta ao resumo do projeto que está aberto. */
  const backToSummary = useCallback(() => {
    const id = routeFromHash()?.id;
    if (!id) return;
    if (depthRef.current >= 2 && summaryBelowRef.current === id) {
      // O resumo deste projeto está logo abaixo no histórico: o popstate atualiza a rota
      history.back();
    } else {
      // Chegou por link direto ou trocou de projeto pelo "próximo": troca a camada no lugar
      history.replaceState(null, '', hashFor(id, 'summary'));
      setRoute({ id, view: 'summary' });
    }
  }, []);

  /** Fecha tudo e volta para a página. */
  const close = useCallback(() => {
    const depth = depthRef.current;
    depthRef.current = 0;
    if (depth > 0) {
      // O popstate resultante limpa a rota
      closingRef.current = true;
      history.go(-depth);
    } else {
      // Chegou por um link compartilhado: só tira o hash, sem sair do site
      history.replaceState(null, '', window.location.pathname + window.location.search);
      setRoute(null);
    }
  }, []);

  return {
    openId: route?.id ?? null,
    view: route?.view ?? null,
    open,
    openCase,
    switchTo,
    backToSummary,
    close,
  };
}
