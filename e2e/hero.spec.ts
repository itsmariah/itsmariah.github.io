import { test, expect } from './fixtures';

const scrambled = (page: import('@playwright/test').Page) => page.locator('.hero-letter[data-glyph]');

test.describe('nome do hero', () => {
  test('decodifica na entrada e de novo ao passar o mouse ou tocar', async ({ page }, testInfo) => {
    await page.goto('/');

    // A entrada termina com todas as letras certas
    await expect(scrambled(page)).toHaveCount(0);
    await expect(page.locator('.hero-name')).toHaveText('Maria Mariah');
    // Leitores de tela leem só o texto oculto, nunca os caracteres aleatórios
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/^Maria Mariah — /);

    const name = page.locator('.hero-name');
    if (testInfo.project.name === 'celular') await name.click();
    else await name.hover();
    await expect(scrambled(page).first()).toBeAttached();
    await expect(scrambled(page)).toHaveCount(0);
    await expect(name).toHaveText('Maria Mariah');
  });

  test.describe('com "reduzir movimento"', () => {
    test.use({ reducedMotion: 'reduce' });

    test('o nome não embaralha', async ({ page }) => {
      await page.goto('/');
      await page.locator('.hero-name').click();
      await page.waitForTimeout(300);
      await expect(scrambled(page)).toHaveCount(0);
      await expect(page.locator('.hero-name')).toHaveText('Maria Mariah');
    });
  });
});
