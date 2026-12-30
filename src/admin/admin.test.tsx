import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Activity, Recap } from '../learning/types';
import { todayIso } from '../learning/validation';

const env = vi.hoisted(() => ({ configured: true }));
vi.mock('../learning/supabase', () => ({
  get isSupabaseConfigured() { return env.configured; },
}));

const api = vi.hoisted(() => ({
  getSession: vi.fn(),
  onSessionChange: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  isAdmin: vi.fn(),
  listCategories: vi.fn(),
  listActivities: vi.fn(),
  createActivity: vi.fn(),
  updateActivity: vi.fn(),
  deleteActivity: vi.fn(),
  listRecaps: vi.fn(),
  createRecap: vi.fn(),
  updateRecap: vi.fn(),
  setRecapStatus: vi.fn(),
  deleteRecap: vi.fn(),
  getDuolingoSyncStatus: vi.fn(),
  getActivityVisibility: vi.fn(),
  setActivityVisibility: vi.fn(),
}));
vi.mock('../learning/adminApi', () => api);

const { AdminApp } = await import('./AdminApp');

const session = { user: { id: 'u1', email: 'eu@exemplo.com' } };
const categories = [
  { slug: 'programming', label_pt: 'Programação', label_en: 'Programming', sort_order: 10 },
  { slug: 'other', label_pt: 'Outros', label_en: 'Other', sort_order: 70 },
];
const activity: Activity = {
  id: 'a1', title: 'Estudei RLS', category: 'programming', activity_date: '2026-12-01', duration_minutes: 60,
  notes: 'nota privada', project_id: 'mistydoces', certificate_id: null, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z',
};
const recap: Recap = {
  id: 'r1', year: 2026, month: 11, title: 'Novembro', summary: '', learned: '', built: '', challenges: '', next_goals: '',
  project_ids: [], skill_names: [], status: 'draft', published_at: null, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z',
};

beforeEach(() => {
  env.configured = true;
  Object.values(api).forEach((fn) => fn.mockReset());
  api.getSession.mockResolvedValue(session);
  api.onSessionChange.mockResolvedValue(() => {});
  api.isAdmin.mockResolvedValue(true);
  api.listCategories.mockResolvedValue(categories);
  api.listActivities.mockResolvedValue([activity]);
  api.listRecaps.mockResolvedValue([recap]);
  api.getDuolingoSyncStatus.mockResolvedValue(null);
  api.getActivityVisibility.mockResolvedValue(true);
});

