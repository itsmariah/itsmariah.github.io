/**
 * Métricas de visita com o GoatCounter (sem cookies, só números agregados).
 *
 * O script vem do index.html e conta sozinho a visita ao carregar a página, usando o
 * <link rel="canonical"> como caminho (por isso /projetos/<id>/ já sai certo). Daqui saem:
 * - as "páginas" que só existem no hash: o resumo (/projeto/<id>) e o estudo de caso (/projetos/<id>/);
 * - os eventos: cliques em links importantes (reconhecidos pelo endereço) e ações como copiar o e-mail.
 *
 * Painel: https://itsmariah.goatcounter.com. Para não contar as próprias visitas, abra
 * o site com #toggle-goatcounter no fim do endereço (vale por navegador).
 */
import { certificates } from '../data/certificates';
import { profile } from '../data/profile';
import { projects } from '../data/projects';
import { casePagePath } from '../seo/casePages';

interface CountVars {
  path: string;
  title?: string;
  event?: boolean;
}

declare global {
  interface Window {
    goatcounter?: { count?: (vars: CountVars) => void };
  }
}

// O script carrega com async: o que for contado antes dele chegar espera aqui
let pending: CountVars[] = [];

function send(vars: CountVars) {
  const count = window.goatcounter?.count;
  if (count) count(vars);
  else pending.push(vars);
}

function flush() {
  const count = window.goatcounter?.count;
  if (!count) return;
  const queued = pending;
  pending = [];
  queued.forEach((vars) => count(vars));
}

// Caminho que o próprio script contou ao carregar (o canonical): não conta de novo
let entryPath: string | null = null;

/** Conta uma "página" que só existe no hash (resumo ou estudo de caso). */
export function trackPageview(path: string, title: string) {
  if (path === entryPath) {
    entryPath = null;
    return;
  }
  send({ path, title });
}

/** Conta um evento (clique, cópia, envio). */
export function trackEvent(name: string, title: string) {
  send({ path: name, title, event: true });
}

export const summaryPath = (id: string) => `/projeto/${id}`;
export { casePagePath as casePath };

/** Evento de cada link que interessa, pelo href exato usado no site */
const LINK_EVENTS = new Map<string, { name: string; title: string }>([
  [profile.cvUrl.pt, { name: 'cv-download-pt', title: 'Currículo baixado (PT)' }],
  [profile.cvUrl.en, { name: 'cv-download-en', title: 'Currículo baixado (EN)' }],
  [profile.links.linkedin, { name: 'social-linkedin', title: 'LinkedIn' }],
  [profile.links.github, { name: 'social-github', title: 'GitHub' }],
  [profile.links.whatsapp, { name: 'social-whatsapp', title: 'WhatsApp' }],
  ...projects.flatMap((p) => [
    ...(p.liveUrl ? [[p.liveUrl, { name: `projeto-ao-vivo-${p.id}`, title: `${p.name}: ver ao vivo` }] as const] : []),
    [p.repoUrl, { name: `projeto-codigo-${p.id}`, title: `${p.name}: código` }] as const,
  ]),
  ...certificates.map((c) => [c.file, { name: `certificado-${c.id}`, title: `Certificado: ${c.name.pt}` }] as const),
]);

/** Evento de um link pelo href, ou null se o link não interessa */
export function eventForLink(href: string | null) {
  return (href && LINK_EVENTS.get(href)) || null;
}

function onClick(e: MouseEvent) {
  // Botão principal ou do meio (abrir em nova aba)
  if (e.button !== 0 && e.button !== 1) return;
  const link = (e.target as Element | null)?.closest?.('a[href]');
  const event = eventForLink(link?.getAttribute('href') ?? null);
  if (event) trackEvent(event.name, event.title);
}

/** Liga a contagem de cliques e a fila de espera do script. Chamar uma vez, no main.tsx. */
export function initAnalytics() {
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
  entryPath = canonical ? new URL(canonical).pathname : null;

  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);

  const script = document.querySelector('script[data-goatcounter]');
  if (window.goatcounter?.count) flush();
  else script?.addEventListener('load', flush);
}
