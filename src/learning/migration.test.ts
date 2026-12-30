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
    const sql = readFileSync(join(MIGRATIONS, file), 'utf-8');
    // Migrações marcadas dependem de extensões que só existem no Supabase (http, pg_cron)
    if (sql.startsWith('-- test: skip')) continue;
    await db.exec(sql);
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

describe('preferências', () => {
  const set = (value: boolean) => `update public.journey_settings set show_activity = ${value} where id = true returning show_activity`;
  const publicCount = async () => (await anon('select id from public.learning_activities')).rows.length;

  it('admin oculta: o visitante deixa de ler as atividades, a admin não; exibir traz tudo de volta', async () => {
    const before = await publicCount();
    expect(before).toBeGreaterThan(0);
    expect((await admin(set(false))).rows).toEqual([{ show_activity: false }]);
    expect((await anon('select show_activity from public.journey_settings')).rows).toEqual([{ show_activity: false }]);
    expect(await publicCount()).toBe(0);
    expect((await admin('select id from public.learning_activities')).rows).toHaveLength(before);
    await admin(set(true));
    expect(await publicCount()).toBe(before);
  });

  it('visitante e conta comum não alteram; ninguém cria nem apaga a linha', async () => {
    await expect(anon(set(false))).rejects.toThrow(denied);
    expect((await other(set(false))).rows).toHaveLength(0);
    await expect(admin('insert into public.journey_settings default values')).rejects.toThrow(denied);
    await expect(admin('delete from public.journey_settings')).rejects.toThrow(denied);
    expect((await anon('select show_activity from public.journey_settings')).rows).toEqual([{ show_activity: true }]);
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

describe('duolingo', () => {
  // Formato real da resposta de /2017-06-30/users (resumido), com campos que NÃO devem ser guardados
  const response = (totalXp: number, streak = 205) => JSON.stringify({
    users: [{
      id: 1, username: 'itsM4riah', streak, totalXp, hasPhoneNumber: true, emailVerified: true,
      streakData: { currentStreak: { length: streak, startDate: '2026-06-22', endDate: '2026-12-10' } },
      courses: [
        { id: 'DUOLINGO_EN_PT', title: 'English', learningLanguage: 'en', fromLanguage: 'pt', xp: 11777, crowns: 9999 },
        { id: 'DUOLINGO_FR_PT', title: 'French', learningLanguage: 'fr', fromLanguage: 'pt', xp: 18014, crowns: 9999 },
      ],
    }],
  }).replace(/'/g, "''");

  it('guarda só ofensiva, XP e idiomas (ordenados por XP); a última busca do dia substitui a anterior', async () => {
    await db.exec(`select public.duolingo_store('${response(37000)}'::jsonb, '2026-12-10')`);
    await db.exec(`select public.duolingo_store('${response(37358)}'::jsonb, '2026-12-10')`);
    const { rows } = await anon('select snapshot_date::text as day, username, streak, streak_start::text as since, total_xp, courses from public.duolingo_snapshots');
    expect(rows).toEqual([{
      day: '2026-12-10', username: 'itsM4riah', streak: 205, since: '2026-06-22', total_xp: 37358,
      courses: [
        { id: 'DUOLINGO_FR_PT', title: 'French', language: 'fr', xp: 18014 },
        { id: 'DUOLINGO_EN_PT', title: 'English', language: 'en', xp: 11777 },
      ],
    }]);
  });

  it('resposta sem usuário é recusada e não apaga a última foto', async () => {
    await expect(db.exec(`select public.duolingo_store('{"users":[]}'::jsonb, '2026-12-11')`)).rejects.toThrow(/sem usuário/);
    expect((await anon('select snapshot_date from public.duolingo_snapshots')).rows).toHaveLength(1);
  });

  it('visitante e conta comum não gravam nem chamam a função; o histórico de buscas é só da admin', async () => {
    await expect(anon(`select public.duolingo_store('${response(1)}'::jsonb)`)).rejects.toThrow(denied);
    await expect(other(`select public.duolingo_store('${response(1)}'::jsonb)`)).rejects.toThrow(denied);
    await expect(admin(`select public.duolingo_store('${response(1)}'::jsonb)`)).rejects.toThrow(denied);
    await expect(anon(`insert into public.duolingo_snapshots (snapshot_date, username, streak, total_xp) values ('2026-12-12', 'x', 1, 1)`)).rejects.toThrow(denied);
    await expect(admin(`update public.duolingo_snapshots set streak = 9999`)).rejects.toThrow(denied);
    await db.exec(`insert into public.duolingo_sync_log (ok, message) values (false, 'Duolingo respondeu HTTP 500')`);
    await expect(anon('select * from public.duolingo_sync_log')).rejects.toThrow(denied);
    expect((await other('select * from public.duolingo_sync_log')).rows).toHaveLength(0);
    expect((await admin('select ok, message from public.duolingo_sync_log')).rows).toEqual([{ ok: false, message: 'Duolingo respondeu HTTP 500' }]);
  });
});