describe('acesso ao painel', () => {
  it('sem Supabase configurado, explica o que falta', () => {
    env.configured = false;
    render(<AdminApp />);
    expect(screen.getByRole('heading', { name: 'Supabase não configurado' })).toBeInTheDocument();
    expect(api.getSession).not.toHaveBeenCalled();
  });

  it('sem sessão, pede login e mostra erro de senha', async () => {
    api.getSession.mockResolvedValue(null);
    api.signIn.mockRejectedValue({ message: 'Invalid login credentials' });
    render(<AdminApp />);
    await userEvent.click(await screen.findByRole('button', { name: 'Entrar' }));
    expect(screen.getByText('Preencha e-mail e senha.')).toHaveAttribute('role', 'alert');
    expect(api.signIn).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('E-mail'), 'eu@exemplo.com');
    await userEvent.type(screen.getByLabelText('Senha'), 'errada');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(api.signIn).toHaveBeenCalledWith('eu@exemplo.com', 'errada');
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument();
  });

  it('exibe e oculta a senha sem enviar o formulário, e volta a ocultar ao entrar', async () => {
    api.getSession.mockResolvedValue(null);
    api.signIn.mockRejectedValue({ message: 'Invalid login credentials' });
    render(<AdminApp />);
    await userEvent.type(await screen.findByLabelText('E-mail'), 'eu@exemplo.com');
    const password = screen.getByLabelText('Senha');
    await userEvent.type(password, 'segredo');
    expect(password).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Exibir senha' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue('segredo');
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(password).toHaveAttribute('type', 'password');
    expect(api.signIn).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Exibir senha' }));
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('conta logada que não é admin não vê o painel', async () => {
    api.isAdmin.mockResolvedValue(false);
    render(<AdminApp />);
    expect(await screen.findByRole('heading', { name: 'Sem acesso' })).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(api.listActivities).not.toHaveBeenCalled();
  });
});

describe('visibilidade da atividade de estudo', () => {
  it('oculta e volta a exibir no site', async () => {
    api.setActivityVisibility.mockImplementation(async (visible: boolean) => visible);
    render(<AdminApp />);
    const box = await screen.findByRole('region', { name: /atividade de estudo no site/i });
    expect(within(box).getByText('Visível')).toBeInTheDocument();

    await userEvent.click(within(box).getByRole('button', { name: 'Ocultar do site' }));
    expect(api.setActivityVisibility).toHaveBeenLastCalledWith(false);
    expect(await within(box).findByText('Oculta')).toBeInTheDocument();
    expect(screen.getByText('Atividade de estudo oculta do site.')).toBeInTheDocument();

    await userEvent.click(within(box).getByRole('button', { name: 'Exibir no site' }));
    expect(api.setActivityVisibility).toHaveBeenLastCalledWith(true);
    expect(await within(box).findByText('Visível')).toBeInTheDocument();
  });

  it('se o banco recusar, avisa e mantém o estado', async () => {
    api.setActivityVisibility.mockRejectedValue({ code: '42501' });
    render(<AdminApp />);
    await userEvent.click(await screen.findByRole('button', { name: 'Ocultar do site' }));
    expect(await screen.findByText(/não tem permissão/i)).toBeInTheDocument();
    expect(screen.getByText('Visível')).toBeInTheDocument();
  });

  it('sem a migração, explica o que falta', async () => {
    api.getActivityVisibility.mockResolvedValue(null);
    render(<AdminApp />);
    expect(await screen.findByText(/rode antes a migração/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ocultar do site' })).not.toBeInTheDocument();
  });
});

describe('atividades', () => {
  it('lista com as observações privadas e filtra por categoria e período', async () => {
    render(<AdminApp />);
    expect(await screen.findByText('Estudei RLS')).toBeInTheDocument();
    expect(screen.getByText('nota privada')).toBeInTheDocument();
    expect(screen.getByText('MistyDoces')).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Categoria'), 'programming');
    await waitFor(() => expect(api.listActivities).toHaveBeenLastCalledWith({ category: 'programming' }));
    await userEvent.type(screen.getByLabelText('De'), '2026-11-01');
    await waitFor(() => expect(api.listActivities).toHaveBeenLastCalledWith({ category: 'programming', from: '2026-11-01' }));
    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await waitFor(() => expect(api.listActivities).toHaveBeenLastCalledWith({}));
  });

  it('valida e registra uma atividade nova', async () => {
    api.createActivity.mockResolvedValue({ ...activity, id: 'a2', title: 'Inglês' });
    render(<AdminApp />);
    await userEvent.click(await screen.findByRole('button', { name: 'Nova atividade' }));
    const form = screen.getByRole('form', { name: 'Nova atividade' });

    await userEvent.click(within(form).getByRole('button', { name: 'Registrar atividade' }));
    expect(api.createActivity).not.toHaveBeenCalled();
    expect(within(form).getByText('Informe o título da atividade.')).toBeInTheDocument();
    expect(within(form).getByLabelText('Título ou descrição')).toHaveAttribute('aria-invalid', 'true');

    await userEvent.type(within(form).getByLabelText('Título ou descrição'), '  Inglês  ');
    await userEvent.selectOptions(within(form).getByLabelText('Categoria'), 'other');
    await userEvent.type(within(form).getByLabelText(/duração/i), '25');
    await userEvent.click(within(form).getByRole('button', { name: 'Registrar atividade' }));

    expect(api.createActivity).toHaveBeenCalledWith({
      title: 'Inglês', category: 'other', activity_date: todayIso(), duration_minutes: 25, notes: null, project_id: null, certificate_id: null,
    });
    expect(await screen.findByText('Atividade registrada.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Nova atividade' })).not.toBeInTheDocument();
  });

  it('edita uma atividade existente', async () => {
    api.updateActivity.mockResolvedValue({ ...activity, title: 'Estudei RLS a fundo' });
    render(<AdminApp />);
    await userEvent.click(await screen.findByRole('button', { name: 'Editar: Estudei RLS' }));
    const form = screen.getByRole('form', { name: 'Editar atividade' });
    const title = within(form).getByLabelText('Título ou descrição');
    expect(title).toHaveValue('Estudei RLS');
    await userEvent.clear(title);
    await userEvent.type(title, 'Estudei RLS a fundo');
    await userEvent.click(within(form).getByRole('button', { name: 'Salvar alterações' }));
    expect(api.updateActivity).toHaveBeenCalledWith('a1', expect.objectContaining({ title: 'Estudei RLS a fundo', notes: 'nota privada', project_id: 'mistydoces' }));
    expect(await screen.findByText('Atividade atualizada.')).toBeInTheDocument();
  });

  it('pede confirmação antes de excluir e mostra erro de permissão', async () => {
    api.deleteActivity.mockRejectedValueOnce({ code: '42501' }).mockResolvedValueOnce(undefined);
    render(<AdminApp />);
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir: Estudei RLS' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Excluir atividade?' });

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(api.deleteActivity).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Excluir: Estudei RLS' }));
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText(/não tem permissão/i)).toBeInTheDocument();
    expect(screen.getByText('Estudei RLS')).toBeInTheDocument();

    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText('Atividade excluída.')).toBeInTheDocument();
    expect(screen.queryByText('Estudei RLS')).not.toBeInTheDocument();
    expect(screen.getByText('Nenhuma atividade registrada ainda.')).toBeInTheDocument();
  });

  it('mostra quando a última busca no Duolingo falhou', async () => {
    api.getDuolingoSyncStatus.mockResolvedValue({ ok: false, message: 'Duolingo respondeu HTTP 403', ran_at: '2026-12-10T12:00:00Z' });
    render(<AdminApp />);
    expect(await screen.findByText(/a última busca .* falhou: Duolingo respondeu HTTP 403/)).toBeInTheDocument();
  });

  it('erro ao carregar oferece tentar de novo', async () => {
    api.listActivities.mockRejectedValueOnce(new Error('offline'));
    render(<AdminApp />);
    const message = await screen.findByText('Não foi possível carregar as atividades.');
    const box = message.closest<HTMLElement>('[role="alert"]')!;
    await userEvent.click(within(box).getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Estudei RLS')).toBeInTheDocument();
  });
});

