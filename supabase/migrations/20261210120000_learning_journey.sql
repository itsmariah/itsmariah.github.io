-- Learning Journey: Learning Activity e Monthly Recap
-- Decisões em docs/learning-journey.md. Rode no SQL Editor do Supabase (ou com `supabase db push`).
--
-- Regras de acesso:
--   anon (visitante)       -> lê categorias, colunas públicas das atividades e retrospectivas publicadas. Nunca escreve.
--   authenticated + admin  -> lê e escreve tudo.
--   authenticated sem admin-> não lê nem escreve nada além das categorias.

-- ══════════════════════════════════════
-- Administradores
-- ══════════════════════════════════════
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.admins is 'Contas que podem escrever na Learning Journey. Gerenciada só pelo SQL Editor.';

-- security definer: consulta admins sem depender das políticas da própria tabela
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ══════════════════════════════════════
-- Categorias (expansíveis: basta inserir uma linha)
-- ══════════════════════════════════════
create table public.activity_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 40),
  label_pt text not null check (char_length(btrim(label_pt)) between 1 and 40),
  label_en text not null check (char_length(btrim(label_en)) between 1 and 40),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

insert into public.activity_categories (slug, label_pt, label_en, sort_order) values
  ('programming', 'Programação', 'Programming', 10),
  ('language', 'Idiomas', 'Language', 20),
  ('design', 'UX/UI Design', 'UX/UI Design', 30),
  ('courses', 'Cursos', 'Courses', 40),
  ('projects', 'Projetos', 'Projects', 50),
  ('reading', 'Leitura', 'Reading', 60),
  ('other', 'Outros', 'Other', 70);

-- ══════════════════════════════════════
-- Atividades
-- ══════════════════════════════════════
create table public.learning_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  category text not null references public.activity_categories (slug) on update cascade on delete restrict,
  activity_date date not null check (activity_date >= date '2000-01-01'),
  duration_minutes integer check (duration_minutes between 1 and 1440),
  -- Privado: o visitante não tem permissão de leitura nesta coluna (ver grants abaixo)
  notes text check (char_length(notes) <= 2000),
  -- Ids de src/data/projects.ts e src/data/certificates.ts (validados no painel)
  project_id text check (project_id ~ '^[a-z0-9-]{1,60}$'),
  certificate_id text check (certificate_id ~ '^[a-z0-9-]{1,60}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index learning_activities_date_idx on public.learning_activities (activity_date desc);
create index learning_activities_category_idx on public.learning_activities (category);

-- ══════════════════════════════════════
-- Retrospectivas mensais
-- ══════════════════════════════════════
create table public.monthly_recaps (
  id uuid primary key default gen_random_uuid(),
  year smallint not null check (year between 2000 and 2100),
  month smallint not null check (month between 1 and 12),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  summary text not null default '' check (char_length(summary) <= 4000),
  learned text not null default '' check (char_length(learned) <= 6000),
  built text not null default '' check (char_length(built) <= 6000),
  challenges text not null default '' check (char_length(challenges) <= 6000),
  next_goals text not null default '' check (char_length(next_goals) <= 6000),
  -- Ids de src/data/projects.ts e nomes de src/data/skills.ts (validados no painel)
  project_ids text[] not null default '{}' check (cardinality(project_ids) <= 20),
  skill_names text[] not null default '{}' check (cardinality(skill_names) <= 30),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint monthly_recaps_period_key unique (year, month),
  -- Uma retrospectiva publicada precisa ter ao menos o resumo
  constraint monthly_recaps_published_has_summary check (status = 'draft' or char_length(btrim(summary)) > 0)
);

create index monthly_recaps_published_idx on public.monthly_recaps (year desc, month desc) where status = 'published';

-- ══════════════════════════════════════
-- Datas automáticas
-- ══════════════════════════════════════
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- published_at: preenchida ao publicar, limpa ao despublicar (o cliente não controla)
create function public.set_recap_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' then
    if tg_op = 'INSERT' or old.status is distinct from 'published' or new.published_at is null then
      new.published_at := now();
    else
      new.published_at := old.published_at;
    end if;
  else
    new.published_at := null;
  end if;
  return new;
end;
$$;

create trigger learning_activities_updated_at
  before update on public.learning_activities
  for each row execute function public.set_updated_at();

create trigger monthly_recaps_updated_at
  before update on public.monthly_recaps
  for each row execute function public.set_updated_at();

create trigger monthly_recaps_published_at
  before insert or update on public.monthly_recaps
  for each row execute function public.set_recap_published_at();

-- ══════════════════════════════════════
-- Permissões (grants): o Supabase dá tudo a anon e authenticated por padrão; aqui reduzimos
-- ══════════════════════════════════════
revoke all on public.admins, public.activity_categories, public.learning_activities, public.monthly_recaps from anon, authenticated;

grant select on public.activity_categories to anon, authenticated;
grant insert, update, delete on public.activity_categories to authenticated;

-- Visitante: só as colunas públicas (sem notes)
grant select (id, title, category, activity_date, duration_minutes, project_id, certificate_id, created_at)
  on public.learning_activities to anon;
grant select, insert, update, delete on public.learning_activities to authenticated;

grant select (id, year, month, title, summary, learned, built, challenges, next_goals, project_ids, skill_names, status, published_at)
  on public.monthly_recaps to anon;
grant select, insert, update, delete on public.monthly_recaps to authenticated;

grant select on public.admins to authenticated;

-- ══════════════════════════════════════
-- Row Level Security
-- ══════════════════════════════════════
alter table public.admins enable row level security;
alter table public.activity_categories enable row level security;
alter table public.learning_activities enable row level security;
alter table public.monthly_recaps enable row level security;

-- Admins: cada conta só vê a própria linha (o painel usa isso para saber se a conta tem acesso)
create policy "admins: ver a própria linha" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- Categorias
create policy "categorias: leitura pública" on public.activity_categories
  for select to anon, authenticated using (true);
create policy "categorias: admin insere" on public.activity_categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "categorias: admin altera" on public.activity_categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categorias: admin exclui" on public.activity_categories
  for delete to authenticated using ((select public.is_admin()));

-- Atividades
create policy "atividades: leitura pública" on public.learning_activities
  for select to anon using (true);
create policy "atividades: admin lê" on public.learning_activities
  for select to authenticated using ((select public.is_admin()));
create policy "atividades: admin insere" on public.learning_activities
  for insert to authenticated with check ((select public.is_admin()));
create policy "atividades: admin altera" on public.learning_activities
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "atividades: admin exclui" on public.learning_activities
  for delete to authenticated using ((select public.is_admin()));

-- Retrospectivas
create policy "retrospectivas: leitura pública das publicadas" on public.monthly_recaps
  for select to anon using (status = 'published');
create policy "retrospectivas: admin lê" on public.monthly_recaps
  for select to authenticated using ((select public.is_admin()));
create policy "retrospectivas: admin insere" on public.monthly_recaps
  for insert to authenticated with check ((select public.is_admin()));
create policy "retrospectivas: admin altera" on public.monthly_recaps
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "retrospectivas: admin exclui" on public.monthly_recaps
  for delete to authenticated using ((select public.is_admin()));
