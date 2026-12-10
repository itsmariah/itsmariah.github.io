import { defineConfig, devices } from '@playwright/test';
import { SUPABASE_KEY, SUPABASE_URL } from './e2e/supabaseMock';

const PORT = 4173;

/**
 * Testes de ponta a ponta (pasta e2e), rodando contra o build de produção servido pelo `vite preview`:
 * assim as páginas próprias dos estudos de caso (/projetos/<id>/), que só existem no build, também são testadas.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'pt-BR',
    colorScheme: 'dark',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // O build de teste fala com um Supabase de mentira (respondido em e2e/supabaseMock.ts)
    env: { VITE_SUPABASE_URL: SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY: SUPABASE_KEY },
    timeout: 120_000,
  },
});
