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
    // Sem cursor, sem botão para trocar o estilo
    await expect(page.locator('.cursor-toggle')).toBeHidden();
  });

  test('o botão da navbar alterna anel → retrô com rastro → retrô sem rastro → sistema e guarda a escolha', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'só existe com mouse');
    await page.goto('/');
    const toggle = page.locator('.cursor-toggle');
    await expect(toggle).toHaveAccessibleName('Estilo do cursor: Anel. Clique para trocar');

    // Retrô: seta em pixel art como cursor nativo, mão sobre links e rastro ao mover
    await toggle.click();
    await expect(page.getByText('Cursor: Retrô com rastro')).toBeVisible();
    await expect(toggle).toHaveAccessibleName('Estilo do cursor: Retrô com rastro. Clique para trocar');
    await expect(html(page)).toHaveClass(/has-retro-cursor/);
    await expect(html(page)).not.toHaveClass(/has-custom-cursor/);
    await expect(page.locator('body')).toHaveCSS('cursor', /url\("data:image\/svg\+xml/);
    await expect(toggle).toHaveCSS('cursor', /url\(.*\) 11 0, pointer/);
    for (let i = 0; i < 12; i++) await page.mouse.move(200 + i * 25, 400);
    await expect(page.locator('.retro-trail')).toHaveCount(6);

    // Retrô sem rastro: mesma seta, nenhum fantasma
    await toggle.click();
    await expect(toggle).toHaveAccessibleName('Estilo do cursor: Retrô sem rastro. Clique para trocar');
    await expect(html(page)).toHaveClass(/has-retro-cursor/);
    await expect(page.locator('.retro-trail')).toHaveCount(0);
    for (let i = 0; i < 6; i++) await page.mouse.move(400 + i * 25, 420);
    await expect(page.locator('.retro-trail')).toHaveCount(0);

    // Sistema: nada customizado
    await toggle.click();
    await expect(toggle).toHaveAccessibleName('Estilo do cursor: Padrão do sistema. Clique para trocar');
    await expect(html(page)).not.toHaveClass(/has-retro-cursor|has-custom-cursor/);
    await expect(page.locator('.retro-trail')).toHaveCount(0);
    await page.mouse.move(300, 300);
    await expect(ring(page)).toHaveAttribute('data-state', 'hidden');

    // A escolha fica salva
    await page.reload();
    await expect(page.locator('.cursor-toggle')).toHaveAccessibleName('Estilo do cursor: Padrão do sistema. Clique para trocar');

    // E o ciclo volta ao anel
    await page.locator('.cursor-toggle').click();
    await page.mouse.move(320, 320);
    await expect(html(page)).toHaveClass(/has-custom-cursor/);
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

    test('o botão alterna só entre retrô sem rastro e sistema', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'só existe com mouse');
      await page.goto('/');
      const toggle = page.locator('.cursor-toggle');
      await expect(toggle).toHaveAccessibleName('Estilo do cursor: Padrão do sistema. Clique para trocar');
      await toggle.click();
      await expect(toggle).toHaveAccessibleName('Estilo do cursor: Retrô sem rastro. Clique para trocar');
      await expect(html(page)).toHaveClass(/has-retro-cursor/);
      await page.mouse.move(300, 300);
      await page.mouse.move(400, 400);
      await expect(page.locator('.retro-trail')).toHaveCount(0);
      await toggle.click();
      await expect(toggle).toHaveAccessibleName('Estilo do cursor: Padrão do sistema. Clique para trocar');
    });

    test('quem tinha o retrô com rastro salvo fica com o retrô sem rastro', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'só existe com mouse');
      await page.addInitScript(() => localStorage.setItem('portfolio-cursor', 'retro'));
      await page.goto('/');
      await expect(page.locator('.cursor-toggle')).toHaveAccessibleName('Estilo do cursor: Retrô sem rastro. Clique para trocar');
      await expect(html(page)).toHaveClass(/has-retro-cursor/);
      await page.mouse.move(300, 300);
      await page.mouse.move(400, 400);
      await expect(page.locator('.retro-trail')).toHaveCount(0);
    });
  });
});
