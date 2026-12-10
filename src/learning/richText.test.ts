import { describe, expect, it } from 'vitest';
import { parseBlocks } from './richText';
import { friendlyMessage, LearningError } from './errors';

describe('parseBlocks', () => {
  it('separa parágrafos por linha em branco e junta linhas do mesmo parágrafo', () => {
    expect(parseBlocks('Primeira linha\ncontinua\n\nSegundo')).toEqual([
      { type: 'paragraph', text: 'Primeira linha continua' },
      { type: 'paragraph', text: 'Segundo' },
    ]);
  });

  it('linhas com "- " ou "• " viram uma lista', () => {
    expect(parseBlocks('Intro\n- RLS\n• Triggers\n\n- Outra lista')).toEqual([
      { type: 'paragraph', text: 'Intro' },
      { type: 'list', items: ['RLS', 'Triggers'] },
      { type: 'list', items: ['Outra lista'] },
    ]);
  });

  it('texto vazio não gera blocos; HTML continua sendo texto', () => {
    expect(parseBlocks('  \n\r\n ')).toEqual([]);
    expect(parseBlocks('<b>oi</b>')).toEqual([{ type: 'paragraph', text: '<b>oi</b>' }]);
  });
});

describe('friendlyMessage', () => {
  it.each([
    [{ code: '23505' }, /já existe uma retrospectiva/i],
    [{ code: '42501' }, /permissão/i],
    [{ status: 401 }, /permissão/i],
    [{ message: 'Invalid login credentials' }, /e-mail ou senha/i],
    [new TypeError('Failed to fetch'), /sem conexão/i],
    [{ code: '23514' }, /não aceita/i],
    [null, /algo deu errado/i],
  ])('%j', (error, expected) => {
    expect(friendlyMessage(error)).toMatch(expected);
  });

  it('mantém a mensagem de um LearningError', () => {
    expect(friendlyMessage(new LearningError('Sem Supabase', 'not-configured'))).toBe('Sem Supabase');
  });
});
