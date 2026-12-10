// @vitest-environment node
/**
 * Testa a migração da Learning Journey num Postgres em memória (PGlite), imitando o Supabase:
 * esquema auth, auth.uid() lido do "JWT", papéis anon/authenticated e os grants que o Supabase dá por padrão.
 * É aqui que se prova a proteção de verdade: o que o visitante e uma conta comum NÃO conseguem fazer.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

const MIGRATIONS = join(process.cwd(), 'supabase', 'migrations');
const ADMIN = '11111111-1111-1111-1111-111111111111';
const OTHER = '22222222-2222-2222-2222-222222222222';

type Role = 'anon' | 'authenticated';
let db: PGlite;

/** Roda `sql` como o papel e o usuário informados (como o PostgREST faz a cada requisição) */
async function as(role: Role, user: string | null, sql: string) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${user ?? ''}', false); set role ${role};`);
  try {
    const res = await db.query<Record<string, unknown>>(sql);
    return { rows: res.rows, affected: res.affectedRows ?? 0 };
  } finally {
    await db.exec('reset role;');
  }
}

const anon = (sql: string) => as('anon', null, sql);
const admin = (sql: string) => as('authenticated', ADMIN, sql);
const other = (sql: string) => as('authenticated', OTHER, sql);
const denied = /permission denied|row-level security/;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    insert into auth.users values ('${ADMIN}'), ('${OTHER}');
  `);
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), 'utf-8'));
  }
  await db.exec(`insert into public.admins (user_id) values ('${ADMIN}');`);
}, 60_000);

describe('atividades', () => {
  let id: string;

  beforeAll(async () => {
    const res = await admin(`insert into public.learning_activities (title, category, activity_date, duration_minutes, notes, project_id)
      values ('Estudei RLS', 'programming', '2026-12-01', 90, 'nota privada', 'mistydoces') returning id`);
    id = res.rows[0].id as string;
  });

  it('admin lê, edita e vê as observações', async () => {
    expect((await admin(`update public.learning_activities set title = 'RLS a fundo' where id = '${id}'`)).affected).toBe(1);
    const { rows } = await admin(`select notes, updated_at >= created_at as ok from public.learning_activities where id = '${id}'`);
    expect(rows[0]).toEqual({ notes: 'nota privada', ok: true });
  });

  it('visitante lê só as colunas públicas', async () => {
    const { rows } = await anon('select id, title, category, activity_date, duration_minutes, project_id, certificate_id from public.learning_activities');
    expect(rows).toHaveLength(1);
    await expect(anon('select notes from public.learning_activities')).rejects.toThrow(denied);
    await expect(anon('select * from public.learning_activities')).rejects.toThrow(denied);
  });

  it('visitante não cria, não edita e não exclui', async () => {
    await expect(anon(`insert into public.learning_activities (title, category, activity_date) values ('x', 'other', '2026-12-01')`)).rejects.toThrow(denied);
    await expect(anon(`update public.learning_activities set title = 'hack'`)).rejects.toThrow(denied);
    await expect(anon('delete from public.learning_activities')).rejects.toThrow(denied);
  });

  it('conta logada que não é admin não lê nem escreve', async () => {
    await expect(other(`insert into public.learning_activities (title, category, activity_date) values ('x', 'other', '2026-12-01')`)).rejects.toThrow(denied);
    expect((await other(`update public.learning_activities set title = 'hack'`)).affected).toBe(0);
    expect((await other('delete from public.learning_activities')).affected).toBe(0);
    expect((await other('select * from public.learning_activities')).rows).toHaveLength(0);
  });

  it.each([
    ['título vazio', `('   ', 'other', '2026-12-01', null, null)`],
    ['categoria inexistente', `('x', 'nope', '2026-12-01', null, null)`],
    ['duração zero', `('x', 'other', '2026-12-01', 0, null)`],
    ['project_id malformado', `('x', 'other', '2026-12-01', null, 'DROP TABLE')`],
  ])('banco recusa %s', async (_, values) => {
    await expect(admin(`insert into public.learning_activities (title, category, activity_date, duration_minutes, project_id) values ${values}`)).rejects.toThrow();
  });
});

describe('categorias e administradores', () => {
  it('categoria nova pode ser criada pelo admin; em uso não pode ser apagada', async () => {
    await admin(`insert into public.activity_categories (slug, label_pt, label_en, sort_order) values ('podcasts', 'Podcasts', 'Podcasts', 80)`);
    expect((await anon('select slug from public.activity_categories')).rows).toHaveLength(8);
    await expect(admin(`delete from public.activity_categories where slug = 'programming'`)).rejects.toThrow(/foreign key/);
  });

  it('visitante e conta comum não mexem em categorias nem em admins', async () => {
    await expect(anon(`insert into public.activity_categories (slug, label_pt, label_en) values ('hack', 'h', 'h')`)).rejects.toThrow(denied);
    await expect(other(`insert into public.activity_categories (slug, label_pt, label_en) values ('hack', 'h', 'h')`)).rejects.toThrow(denied);
    await expect(anon('select * from public.admins')).rejects.toThrow(denied);
    await expect(anon('select public.is_admin()')).rejects.toThrow(denied);
    await expect(other(`insert into public.admins (user_id) values ('${OTHER}')`)).rejects.toThrow(denied);
    expect((await other('select * from public.admins')).rows).toHaveLength(0);
    expect((await admin('select * from public.admins')).rows).toHaveLength(1);
  });
});

describe('retrospectivas', () => {
  let id: string;

  beforeAll(async () => {
    const res = await admin(`insert into public.monthly_recaps (year, month, title) values (2026, 11, 'Novembro') returning id, published_at`);
    id = res.rows[0].id as string;
    expect(res.rows[0].published_at).toBeNull();
  });

  it('rascunho não aparece para o visitante', async () => {
    expect((await anon('select id from public.monthly_recaps')).rows).toHaveLength(0);
  });

  it('publicar exige resumo; ao publicar, published_at é preenchida pelo banco', async () => {
    await expect(admin(`update public.monthly_recaps set status = 'published' where id = '${id}'`)).rejects.toThrow(/published_has_summary/);
    const { rows } = await admin(`update public.monthly_recaps set status = 'published', summary = 'Um mês de RLS.' where id = '${id}' returning published_at`);
    expect(rows[0].published_at).not.toBeNull();
    expect((await anon('select id, title, summary, learned, project_ids, skill_names, published_at from public.monthly_recaps')).rows).toHaveLength(1);
    await expect(anon('select created_at from public.monthly_recaps')).rejects.toThrow(denied);
  });

  it('visitante e conta comum não alteram retrospectivas', async () => {
    await expect(anon(`update public.monthly_recaps set title = 'hack'`)).rejects.toThrow(denied);
    await expect(anon('delete from public.monthly_recaps')).rejects.toThrow(denied);
    expect((await other(`update public.monthly_recaps set status = 'draft'`)).affected).toBe(0);
  });

  it('um mês por retrospectiva e mês válido', async () => {
    await expect(admin(`insert into public.monthly_recaps (year, month, title) values (2026, 11, 'Outra')`)).rejects.toThrow(/period_key/);
    await expect(admin(`insert into public.monthly_recaps (year, month, title) values (2026, 13, 'x')`)).rejects.toThrow();
  });

  it('o cliente não força published_at num rascunho', async () => {
    const { rows } = await admin(`insert into public.monthly_recaps (year, month, title, published_at) values (2026, 10, 'Outubro', now()) returning published_at`);
    expect(rows[0].published_at).toBeNull();
  });

  it('despublicar esconde de novo; admin exclui', async () => {
    const { rows } = await admin(`update public.monthly_recaps set status = 'draft' where id = '${id}' returning published_at`);
    expect(rows[0].published_at).toBeNull();
    expect((await anon('select id from public.monthly_recaps')).rows).toHaveLength(0);
    expect((await admin(`delete from public.monthly_recaps where id = '${id}'`)).affected).toBe(1);
  });
});
