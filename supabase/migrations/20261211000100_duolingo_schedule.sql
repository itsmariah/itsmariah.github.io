-- test: skip (precisa das extensões http e pg_cron, que só existem no Supabase)
--
-- Busca automática do perfil público do Duolingo a cada 3 horas (a última do dia às 23h55 de Brasília).
-- Depende de 20261211000000_duolingo.sql. Para trocar o usuário, rode de novo o cron.schedule do fim.

create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

create function public.duolingo_fetch(p_username text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  response extensions.http_response;
begin
  if p_username !~ '^[A-Za-z0-9_.-]{1,40}$' then
    raise exception 'Usuário do Duolingo inválido: %', p_username;
  end if;

  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '15000');
  select * into response from extensions.http((
    'GET',
    'https://www.duolingo.com/2017-06-30/users?username=' || p_username,
    array[extensions.http_header('User-Agent', 'Mozilla/5.0 (compatible; portfolio-sync/1.0)')],
    null,
    null
  )::extensions.http_request);

  if response.status <> 200 then
    raise exception 'Duolingo respondeu HTTP %', response.status;
  end if;

  perform public.duolingo_store(response.content::jsonb);
  insert into public.duolingo_sync_log (ok, message) values (true, null);
  delete from public.duolingo_sync_log where ran_at < now() - interval '60 days';
exception when others then
  -- A falha fica registrada; o site continua mostrando a última foto boa
  insert into public.duolingo_sync_log (ok, message) values (false, left(sqlerrm, 500));
end;
$$;

revoke execute on function public.duolingo_fetch(text) from public, anon, authenticated;

-- Agenda (em UTC): 02:55, 05:55, …, 23:55 = de 3 em 3 horas, a última às 23h55 de Brasília
select cron.unschedule(jobid) from cron.job where jobname = 'duolingo-sync';
select cron.schedule('duolingo-sync', '55 2-23/3 * * *', $$select public.duolingo_fetch('itsm4riah')$$);

-- Primeira busca já agora, para o site não esperar até a próxima rodada
select public.duolingo_fetch('itsm4riah');
