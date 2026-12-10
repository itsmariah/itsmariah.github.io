import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

// Movimento reduzido: as animações de entrada (opacidade, desfoque) não confundem a checagem de contraste
test.use({ reducedMotion: 'reduce' });

/** Roda o axe com as regras WCAG 2.1 A e AA e falha listando cada problema encontrado */
async function expectNoViolations(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  const summary = violations.map((v) => {
    const nodes = v.nodes.map((n) => `${n.target.join(' ')}\n    ${n.failureSummary?.replace(/\n/g, '\n    ')}`);
    return `${v.id} (${v.impact}): ${v.help}\n  ${nodes.join('\n  ')}`;
  });
  expect(summary, summary.join('\n\n')).toEqual([]);
}

test.describe('acessibilidade (axe)', () => {
  for (const theme of ['dark', 'light'] as const) {
    test(`página inicial, tema ${theme === 'dark' ? 'escuro' : 'claro'}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      // Rola até o fim para todas as seções aparecerem (algumas surgem ao entrar na tela)
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.evaluate(() => window.scrollTo(0, 0));
      await expectNoViolations(page);
    });
  }

  test('resumo do projeto', async ({ page }) => {
    await page.goto('/#projeto/geldtrack');
    await expect(page.locator('.modal[role="dialog"]')).toBeVisible();
    await expect(page.locator('.modal')).toHaveCSS('opacity', '1');
    await expectNoViolations(page, '.modal-root');
  });

  test('estudo de caso', async ({ page }) => {
    await page.goto('/#projeto/skillupdev/estudo');
    await expect(page.locator('.case[role="dialog"]')).toBeVisible();
    // O conteúdo entra com fade: no meio dele o texto ainda está translúcido e o contraste sai errado
    await expect(page.locator('.case')).toHaveCSS('opacity', '1');
    await expect(page.locator('.case-content')).toHaveCSS('opacity', '1');
    await expectNoViolations(page, '.case');
  });
});
