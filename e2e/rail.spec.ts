import { test, expect } from './fixtures';

const cards = (page: import('@playwright/test').Page) => page.locator('.rail-track > .project-card');

test.describe('faixa de outros projetos', () => {
  test('desktop: a rolagem vertical move a faixa para o lado', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'rolagem presa só com mouse e tela larga');
    await page.goto('/');
    const rail = page.locator('.rail-pinned.is-pinned');
    await expect(rail).toBeAttached();
    await expect(cards(page)).toHaveCount(5);

    // Entra no bloco preso e rola: o primeiro card anda para a esquerda
    // Um pouco antes de prender: imagens carregando acima podem mover o bloco alguns pixels
    const top = await rail.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await page.evaluate((y) => window.scrollTo({ top: y - 150, behavior: 'instant' }), top);
    const before = (await cards(page).first().boundingBox())!.x;
    const hint = page.locator('.rail-hint');
    await expect(hint).toHaveText('Continue rolando para ver mais projetos');
    await expect(hint).toHaveCSS('opacity', '1');

    await page.evaluate((y) => window.scrollTo({ top: y + 500, behavior: 'instant' }), top);
    await expect.poll(async () => (await cards(page).first().boundingBox())!.x).toBeLessThan(before - 100);
    // Com a faixa andando, a dica já cumpriu o papel e some
    await expect(hint).toHaveCSS('opacity', '0');
  });

  test('desktop: Tab até um card fora da vista rola até ele', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'rolagem presa só com mouse e tela larga');
    await page.goto('/');
    const last = cards(page).last();
    await last.locator('.card-open').focus();
    const width = page.viewportSize()!.width;
    await expect.poll(async () => {
      const box = (await last.boundingBox())!;
      return box.x >= 0 && box.x + box.width <= width;
    }).toBe(true);
  });

  test('os cards da faixa abrem o resumo e o filtro volta para a grade', async ({ page }) => {
    await page.goto('/');
    // Rolagem instantânea até a faixa: a suave do site moveria a faixa (presa) durante o clique
    await page.locator('.rail-track').evaluate((el) => {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 200, behavior: 'instant' });
    });
    await cards(page).first().locator('.card-open').click();
    await expect(page.locator('.modal[role="dialog"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal[role="dialog"]')).toBeHidden();

    await page.getByRole('group', { name: /filtr/i }).getByRole('button').nth(1).click();
    await expect(page.locator('.rail-track')).toHaveCount(0);
    await expect(page.locator('.projects-grid > .project-card').first()).toBeVisible();
  });

  test('celular: carrossel de arrastar', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'celular', 'só no celular');
    await page.goto('/');
    const track = page.locator('.rail-swipe .rail-track');
    await expect(track).toBeAttached();
    await expect(page.locator('.rail-hint')).toHaveText('Deslize para o lado para ver mais projetos');
    expect(await track.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  });

  test.describe('com "reduzir movimento"', () => {
    test.use({ reducedMotion: 'reduce' });

    test('desktop usa o carrossel, sem prender a rolagem', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'só no desktop');
      await page.goto('/');
      await expect(page.locator('.rail-swipe .rail-track')).toBeAttached();
      await expect(page.locator('.rail-pinned')).toHaveCount(0);
    });
  });
});
