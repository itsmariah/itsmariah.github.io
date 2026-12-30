// Erros do Supabase/PostgREST traduzidos para mensagens que fazem sentido no painel.

interface ErrorLike {
  code?: string;
  message?: string;
  status?: number;
}

export class LearningError extends Error {
  readonly code: string;
  constructor(message: string, code = 'unknown') {
    super(message);
    this.name = 'LearningError';
    this.code = code;
  }
}

/** A tabela ainda não existe no banco (migração não rodada)? */
export const isMissingTable = (error: { code?: string } | null) => error?.code === 'PGRST205' || error?.code === '42P01';

export function friendlyMessage(error: unknown): string {
  if (error instanceof LearningError) return error.message;
  const e = (error ?? {}) as ErrorLike;
  const message = e.message ?? '';

  if (e.code === '23505') return 'Já existe uma retrospectiva para esse mês.';
  if (e.code === '23503') return 'Categoria desconhecida no banco.';
  if (e.code === '23514' || e.code === '22P02' || e.code === '22007') return 'Algum campo tem um valor que o banco não aceita. Revise o formulário.';
  if (e.code === '42501' || e.code === 'PGRST301' || e.status === 401 || e.status === 403) {
    return 'Sua sessão não tem permissão para isso. Entre de novo com a conta de administradora.';
  }
  if (/invalid login credentials/i.test(message)) return 'E-mail ou senha incorretos.';
  if (/email not confirmed/i.test(message)) return 'Confirme o e-mail da conta antes de entrar.';
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return 'Sem conexão com o banco de dados. Verifique a internet e tente de novo.';
  }
  return 'Algo deu errado. Tente de novo em instantes.';
}
