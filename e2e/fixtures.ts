import { test as base, expect, type Page } from '@playwright/test';
import { mockPublicSupabase } from './supabaseMock';

/** O que o GoatCounter teria recebido: o count.js de verdade é trocado por este, que só anota */
const GOATCOUNTER_STUB = `
  window.goatcounter = window.goatcounter || {};
  window.__goatcounterHits = [];
  window.goatcounter.count = function (vars) { window.__goatcounterHits.push(vars || {}); };
  // Como o de verdade: conta a visita ao carregar, com o canonical como caminho
  var canonical = document.querySelector('link[rel="canonical"]');
  window.goatcounter.count({ path: canonical ? new URL(canonical.href).pathname : location.pathname, auto: true });
`;

export interface Hit {
  path: string;
  title?: string;
  event?: boolean;
  auto?: boolean;
}

/**
 * `test` sem rede de terceiros:
 * - a API do GitHub é simulada (os cards buscam a data do último push de cada repositório);
 * - o script do GoatCounter é trocado por um que só anota, para o CI não gerar visitas;
 * - o Supabase da Learning Journey é simulado (e2e/supabaseMock.ts).
 */
export const test = base.extend<{ thirdParty: void }>({
  thirdParty: [
    async ({ page }, use) => {
      await page.route('https://api.github.com/**', (route) =>
        route.fulfill({ json: { pushed_at: '2026-12-01T12:00:00Z' } }),
      );
      await page.route('**/gc.zgo.at/count.js', (route) =>
        route.fulfill({ contentType: 'text/javascript', body: GOATCOUNTER_STUB }),
      );
      await page.route('**/*.goatcounter.com/**', (route) => route.abort());
      await mockPublicSupabase(page);
      await use();
    },
    { auto: true },
  ],
});

/** Contagens enviadas ao GoatCounter até agora */
export const goatcounterHits = (page: Page) =>
  page.evaluate(() => (window as unknown as { __goatcounterHits?: Hit[] }).__goatcounterHits ?? []);

export { expect };
