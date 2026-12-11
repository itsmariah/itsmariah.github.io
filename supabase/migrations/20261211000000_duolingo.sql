-- Duolingo: uma "foto" por dia do perfil público (ofensiva, XP e idiomas).
-- O Duolingo não tem API oficial: os dados vêm de um endereço interno do app (ver docs/learning-journey.md).
-- Esta parte só cria tabelas e a função que interpreta a resposta; a busca agendada fica em
-- 20261211000100_duolingo_schedule.sql (precisa das extensões http e pg_cron do Supabase).

-- ══════════════════════════════════════
-- Fotos diárias (uma por dia, no horário de Brasília; a última busca do dia substitui as anteriores)
-- ══════════════════════════════════════
create table public.duolingo_snapshots (
  snapshot_date date primary key,
  username text not null check (char_length(username) between 1 and 40),
  streak integer not null check (streak >= 0),
  streak_start date,
  total_xp integer not null check (total_xp >= 0),
  -- [{ id, title, language, xp }], do idioma com mais XP para o com menos. Só esses campos são guardados.
  courses jsonb not null default '[]' check (jsonb_typeof(courses) = 'array'),
  fetched_at timestamptz not null default now()
);

comment on table public.duolingo_snapshots is 'Ofensiva, XP e idiomas do perfil público do Duolingo, uma linha por dia. Escrita só por public.duolingo_store().';

-- Histórico das buscas (para saber se o endereço do Duolingo parou de funcionar). Só a admin lê.
create table public.duolingo_sync_log (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  ok boolean not null,
  message text check (char_length(message) <= 500)
);

create index duolingo_sync_log_ran_at_idx on public.duolingo_sync_log (ran_at desc);

-- ══════════════════════════════════════
-- Interpreta a resposta do Duolingo e grava a foto do dia
-- ══════════════════════════════════════
create function public.duolingo_store(payload jsonb, p_date date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u jsonb := payload -> 'users' -> 0;
  day date := coalesce(p_date, (now() at time zone 'America/Sao_Paulo')::date);
begin
  if u is null or jsonb_typeof(u -> 'totalXp') is distinct from 'number' or jsonb_typeof(u -> 'username') is distinct from 'string' then
    raise exception 'Resposta do Duolingo sem usuário ou sem totalXp';
  end if;

  insert into public.duolingo_snapshots (snapshot_date, username, streak, streak_start, total_xp, courses, fetched_at)
  values (
    day,
    u ->> 'username',
    greatest(coalesce((u ->> 'streak')::integer, 0), 0),
    nullif(u #>> '{streakData,currentStreak,startDate}', '')::date,
    (u ->> 'totalXp')::integer,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', c ->> 'id',
          'title', c ->> 'title',
          'language', c ->> 'learningLanguage',
          'xp', coalesce((c ->> 'xp')::integer, 0)
        )
        order by coalesce((c ->> 'xp')::integer, 0) desc
      )
      from jsonb_array_elements(coalesce(u -> 'courses', '[]'::jsonb)) as c
    ), '[]'::jsonb),
    now()
  )
  on conflict (snapshot_date) do update set
    username = excluded.username,
    streak = excluded.streak,
    streak_start = excluded.streak_start,
    total_xp = excluded.total_xp,
    courses = excluded.courses,
    fetched_at = excluded.fetched_at;
end;
$$;

-- Só o agendador (que roda como postgres) grava. Ninguém de fora chama esta função.
revoke execute on function public.duolingo_store(jsonb, date) from public, anon, authenticated;

-- ══════════════════════════════════════
-- Permissões e RLS
-- ══════════════════════════════════════
revoke all on public.duolingo_snapshots, public.duolingo_sync_log from anon, authenticated;

grant select (snapshot_date, username, streak, streak_start, total_xp, courses, fetched_at)
  on public.duolingo_snapshots to anon, authenticated;
grant select on public.duolingo_sync_log to authenticated;

alter table public.duolingo_snapshots enable row level security;
alter table public.duolingo_sync_log enable row level security;

create policy "duolingo: leitura pública" on public.duolingo_snapshots
  for select to anon, authenticated using (true);

create policy "duolingo: admin lê o histórico de buscas" on public.duolingo_sync_log
  for select to authenticated using ((select public.is_admin()));
