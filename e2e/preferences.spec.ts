import { test, expect } from './fixtures';

test.describe('tema e idioma', () => {
  test('o tema segue o sistema, alterna e fica salvo', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('button', { name: 'Alternar tema' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#fafafc');

    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
  });

  test('o idioma segue o navegador, troca e fica salvo', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', 'pt-BR');
    await expect(page.getByRole('heading', { name: 'Projetos', level: 2 })).toBeVisible();

    await page.getByRole('group', { name: 'Idioma' }).getByRole('button', { name: 'EN', exact: true }).click();
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Projects', level: 2 })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'EN', exact: true }))
      .toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Projects', level: 2 })).toBeVisible();
  });

  test.describe('navegador em inglês', () => {
    test.use({ locale: 'en-US' });

    test('abre em inglês', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByRole('heading', { name: 'Projects', level: 2 })).toBeVisible();
    });
  });
});
