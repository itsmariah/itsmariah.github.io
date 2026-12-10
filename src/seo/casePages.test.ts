import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { projects } from '../data/projects';
import { addToSitemap, renderCasePage } from './casePages';

const indexHtml = readFileSync('index.html', 'utf-8');
const geldtrack = projects.find((p) => p.id === 'geldtrack')!;
const meta = (html: string, attr: string) => html.match(new RegExp(`${attr}\\s+(?:content|href)="([^"]*)"`))?.[1];

describe('renderCasePage', () => {
  const page = renderCasePage(indexHtml, geldtrack);

  it('troca título, descrição e prévia pelas do estudo de caso', () => {
    expect(page).toContain('<title>GeldTrack — Estudo de caso | Maria Mariah</title>');
    expect(meta(page, 'property="og:title"')).toBe('GeldTrack — Estudo de caso | Maria Mariah');
    expect(meta(page, 'name="description"')).toBe(geldtrack.description.pt);
    expect(meta(page, 'property="og:url"')).toBe('https://itsmariah.github.io/projetos/geldtrack/');
    expect(meta(page, 'rel="canonical"')).toBe('https://itsmariah.github.io/projetos/geldtrack/');
    expect(meta(page, 'property="og:image"')).toBe('https://itsmariah.github.io/og/geldtrack.jpg');
    expect(meta(page, 'name="twitter:image"')).toBe('https://itsmariah.github.io/og/geldtrack.jpg');
  });

  it('abre o estudo de caso pelo hash antes do app carregar', () => {
    const redirect = page.indexOf("history.replaceState(null, '', '/#projeto/geldtrack/estudo')");
    expect(redirect).toBeGreaterThan(-1);
    expect(redirect).toBeLessThan(page.indexOf('<script type="module"'));
  });

  it('todo projeto com estudo de caso tem a imagem de prévia', () => {
    for (const project of projects.filter((p) => p.caseStudy)) {
      expect(() => readFileSync(`public/og/${project.id}.jpg`), project.id).not.toThrow();
    }
  });
});

describe('addToSitemap', () => {
  it('acrescenta as páginas antes do fim do urlset', () => {
    const xml = addToSitemap(readFileSync('public/sitemap.xml', 'utf-8'), ['/projetos/geldtrack/']);
    expect(xml).toMatch(/<loc>https:\/\/itsmariah\.github\.io\/projetos\/geldtrack\/<\/loc>\s*<\/url>\s*<\/urlset>/);
  });
});
