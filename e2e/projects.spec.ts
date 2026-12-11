import { test, expect } from './fixtures';

// O resumo (modal) e o estudo de caso são dois diálogos com o mesmo nome (o do projeto): a classe diferencia
const summary = (page: import('@playwright/test').Page) => page.locator('.modal[role="dialog"]');
const caseStudy = (page: import('@playwright/test').Page) => page.locator('.case[role="dialog"]');

test.describe('projetos', () => {
  test('card → resumo → estudo de caso → voltar → fechar', async ({ page }) => {
    await page.goto('/');
    const opener = page.getByRole('button', { name: 'Ver detalhes: SkillUp Dev' });
    await opener.click();

    await expect(summary(page)).toBeVisible();
    await expect(summary(page).getByRole('heading', { name: 'SkillUp Dev' })).toBeVisible();
    await expect(page).toHaveURL(/#projeto\/skillupdev$/);

    await summary(page).getByRole('button', { name: 'Ler estudo de caso' }).click();
    await expect(caseStudy(page)).toBeVisible();
    await expect(page).toHaveURL(/#projeto\/skillupdev\/estudo$/);
    await expect(page).toHaveTitle('SkillUp Dev — Estudo de caso | Maria Mariah');

    // O "voltar" do navegador desfaz uma camada por vez
    await page.goBack();
    await expect(caseStudy(page)).toBeHidden();
    await expect(summary(page)).toBeVisible();
    await expect(page).toHaveURL(/#projeto\/skillupdev$/);

    await page.keyboard.press('Escape');
    await expect(summary(page)).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
    await expect(opener).toBeFocused();
  });

  test('"Voltar ao resumo" e o X do estudo de caso', async ({ page }) => {
    await page.goto('/#projeto/geldtrack');
    await summary(page).getByRole('button', { name: 'Ler estudo de caso' }).click();

    await caseStudy(page).getByRole('button', { name: 'Voltar ao resumo' }).click();
    await expect(caseStudy(page)).toBeHidden();
    await expect(summary(page)).toBeVisible();

    await summary(page).getByRole('button', { name: 'Ler estudo de caso' }).click();
    await caseStudy(page).getByRole('button', { name: 'Fechar' }).click();
    await expect(caseStudy(page)).toBeHidden();
    await expect(summary(page)).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test('"Próximo estudo de caso" troca o estudo pela cortina, sem criar histórico', async ({ page }) => {
    await page.goto('/#projeto/skillupdev/estudo');
    await expect(caseStudy(page).getByRole('heading', { level: 1, name: 'SkillUp Dev' })).toBeVisible();

    await caseStudy(page).getByRole('button', { name: /Próximo estudo de caso/ }).click();
    await expect(caseStudy(page).getByRole('heading', { level: 1, name: 'GeldTrack' })).toBeVisible();
    await expect(page).toHaveURL(/#projeto\/geldtrack\/estudo$/);
    await expect(page.locator('.case-curtain')).toHaveCount(0);
    // O botão clicado sumiu com o conteúdo antigo: o foco vai para o diálogo, que anuncia o novo título
    await expect(caseStudy(page)).toBeFocused();

    // Esc volta ao resumo do projeto novo
    await page.keyboard.press('Escape');
    await expect(summary(page)).toBeVisible();
    await expect(summary(page).getByRole('heading', { name: 'GeldTrack' })).toBeVisible();
  });

  test('a página própria do estudo de caso tem a prévia dele e abre o estudo', async ({ page }) => {
    await page.goto('/projetos/papele/');

    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Papelê — Estudo de caso | Maria Mariah');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://itsmariah.github.io/og/papele.jpg');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://itsmariah.github.io/projetos/papele/');

    await expect(page).toHaveURL(/\/#projeto\/papele\/estudo$/);
    await expect(caseStudy(page)).toBeVisible();
    await expect(caseStudy(page).getByRole('heading', { level: 1 })).toContainText('Papelê');

    // A imagem de prévia existe de verdade
    const og = await page.request.get('/og/papele.jpg');
    expect(og.ok()).toBe(true);
    expect(og.headers()['content-type']).toContain('image/jpeg');
  });

  test('o link copiado do estudo de caso é o da página própria', async ({ page, context, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/#projeto/mistydoces/estudo');
    await caseStudy(page).getByRole('button', { name: 'Copiar link' }).click();

    await expect(page.getByText('Link do projeto copiado')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}/projetos/mistydoces/`);
  });

  test('link de um projeto que não existe não abre nada', async ({ page }) => {
    await page.goto('/#projeto/nao-existe');
    await expect(page.getByRole('heading', { name: 'Projetos', level: 2 })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
