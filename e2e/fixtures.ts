import { test as base, expect } from '@playwright/test';

/**
 * `test` com a API do GitHub simulada: os cards buscam a data do último push de cada repositório,
 * e os testes não podem depender da rede nem do limite de requisições do GitHub.
 */
export const test = base.extend<{ githubApi: void }>({
  githubApi: [
    async ({ page }, use) => {
      await page.route('https://api.github.com/**', (route) =>
        route.fulfill({ json: { pushed_at: '2026-12-01T12:00:00Z' } }),
      );
      await use();
    },
    { auto: true },
  ],
});

export { expect };
