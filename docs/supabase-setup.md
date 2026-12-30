# Configurar o Supabase da Learning Journey

Passo a passo para ligar o calendário de atividade e as retrospectivas a um banco real. Leva uns 10 minutos.

## 1. Criar o projeto

1. Crie uma conta em [supabase.com](https://supabase.com) e um projeto novo (o plano gratuito basta). Escolha uma região próxima, como São Paulo.
2. Guarde a senha do banco num lugar seguro. O site não usa essa senha.

> No plano gratuito, o projeto é pausado depois de 7 dias sem nenhum acesso à API. Se isso acontecer, a seção mostra "Não foi possível carregar" até você reativar o projeto no painel do Supabase.

## 2. Criar as tabelas

1. No painel do projeto, abra **SQL Editor → New query**.
2. Cole todo o conteúdo de `supabase/migrations/20261210120000_learning_journey.sql` e clique em **Run**.

Isso cria as tabelas `activity_categories`, `learning_activities`, `monthly_recaps` e `admins`, as 7 categorias iniciais, as permissões e as regras de Row Level Security.

3. Faça o mesmo com `supabase/migrations/20261230120000_journey_settings.sql`, que permite ocultar a "Atividade de estudo" pelo painel. Sem ela, o bloco fica sempre visível.

(Se usar a Supabase CLI: `supabase link` e depois `supabase db push`.)

## 3. Fechar o cadastro e criar a sua conta

1. **Authentication → Sign In / Providers → Email**: deixe o login por e-mail ligado.
2. **Authentication → Sign In / Providers**: desligue **Allow new users to sign up**. Assim ninguém cria conta pelo site. Mesmo que alguém consiga criar, a conta não vai estar na tabela `admins` e não poderá escrever nada.
3. **Authentication → Users → Add user → Create new user**: informe o seu e-mail e uma senha forte e marque **Auto Confirm User**.

## 4. Dar acesso de administradora à sua conta

No **SQL Editor**, rode (trocando o e-mail):

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'seu-email@exemplo.com';
```

Para tirar o acesso: `delete from public.admins where user_id = '...';`

## 5. Ligar o site ao projeto

Em **Project Settings → API Keys**, copie a **URL do projeto** e a chave **publishable** (`sb_publishable_...`). Em projetos antigos, use a chave `anon`. **Nunca** use a `service_role`/`secret`: ela ignora todas as regras de segurança.

**No seu computador:** copie `.env.example` para `.env.local` e preencha os dois valores. Depois rode `npm run dev` e abra `http://localhost:5173/admin/`.

**No site publicado:** no GitHub, vá em **Settings → Secrets and variables → Actions → Variables → New repository variable** e crie:

| Nome | Valor |
|---|---|
| `VITE_SUPABASE_URL` | `https://SEU-PROJETO.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |

O próximo deploy (push na main ou **Actions → Deploy to GitHub Pages → Run workflow**) já sai ligado ao banco. Esses dois valores são públicos por natureza (vão para o navegador), por isso ficam em *Variables*, não em *Secrets*.

## Duolingo (opcional)

No SQL Editor, rode **nesta ordem** o conteúdo de:

1. `supabase/migrations/20261211000000_duolingo.sql` (tabelas e permissões);
2. `supabase/migrations/20261211000100_duolingo_schedule.sql` (liga as extensões `http` e `pg_cron`, agenda a busca e já faz a primeira).

Para conferir: em **Table Editor → duolingo_snapshots** deve aparecer uma linha com a sua ofensiva e o seu XP. Em **Integrations → Cron** (ou `select * from cron.job;`) deve aparecer o job `duolingo-sync`. O perfil do Duolingo precisa estar público.

Para buscar na hora, fora do horário agendado: `select public.duolingo_fetch('itsm4riah');`.

## Uso do painel

- Endereço: `https://itsmariah.github.io/admin/` (fora do Google, do sitemap e das métricas).
- **Atividades**: "Nova atividade", preencha título, categoria e data (duração, projeto, curso e observações são opcionais) e clique em "Registrar atividade". Cada atividade aparece no calendário público no dia informado. As **observações** ficam só no painel.
- **Atividade de estudo no site**: no topo da aba Atividades, "Ocultar do site" e "Exibir no site" controlam o bloco inteiro para os visitantes. Nada é apagado, e vale na próxima vez que a página for carregada.
- **Retrospectivas**: "Nova retrospectiva", escolha mês e ano e escreva título, resumo e as quatro partes. Nos textos, linhas começando com `- ` viram itens de lista. Marque os projetos e as habilidades do mês. Depois escolha "Salvar rascunho" (não aparece no site) ou "Publicar" (o resumo é obrigatório). Na lista, o ícone de olho publica e despublica.

## Criar uma categoria nova

No SQL Editor:

```sql
insert into public.activity_categories (slug, label_pt, label_en, sort_order)
values ('podcasts', 'Podcasts', 'Podcasts', 80);
```

Ela aparece no painel e no site sem mudar código.

## Mudanças futuras no banco

Crie um arquivo novo em `supabase/migrations/` com a data no nome (`AAAAMMDDHHMMSS_descricao.sql`) e rode-o no SQL Editor. O teste `src/learning/migration.test.ts` aplica todas as migrações em ordem e confere as permissões; adicione casos lá para cada regra nova.
