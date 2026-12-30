-- Preferências da Learning Journey: por enquanto, só mostrar ou ocultar o bloco "Atividade de estudo" no site.
-- Depende de 20261210120000_learning_journey.sql. Rode no SQL Editor do Supabase.

-- Uma linha só: a chave primária é sempre true
create table public.journey_settings (
  id boolean primary key default true check (id),
  show_activity boolean not null default true,
  updated_at timestamptz not null default now()
);

comment on table public.journey_settings is 'Preferências da Learning Journey (uma linha só). Alteradas pelo painel /admin/.';

insert into public.journey_settings default values;

create trigger journey_settings_updated_at
  before update on public.journey_settings
  for each row execute function public.set_updated_at();

-- Todos leem a preferência; só a admin altera. Ninguém cria nem apaga a linha pela API.
revoke all on public.journey_settings from anon, authenticated;
grant select (id, show_activity) on public.journey_settings to anon, authenticated;
grant update (show_activity) on public.journey_settings to authenticated;

alter table public.journey_settings enable row level security;

create policy "preferências: leitura pública" on public.journey_settings
  for select to anon, authenticated using (true);
create policy "preferências: admin altera" on public.journey_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Com o bloco oculto, o visitante também não lê as atividades direto pela API
alter policy "atividades: leitura pública" on public.learning_activities
  using ((select show_activity from public.journey_settings));
