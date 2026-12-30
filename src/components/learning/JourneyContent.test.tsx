import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import type { JourneyData } from '../../learning/publicApi';
import { todayIso } from '../../learning/validation';
import { addDays } from '../../learning/calendar';
import JourneyContent from './JourneyContent';

vi.mock('../../learning/supabase', () => ({ isSupabaseConfigured: true }));
const fetchJourney = vi.fn<(today: string) => Promise<JourneyData>>();
vi.mock('../../learning/publicApi', () => ({ fetchJourney: (today: string) => fetchJourney(today) }));

const today = todayIso();
const yesterday = addDays(today, -1);

const categories = [
  { slug: 'programming', label_pt: 'Programação', label_en: 'Programming', sort_order: 10 },
  { slug: 'language', label_pt: 'Idiomas', label_en: 'Language', sort_order: 20 },
];

const data: JourneyData = {
  showActivity: true,
  categories,
  activities: [
    { id: 'a1', title: 'Estudei RLS', category: 'programming', activity_date: today, duration_minutes: 90, project_id: 'mistydoces', certificate_id: null },
    { id: 'a2', title: 'Inglês no app', category: 'language', activity_date: today, duration_minutes: 30, project_id: null, certificate_id: null },
    { id: 'a3', title: 'Leitura de docs', category: 'programming', activity_date: yesterday, duration_minutes: null, project_id: null, certificate_id: 'python' },
  ],
  recaps: [
    {
      id: 'r2', year: 2026, month: 11, title: 'Novembro: banco de dados', summary: 'Um mês de Supabase.',
      learned: '- RLS\n- Triggers', built: 'O painel.', challenges: '', next_goals: 'Testes de ponta a ponta.',
      project_ids: ['mistydoces', 'removido'], skill_names: ['React', 'COBOL'], status: 'published', published_at: '2026-12-01T00:00:00Z',
    },
    {
      id: 'r1', year: 2026, month: 10, title: 'Outubro: Python', summary: 'Jornada Python.',
      learned: '', built: '', challenges: 'Tempo.', next_goals: '', project_ids: [], skill_names: [], status: 'published', published_at: '2026-11-01T00:00:00Z',
    },
  ],
  duolingo: [
    {
      snapshot_date: today, username: 'itsM4riah', streak: 205, streak_start: '2026-06-22', total_xp: 37358, fetched_at: new Date().toISOString(),
      courses: [
        { id: 'DUOLINGO_FR_PT', title: 'French', language: 'fr', xp: 18014 },
        { id: 'DUOLINGO_EN_PT', title: 'English', language: 'en', xp: 11777 },
      ],
    },
    { snapshot_date: yesterday, username: 'itsM4riah', streak: 204, streak_start: '2026-06-22', total_xp: 37300, fetched_at: new Date().toISOString(), courses: [] },
  ],
};

const renderContent = () => {
  localStorage.setItem('portfolio-lang', 'pt');
  return render(<I18nProvider><JourneyContent /></I18nProvider>);
};

beforeEach(() => fetchJourney.mockReset());

