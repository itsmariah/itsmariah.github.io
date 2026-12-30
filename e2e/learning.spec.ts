import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { isoDaysAgo, mockAdminSupabase, mockPublicSupabase, SUPABASE_KEY } from './supabaseMock';

const section = (page: Page) => page.locator('#aprendizado');

async function openSection(page: Page) {
  await page.goto('/#aprendizado');
  await expect(section(page).getByRole('heading', { name: 'Atividade de estudo' })).toBeVisible();
}

test.describe('Learning Journey (site público)', () => {
  test('mostra calendário, números e retrospectiva a partir do banco', async ({ page }) => {
    await openSection(page);
    const s = section(page);
    await expect(s.getByText('Registro manual', { exact: true })).toBeVisible();
    await expect(s.getByRole('link', { name: /contribuições no github/i })).toHaveAttribute('href', 'https://github.com/itsmariah');
    await expect(s.getByRole('grid', { name: /últimos 12 meses/i })).toBeVisible();
    await expect(s.locator('.lj-stat').first()).toContainText('4');

    // Começa no dia mais recente; clicar em outro dia troca os detalhes
    await expect(s.getByText('Row Level Security no Supabase')).toBeVisible();
    await s.getByRole('button', { name: /^1 atividade em/ }).first().click();
    await expect(s.locator('.lj-day')).not.toContainText('Row Level Security no Supabase');

    await expect(s.getByRole('heading', { name: 'Novembro: dados de verdade' })).toBeVisible();
    await s.getByRole('navigation', { name: 'Retrospectivas anteriores' }).getByRole('button', { name: /outubro: python/i }).click();
    await expect(s.getByRole('heading', { name: 'Outubro: Python' })).toBeVisible();
  });

  test('Duolingo aparece à parte do registro manual, com ofensiva, idiomas e XP por dia', async ({ page }) => {
    await openSection(page);
    const duo = section(page).locator('.lj-duo');
    await expect(duo.getByRole('heading', { name: 'Duolingo' })).toBeVisible();
    await expect(duo.getByText('Automático')).toBeVisible();
    await expect(duo.getByText('205 dias')).toBeVisible();
    await expect(duo.getByText('Francês')).toBeVisible();
    await expect(duo.getByText(/^68 XP em/)).toBeAttached();
    await expect(duo.getByText(/^90 XP em/)).toBeAttached();
  });

  test('pede só colunas públicas, só retrospectivas publicadas e só com a chave pública', async ({ page }) => {
    // A fixture já registra o mock; este segundo registro (que vale por cima) anota as requisições
    const requests = await mockPublicSupabase(page);
    await openSection(page);
    const activities = requests.find((r) => r.url().includes('/learning_activities'))!;
    const recaps = requests.find((r) => r.url().includes('/monthly_recaps'))!;
    const select = new URL(activities.url()).searchParams.get('select') ?? '';
    expect(select).not.toContain('notes');
    expect(select).not.toContain('*');
    // Só os últimos 12 meses: de um domingo de ~1 ano atrás até hoje
    const [from, to] = new URL(activities.url()).searchParams.getAll('activity_date');
    expect(from).toMatch(/^gte\.\d{4}-\d{2}-\d{2}$/);
    expect(from.slice(4) <= isoDaysAgo(364)).toBe(true);
    expect(to).toBe(`lte.${isoDaysAgo(0)}`);
    expect(new URL(recaps.url()).searchParams.get('status')).toBe('eq.published');
    expect(requests.every((r) => r.method() === 'GET')).toBe(true);
    expect(activities.headers()['apikey']).toBe(SUPABASE_KEY);
  });

  test('atividade de estudo oculta no painel some do site; o resto continua', async ({ page }) => {
    await mockPublicSupabase(page, { showActivity: false });
    await page.goto('/#aprendizado');
    const s = section(page);
    await expect(s.getByRole('heading', { name: 'Duolingo' })).toBeVisible();
    await expect(s.getByRole('heading', { name: 'Novembro: dados de verdade' })).toBeVisible();
    await expect(s.getByRole('heading', { name: 'Atividade de estudo' })).toHaveCount(0);
    await expect(s.getByRole('grid')).toHaveCount(0);
  });

  test('calendário pelo teclado', async ({ page }) => {
    await openSection(page);
    const grid = section(page).getByRole('grid');
    const current = grid.locator('button[tabindex="0"]');
    await current.focus();
    await page.keyboard.press('ArrowUp');
    await expect(page.locator(':focus')).toHaveAttribute('data-date', isoDaysAgo(1));
    await page.keyboard.press('Enter');
    await expect(section(page).locator('.lj-day')).toContainText('Leitura sobre acessibilidade');
  });

  test('link do projeto na atividade abre o resumo do projeto', async ({ page }) => {
    await openSection(page);
    await section(page).locator('.lj-day').getByRole('link', { name: 'Projeto: MistyDoces' }).click();
    await expect(page.locator('.modal[role="dialog"]')).toBeVisible();
    await expect(page).toHaveURL(/#projeto\/mistydoces$/);
  });

  test('erro do banco mostra aviso e tentar de novo', async ({ page }) => {
    let fail = true;
    await page.route('https://lj.supabase.test/rest/v1/learning_activities**', (route) =>
      fail ? route.fulfill({ status: 500, json: { message: 'boom' } }) : route.fallback());
    await page.goto('/#aprendizado');
    await expect(section(page).getByText('Não foi possível carregar a jornada agora.')).toBeVisible();
    fail = false;
    await section(page).getByRole('button', { name: 'Tentar de novo' }).click();
    await expect(section(page).getByRole('heading', { name: 'Atividade de estudo' })).toBeVisible();
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`acessibilidade da seção (axe), tema ${theme === 'dark' ? 'escuro' : 'claro'}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await openSection(page);
      await expect(section(page).locator('.lj-content')).toHaveCSS('opacity', '1');
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .include('#aprendizado')
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
});

test.describe('painel /admin/', () => {
  test('fica fora dos buscadores', async ({ page }) => {
    await page.goto('/admin/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const robots = await (await page.request.get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /admin/');
  });

  test('senha errada não entra', async ({ page }) => {
    await mockAdminSupabase(page);
    await page.goto('/admin/');
    await page.getByLabel('E-mail').fill('eu@exemplo.com');
    await page.getByLabel('Senha', { exact: true }).fill('errada');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByText('E-mail ou senha incorretos.')).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(0);
  });

  test('login, registrar atividade e ver a confirmação', async ({ page }) => {
    const { writes } = await mockAdminSupabase(page);
    await page.goto('/admin/');
    await page.getByLabel('E-mail').fill('eu@exemplo.com');
    await page.getByLabel('Senha', { exact: true }).fill('senha-certa');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.getByRole('tab', { name: 'Atividades' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('nota privada')).toBeVisible();

    await page.getByRole('button', { name: 'Nova atividade' }).click();
    const form = page.getByRole('form', { name: 'Nova atividade' });
    await form.getByLabel('Título ou descrição').fill('Revisão de SQL');
    await form.getByLabel('Categoria').selectOption('programming');
    await form.getByLabel(/duração/i).fill('45');
    await form.getByRole('button', { name: 'Registrar atividade' }).click();

    await expect(page.getByText('Atividade registrada.')).toBeVisible();
    expect(writes).toEqual([{ method: 'POST', body: expect.objectContaining({ title: 'Revisão de SQL', category: 'programming', duration_minutes: 45 }) }]);
    await expect(page.getByText('Revisão de SQL')).toBeVisible();
  });

  test('oculta a atividade de estudo, e a escolha continua depois de recarregar', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { writes } = await mockAdminSupabase(page);
    await page.goto('/admin/');
    await page.getByLabel('E-mail').fill('eu@exemplo.com');
    await page.getByLabel('Senha', { exact: true }).fill('senha-certa');
    await page.getByRole('button', { name: 'Entrar' }).click();
    const box = page.getByRole('region', { name: /atividade de estudo no site/i });
    await box.getByRole('button', { name: 'Ocultar do site' }).click();
    await expect(box.getByText('Oculta', { exact: true })).toBeVisible();
    expect(writes).toEqual([{ method: 'PATCH', body: { show_activity: false } }]);
    await page.reload();
    await expect(box.getByRole('button', { name: 'Exibir no site' })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include('.admin-visibility').analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  test('acessibilidade do login (axe)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/admin/');
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
});
