import type { Page, Request } from '@playwright/test';

/**
 * Supabase de mentira para os testes de ponta a ponta. O build de teste aponta para SUPABASE_URL
 * (ver playwright.config.ts) e todas as chamadas são respondidas aqui, sem rede.
 * A proteção de verdade (RLS) é testada em src/learning/migration.test.ts.
 */
export const SUPABASE_URL = 'https://lj.supabase.test';
export const SUPABASE_KEY = 'sb_publishable_e2e';

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDaysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const categories = [
  { slug: 'programming', label_pt: 'Programação', label_en: 'Programming', sort_order: 10 },
  { slug: 'language', label_pt: 'Idiomas', label_en: 'Language', sort_order: 20 },
  { slug: 'reading', label_pt: 'Leitura', label_en: 'Reading', sort_order: 60 },
];

const activity = (id: string, title: string, category: string, daysAgo: number, duration: number | null, extra = {}) => ({
  id, title, category, activity_date: isoDaysAgo(daysAgo), duration_minutes: duration, project_id: null, certificate_id: null, ...extra,
});

export const publicActivities = () => [
  activity('a1', 'Row Level Security no Supabase', 'programming', 0, 90, { project_id: 'mistydoces' }),
  activity('a2', 'Inglês: listening', 'language', 0, 30),
  activity('a3', 'Leitura sobre acessibilidade', 'reading', 1, 40, { certificate_id: 'python' }),
  activity('a4', 'Testes com Playwright', 'programming', 9, 60),
];

export const publishedRecaps = [
  {
    id: 'r2', year: 2026, month: 11, title: 'Novembro: dados de verdade', summary: 'O mês em que o portfólio ganhou banco de dados.',
    learned: '- Row Level Security\n- Migrações SQL', built: 'O painel da Learning Journey.', challenges: 'Testar permissões sem Docker.',
    next_goals: '- Escrever a primeira retrospectiva publicada', project_ids: ['mistydoces'], skill_names: ['React', 'Supabase'],
    status: 'published', published_at: '2026-12-01T12:00:00Z',
  },
  {
    id: 'r1', year: 2026, month: 10, title: 'Outubro: Python', summary: 'Jornada Python do começo ao fim.',
    learned: '', built: '', challenges: '', next_goals: '', project_ids: [], skill_names: ['Python'],
    status: 'published', published_at: '2026-11-01T12:00:00Z',
  },
];

export const duolingoSnapshots = () => [
  {
    snapshot_date: isoDaysAgo(0), username: 'itsM4riah', streak: 205, streak_start: '2026-06-22', total_xp: 37358, fetched_at: new Date().toISOString(),
    courses: [
      { id: 'DUOLINGO_FR_PT', title: 'French', language: 'fr', xp: 18014 },
      { id: 'DUOLINGO_EN_PT', title: 'English', language: 'en', xp: 11777 },
      { id: 'DUOLINGO_DE_PT', title: 'German', language: 'de', xp: 7567 },
    ],
  },
  { snapshot_date: isoDaysAgo(1), username: 'itsM4riah', streak: 204, streak_start: '2026-06-22', total_xp: 37290, fetched_at: new Date().toISOString(), courses: [] },
  { snapshot_date: isoDaysAgo(2), username: 'itsM4riah', streak: 203, streak_start: '2026-06-22', total_xp: 37200, fetched_at: new Date().toISOString(), courses: [] },
];

const table = (request: Request) => new URL(request.url()).pathname.replace('/rest/v1/', '');

/** Site público: responde às leituras da seção e anota o que foi pedido */
export async function mockPublicSupabase(page: Page, { showActivity = true } = {}) {
  const requests: Request[] = [];
  await page.route(`${SUPABASE_URL}/rest/v1/**`, (route) => {
    const request = route.request();
    requests.push(request);
    if (request.method() !== 'GET') return route.fulfill({ status: 401, json: { code: '42501', message: 'permission denied' } });
    const body = {
      journey_settings: [{ show_activity: showActivity }],
      activity_categories: categories, learning_activities: showActivity ? publicActivities() : [], monthly_recaps: publishedRecaps, duolingo_snapshots: duolingoSnapshots(),
    }[table(request)];
    return route.fulfill({ json: body ?? [] });
  });
  return requests;
}

const fakeJwt = (sub: string) => {
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.assinatura`;
};

/** Painel: login com senha "certa", conta admin e uma tabela de atividades em memória */
export async function mockAdminSupabase(page: Page) {
  const user = { id: 'u-admin', email: 'eu@exemplo.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
  const rows = [{ ...publicActivities()[0], notes: 'nota privada', created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z' }];
  const settings = { show_activity: true };
  const writes: { method: string; body: unknown }[] = [];

  await page.route(`${SUPABASE_URL}/auth/v1/**`, (route) => {
    const request = route.request();
    if (request.url().includes('/token')) {
      const { password } = request.postDataJSON() as { password: string };
      if (password !== 'senha-certa') {
        return route.fulfill({ status: 400, json: { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials', message: 'Invalid login credentials' } });
      }
      return route.fulfill({
        json: { access_token: fakeJwt(user.id), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresh', user },
      });
    }
    if (request.url().includes('/logout')) return route.fulfill({ status: 204 });
    if (request.url().includes('/user')) return route.fulfill({ json: user });
    return route.fulfill({ json: {} });
  });

  await page.route(`${SUPABASE_URL}/rest/v1/**`, (route) => {
    const request = route.request();
    const name = table(request);
    const single = (request.headers()['accept'] ?? '').includes('vnd.pgrst.object');
    if (name === 'admins') return route.fulfill({ json: single ? { user_id: user.id } : [{ user_id: user.id }] });
    if (name === 'activity_categories') return route.fulfill({ json: categories });
    if (name === 'journey_settings') {
      if (request.method() === 'PATCH') {
        const body = request.postDataJSON() as typeof settings;
        writes.push({ method: 'PATCH', body });
        Object.assign(settings, body);
      }
      return route.fulfill({ json: [settings] });
    }
    if (name === 'monthly_recaps') return route.fulfill({ json: [] });
    if (name === 'learning_activities') {
      if (request.method() === 'GET') return route.fulfill({ json: rows });
      const body = request.postDataJSON() as Record<string, unknown>;
      writes.push({ method: request.method(), body });
      const saved = { ...body, id: `a${rows.length + 10}`, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      rows.unshift(saved as (typeof rows)[number]);
      return route.fulfill({ status: 201, json: single ? saved : [saved] });
    }
    return route.fulfill({ json: [] });
  });

  return { writes };
}
