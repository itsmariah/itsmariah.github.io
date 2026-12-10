import { test, expect, goatcounterHits } from './fixtures';

const paths = async (page: import('@playwright/test').Page) => (await goatcounterHits(page)).map((h) => h.path);

test.describe('métricas (GoatCounter)', () => {
  test('conta a visita, o resumo e o estudo de caso como páginas', async ({ page }) => {
    await page.goto('/');
    await expect.poll(() => paths(page)).toEqual(['/']);

    await page.getByRole('button', { name: 'Ver detalhes: SkillUp Dev' }).click();
    await page.locator('.modal').getByRole('button', { name: 'Ler estudo de caso' }).click();
    await expect(page.locator('.case[role="dialog"]')).toBeVisible();

    await expect.poll(() => goatcounterHits(page)).toEqual([
      { path: '/', auto: true },
      { path: '/projeto/skillupdev', title: 'SkillUp Dev — Resumo' },
      { path: '/projetos/skillupdev/', title: 'SkillUp Dev — Estudo de caso' },
    ]);
  });

  test('a página própria do estudo de caso conta uma vez só', async ({ page }) => {
    await page.goto('/projetos/geldtrack/');
    await expect(page.locator('.case[role="dialog"]')).toBeVisible();
    await page.waitForTimeout(500);
    expect(await paths(page)).toEqual(['/projetos/geldtrack/']);
  });

  test('um link de resumo conta a visita e o resumo, mesmo antes do script carregar', async ({ page }) => {
    // Atrasa o script: a contagem do resumo, feita antes, tem que esperar na fila
    await page.route('**/gc.zgo.at/count.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.fallback();
    });
    await page.goto('/#projeto/papele');
    await expect.poll(() => paths(page)).toEqual(['/', '/projeto/papele']);
  });

  test('conta os cliques nos links importantes como eventos', async ({ page, context }) => {
    await page.goto('/#projeto/geldtrack');
    const modal = page.locator('.modal');
    await expect(modal).toBeVisible();

    // Links externos abrem em outra aba: só interessa o clique
    await context.route(/^https:\/\/(github\.com|geldtrack|www\.linkedin\.com)/, (route) => route.abort());
    await modal.getByRole('link', { name: 'Código' }).click();
    await page.keyboard.press('Escape');

    await page.getByRole('link', { name: 'Baixar CV' }).click();

    const events = async () => (await goatcounterHits(page)).filter((h) => h.event).map((h) => h.path);
    await expect.poll(events).toEqual(['projeto-codigo-geldtrack', 'cv-download-pt']);
  });
});
