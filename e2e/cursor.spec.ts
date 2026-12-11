import { test, expect } from './fixtures';

const ring = (page: import('@playwright/test').Page) => page.locator('.cursor-ring');
const html = (page: import('@playwright/test').Page) => page.locator('html');

test.describe('cursor customizado', () => {
  test('com mouse: segue o ponteiro e muda sobre links, projetos e campos de texto', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'só existe com mouse');
    await page.goto('/');

    // Antes do primeiro movimento, o cursor nativo continua
    await expect(html(page)).not.toHaveClass(/has-custom-cursor/);
    await page.mouse.move(300, 300);
    await expect(html(page)).toHaveClass(/has-custom-cursor/);
    await expect(ring(page)).toHaveAttribute('data-state', /default|link/);

    await page.getByRole('navigation').getByRole('link', { name: 'Projetos' }).first().hover();
    await expect(ring(page)).toHaveAttribute('data-state', 'link');

    // Card de projeto: o anel vira um círculo com o texto
    await page.locator('.card-open').first().hover();
    await expect(ring(page)).toHaveAttribute('data-state', 'label');
    await expect(ring(page).locator('.cursor-label')).toHaveText('Ver detalhes');

    // Campo de texto: o customizado some e o I-beam nativo volta
    await page.locator('#formMessage').hover();
    await expect(ring(page)).toHaveAttribute('data-state', 'hidden');
    await expect(page.locator('#formMessage')).toHaveCSS('cursor', 'auto');
  });

  test('sem mouse fino, o cursor customizado nem liga', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'celular', 'só no celular');
    await page.goto('/');
    await page.locator('.card-open').first().tap();
    await expect(html(page)).not.toHaveClass(/has-custom-cursor/);
    await expect(ring(page)).toHaveAttribute('data-state', 'hidden');
  });

  test.describe('com "reduzir movimento"', () => {
    test.use({ reducedMotion: 'reduce' });

    test('fica o cursor nativo', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'só existe com mouse');
      await page.goto('/');
      await page.mouse.move(300, 300);
      await page.mouse.move(320, 320);
      await expect(html(page)).not.toHaveClass(/has-custom-cursor/);
      await expect(ring(page)).toHaveAttribute('data-state', 'hidden');
    });
  });
});
