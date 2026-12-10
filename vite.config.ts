import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { projects } from './src/data/projects';
import { addToSitemap, casePagePath, renderCasePage } from './src/seo/casePages';

/** Gera /projetos/<id>/index.html para cada estudo de caso e os põe no sitemap (ver src/seo/casePages.ts) */
function casePages(): Plugin {
  let outDir = 'dist';
  return {
    name: 'case-pages',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const html = readFileSync(join(outDir, 'index.html'), 'utf-8');
      const withCase = projects.filter((p) => p.caseStudy);
      for (const project of withCase) {
        const dir = join(outDir, casePagePath(project.id));
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.html'), renderCasePage(html, project));
      }
      const sitemap = join(outDir, 'sitemap.xml');
      writeFileSync(sitemap, addToSitemap(readFileSync(sitemap, 'utf-8'), withCase.map((p) => casePagePath(p.id))));
    },
  };
}

// O repositório é itsmariah.github.io, servido na raiz do domínio
export default defineConfig({
  plugins: [react(), casePages()],
  base: '/',
  build: {
    rollupOptions: {
      // 404.html: o GitHub Pages serve essa página para qualquer caminho inexistente
      // admin/index.html: painel privado da Learning Journey (/admin/, noindex; ver docs/learning-journey.md)
      input: { main: 'index.html', notFound: '404.html', admin: 'admin/index.html' },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
