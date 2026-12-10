/**
 * Páginas próprias dos estudos de caso, geradas no build (ver o plugin no vite.config.ts).
 *
 * O site é uma página só e o estudo de caso abre pelo hash (#projeto/<id>/estudo), que nunca chega
 * ao servidor: quem gera a prévia de um link (LinkedIn, WhatsApp) e o Google só enxergariam o
 * index.html genérico. Então cada estudo ganha um /projetos/<id>/index.html, cópia do index.html
 * com título, descrição e imagem de prévia próprios. Ao abrir no navegador, um script troca a URL
 * pelo hash antes do app carregar, e o app abre o estudo como sempre.
 */
import type { Project } from '../data/projects';

export const SITE_URL = 'https://itsmariah.github.io';

/** Caminho da página própria do estudo de caso */
export const casePagePath = (id: string) => `/projetos/${id}/`;

/** Imagem de prévia (1200x630), gerada por scripts/case-og-images.py */
export const caseOgImagePath = (id: string) => `/og/${id}.jpg`;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Troca o content (ou href) da tag que tem o atributo indicado; falha alto se a tag sumir do index.html */
function setTag(html: string, selector: string, attr: 'content' | 'href', value: string) {
  const pattern = new RegExp(`(<(?:meta|link)\\s+${selector}\\s+${attr}=")[^"]*(")`);
  if (!pattern.test(html)) throw new Error(`casePages: tag ${selector} não encontrada no index.html`);
  return html.replace(pattern, `$1${escapeHtml(value)}$2`);
}

/** Gera o HTML da página do estudo de caso a partir do index.html já construído. */
export function renderCasePage(html: string, project: Project) {
  const url = `${SITE_URL}${casePagePath(project.id)}`;
  const image = `${SITE_URL}${caseOgImagePath(project.id)}`;
  const title = `${project.name} — Estudo de caso | Maria Mariah`;
  const description = project.description.pt;
  const imageAlt = `Tela inicial do ${project.name}`;

  let page = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`);
  page = setTag(page, 'name="description"', 'content', description);
  page = setTag(page, 'property="og:type"', 'content', 'article');
  page = setTag(page, 'property="og:url"', 'content', url);
  page = setTag(page, 'property="og:title"', 'content', title);
  page = setTag(page, 'property="og:description"', 'content', description);
  page = setTag(page, 'property="og:image"', 'content', image);
  page = setTag(page, 'property="og:image:alt"', 'content', imageAlt);
  page = setTag(page, 'name="twitter:title"', 'content', title);
  page = setTag(page, 'name="twitter:description"', 'content', description);
  page = setTag(page, 'name="twitter:image"', 'content', image);
  page = setTag(page, 'name="twitter:image:alt"', 'content', imageAlt);
  page = setTag(page, 'rel="canonical"', 'href', url);

  // Antes de qualquer outro script: o app lê o hash ao carregar e já abre o estudo de caso
  const redirect = `<script>history.replaceState(null, '', '/#projeto/${project.id}/estudo');</script>`;
  return page.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n  ${redirect}`);
}

/** Acrescenta as páginas dos estudos de caso ao sitemap.xml */
export function addToSitemap(xml: string, paths: string[]) {
  const urls = paths.map((path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n  </url>\n`).join('');
  return xml.replace('</urlset>', `${urls}</urlset>`);
}