describe('retrospectivas', () => {
  const openTab = async () => {
    render(<AdminApp />);
    await userEvent.click(await screen.findByRole('tab', { name: 'Retrospectivas' }));
  };

  it('cria como rascunho e só publica com resumo', async () => {
    api.createRecap.mockResolvedValue({ ...recap, id: 'r2', month: 10 });
    await openTab();
    await userEvent.click(await screen.findByRole('button', { name: 'Nova retrospectiva' }));
    const form = screen.getByRole('form', { name: 'Nova retrospectiva' });
    await userEvent.selectOptions(within(form).getByLabelText('Mês'), '10');
    await userEvent.selectOptions(within(form).getByLabelText('Ano'), '2026');
    await userEvent.type(within(form).getByLabelText('Título'), 'Outubro');

    await userEvent.click(within(form).getByRole('button', { name: 'Publicar' }));
    expect(api.createRecap).not.toHaveBeenCalled();
    expect(within(form).getByText('Para publicar, escreva o resumo do mês.')).toBeInTheDocument();

    await userEvent.type(within(form).getByLabelText(/what i learned/i), '- RLS');
    await userEvent.click(within(form).getByRole('checkbox', { name: 'MistyDoces' }));
    await userEvent.click(within(form).getByRole('checkbox', { name: 'React' }));
    await userEvent.click(within(form).getByRole('button', { name: 'Salvar rascunho' }));
    expect(api.createRecap).toHaveBeenCalledWith(expect.objectContaining({
      year: 2026, month: 10, title: 'Outubro', learned: '- RLS', project_ids: ['mistydoces'], skill_names: ['React'], status: 'draft',
    }));
    expect(await screen.findByText('Rascunho salvo.')).toBeInTheDocument();
  });

  it('publica e despublica pela lista', async () => {
    api.listRecaps.mockResolvedValue([{ ...recap, summary: 'Resumo.' }]);
    api.setRecapStatus
      .mockResolvedValueOnce({ ...recap, summary: 'Resumo.', status: 'published', published_at: '2026-12-02T00:00:00Z' })
      .mockResolvedValueOnce({ ...recap, summary: 'Resumo.', status: 'draft' });
    await openTab();
    await userEvent.click(await screen.findByRole('button', { name: 'Publicar: Novembro' }));
    expect(api.setRecapStatus).toHaveBeenCalledWith('r1', 'published');
    expect(await screen.findByText('Retrospectiva publicada.')).toBeInTheDocument();
    expect(screen.getByText('Publicada')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Despublicar: Novembro' }));
    expect(api.setRecapStatus).toHaveBeenLastCalledWith('r1', 'draft');
    expect(await screen.findByText('Retrospectiva despublicada.')).toBeInTheDocument();
    expect(screen.getByText('Rascunho')).toBeInTheDocument();
  });

  it('não publica pela lista um rascunho sem resumo', async () => {
    await openTab();
    await userEvent.click(await screen.findByRole('button', { name: 'Publicar: Novembro' }));
    expect(api.setRecapStatus).not.toHaveBeenCalled();
    expect(await screen.findByText(/escreva o resumo do mês/i)).toBeInTheDocument();
  });

  it('mês repetido mostra a mensagem do banco', async () => {
    api.createRecap.mockRejectedValue({ code: '23505' });
    await openTab();
    await userEvent.click(await screen.findByRole('button', { name: 'Nova retrospectiva' }));
    const form = screen.getByRole('form', { name: 'Nova retrospectiva' });
    await userEvent.type(within(form).getByLabelText('Título'), 'De novo');
    await userEvent.click(within(form).getByRole('button', { name: 'Salvar rascunho' }));
    expect(await screen.findByText('Já existe uma retrospectiva para esse mês.')).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Nova retrospectiva' })).toBeInTheDocument();
  });

  it('exclui com confirmação', async () => {
    api.deleteRecap.mockResolvedValue(undefined);
    await openTab();
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir: Novembro' }));
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    expect(api.deleteRecap).toHaveBeenCalledWith('r1');
    expect(await screen.findByText('Nenhuma retrospectiva ainda.')).toBeInTheDocument();
  });
});