describe('JourneyContent', () => {
  it('mostra o carregamento e depois os dados', async () => {
    fetchJourney.mockResolvedValue(data);
    renderContent();
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByRole('heading', { name: 'Atividade de estudo' })).toBeInTheDocument();
    expect(fetchJourney).toHaveBeenCalledWith(today);
  });

  it('separa o registro manual das contribuições do GitHub', async () => {
    fetchJourney.mockResolvedValue(data);
    renderContent();
    expect(await screen.findByText('Registro manual')).toBeInTheDocument();
    expect(screen.getByText(/commits do github não entram/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /contribuições no github/i })).toHaveAttribute('href', expect.stringContaining('github.com'));
  });

  it('calcula as estatísticas e a distribuição por categoria', async () => {
    fetchJourney.mockResolvedValue(data);
    renderContent();
    const stats = await screen.findByText('Dias de estudo');
    const list = stats.closest('dl')!;
    expect(within(list).getByText('Atividades').nextSibling).toHaveTextContent('3');
    expect(within(list).getByText('Dias de estudo').nextSibling).toHaveTextContent('2');
    expect(within(list).getByText('Horas registradas').nextSibling).toHaveTextContent('2');
    expect(within(list).getByText('Sequência atual').nextSibling).toHaveTextContent('2 dias');
    const categoriesBox = screen.getByRole('heading', { name: 'Por categoria' }).parentElement!;
    expect(within(categoriesBox).getByText('Programação')).toBeInTheDocument();
    expect(within(categoriesBox).getByText('2 · 67%')).toBeInTheDocument();
    expect(within(categoriesBox).getByText('1 · 33%')).toBeInTheDocument();
  });

  it('mostra os detalhes do dia escolhido no calendário (e começa no mais recente)', async () => {
    fetchJourney.mockResolvedValue(data);
    renderContent();
    expect(await screen.findByText('Estudei RLS')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /projeto: mistydoces/i })).toHaveAttribute('href', '#projeto/mistydoces');

    const grid = screen.getByRole('grid', { name: /últimos 12 meses/i });
    await userEvent.click(within(grid).getByRole('button', { name: /^1 atividade em/ }));
    expect(screen.getByText('Leitura de docs')).toBeInTheDocument();
    expect(screen.queryByText('Estudei RLS')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /curso: jornada python/i })).toBeInTheDocument();
  });

  it('o calendário tem um só botão no Tab e anda pelas setas', async () => {
    fetchJourney.mockResolvedValue(data);
    renderContent();
    const grid = await screen.findByRole('grid');
    const tabbable = within(grid).getAllByRole('button').filter((b) => b.tabIndex === 0);
    expect(tabbable).toHaveLength(1);
    tabbable[0].focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).toHaveAttribute('data-date', yesterday);
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Leitura de docs')).toBeInTheDocument();
  });

  it('destaca a retrospectiva mais recente e troca pelo histórico', async () => {
    fetchJourney.mockResolvedValue(data);
    renderContent();
    const title = await screen.findByRole('heading', { name: 'Novembro: banco de dados' });
    const article = title.closest('article')!;
    expect(within(article).getByText('Mais recente')).toBeInTheDocument();
    expect(within(article).getByText('RLS').tagName).toBe('LI');
    // Desafios vazio não aparece
    expect(within(article).queryByRole('heading', { name: 'Desafios' })).not.toBeInTheDocument();
    // Referências que não existem mais em src/data são ignoradas
    expect(within(article).getByRole('link', { name: 'MistyDoces' })).toHaveAttribute('href', '#projeto/mistydoces');
    expect(within(article).queryByText('removido')).not.toBeInTheDocument();
    expect(within(article).getByText('React')).toBeInTheDocument();
    expect(within(article).queryByText('COBOL')).not.toBeInTheDocument();

    const history = screen.getByRole('navigation', { name: 'Retrospectivas anteriores' });
    await userEvent.click(within(history).getByRole('button', { name: /outubro: python/i }));
    expect(screen.getByRole('heading', { name: 'Outubro: Python' })).toBeInTheDocument();
    expect(screen.queryByText('Mais recente')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Desafios' })).toBeInTheDocument();
  });

  it('mostra o Duolingo à parte, como dado automático, com ofensiva, XP, idiomas e XP por dia', async () => {
    fetchJourney.mockResolvedValue(data);
    renderContent();
    const block = (await screen.findByRole('heading', { name: 'Duolingo' })).closest<HTMLElement>('.lj-duo')!;
    expect(within(block).getByText('Automático')).toBeInTheDocument();
    expect(within(block).getByText(/não entra no calendário/i)).toBeInTheDocument();
    expect(within(block).getByText('205 dias')).toBeInTheDocument();
    expect(within(block).getByText('37.358')).toBeInTheDocument();
    expect(within(block).getByText('Francês')).toBeInTheDocument();
    expect(within(block).getByText('18.014 XP')).toBeInTheDocument();
    expect(within(block).getByRole('link', { name: /perfil no duolingo/i })).toHaveAttribute('href', 'https://www.duolingo.com/profile/itsM4riah');
    // 37358 - 37300 = 58 XP hoje; os dias anteriores não têm dados
    const bars = within(block).getByRole('list', { name: /xp feito por dia/i });
    expect(within(bars).getAllByRole('listitem')).toHaveLength(30);
    expect(within(bars).getByText(/^58 XP em/)).toBeInTheDocument();
    expect(within(block).queryByText(/desatualizados/)).not.toBeInTheDocument();
    // O calendário manual não soma nada do Duolingo
    expect(screen.getByText('Atividades').nextSibling).toHaveTextContent('3');
  });

  it('sem fotos do Duolingo, o bloco não aparece', async () => {
    fetchJourney.mockResolvedValue({ ...data, duolingo: [] });
    renderContent();
    await screen.findByRole('heading', { name: 'Atividade de estudo' });
    expect(screen.queryByRole('heading', { name: 'Duolingo' })).not.toBeInTheDocument();
  });

  it('com a atividade de estudo oculta, o resto continua e o Duolingo não cita o calendário', async () => {
    fetchJourney.mockResolvedValue({ ...data, showActivity: false, activities: [] });
    renderContent();
    expect(await screen.findByRole('heading', { name: 'Duolingo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Novembro: banco de dados' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Atividade de estudo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(screen.queryByText(/calendário/i)).not.toBeInTheDocument();
  });

  it('estados vazios quando ainda não há registros', async () => {
    fetchJourney.mockResolvedValue({ showActivity: true, categories, activities: [], recaps: [], duolingo: [] });
    renderContent();
    expect(await screen.findByText('Os registros de estudo começam em breve.')).toBeInTheDocument();
    expect(screen.getByText('A primeira retrospectiva ainda está sendo escrita.')).toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('mostra o erro e tenta de novo', async () => {
    fetchJourney.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(data);
    renderContent();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar');
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('heading', { name: 'Atividade de estudo' })).toBeInTheDocument();
  });
});
