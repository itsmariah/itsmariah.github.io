# Learning Journey: Learning Activity e Monthly Recap

Decisões de arquitetura tomadas antes da implementação (dezembro de 2026).

## Ponto de partida

- O site é uma SPA estática (React 19 + TypeScript + Vite) publicada no GitHub Pages. Não havia servidor, banco de dados nem login.
- Todo o conteúdo (projetos, certificados, skills, currículo) vive em `src/data/*.ts` e entra no build.
- Não existiam as seções Learning Journey, Skills Roadmap, Courses & Certifications (como módulo próprio), Projects & Milestones, nem integração com o Duolingo. Do GitHub, só a data do último push de cada repositório (`useRepoActivity`).
- Escopo combinado: criar a seção **Learning Journey** só com **Learning Activity** e **Monthly Recap**, ligando os registros aos certificados, projetos e skills que já existem.

## Decisão: Supabase (Postgres + Auth + Row Level Security)

O GitHub Pages não executa código no servidor. Para ter persistência real e escrita protegida sem trocar a hospedagem, o site passa a usar o Supabase:

- **Banco**: tabelas no Postgres do Supabase, criadas pela migração em `supabase/migrations/`.
- **Login**: Supabase Auth com e-mail e senha, só para o painel `/admin/`.
- **Proteção no servidor**: Row Level Security. Toda escrita exige que o usuário logado esteja na tabela `admins` (`public.is_admin()`). O visitante (papel `anon`) não tem permissão de escrita nem nos grants da tabela; mesmo que alguém altere o JavaScript do site, o banco recusa.
- **Público x privado**:
  - Atividades: o visitante lê só as colunas públicas. As **observações** (`notes`) são privadas: o papel `anon` não tem permissão de leitura nessa coluna.
  - Bloco "Atividade de estudo": pode ser ocultado pelo painel (`journey_settings.show_activity`). Oculto, ele some do site e o RLS também impede o visitante de ler as atividades pela API; o Duolingo e as retrospectivas continuam.
  - Retrospectivas: o visitante só enxerga linhas com `status = 'published'`.
- **Chave no front-end**: só a chave pública (publishable/anon). A chave `service_role` nunca entra no projeto.

Alternativa descartada: guardar os registros em JSON no repositório. O repositório é público (os rascunhos ficariam expostos) e só daria para editar pelo computador local.

## Relações com o que já existe (sem duplicar)

Projetos, certificados e skills continuam em `src/data`. O banco guarda apenas o **id** de referência:

| Campo | Aponta para |
|---|---|
| `learning_activities.project_id` | `projects[].id` (`src/data/projects.ts`) |
| `learning_activities.certificate_id` | `certificates[].id` (`src/data/certificates.ts`) |
| `monthly_recaps.project_ids[]` | `projects[].id` |
| `monthly_recaps.skill_names[]` | `skillTiers[].skills[].name` (`src/data/skills.ts`) |

Como esses dados não estão no banco, não existe chave estrangeira. A consistência é garantida pela validação em `src/learning/validation.ts` (o painel só aceita ids que existem) e, no site público, um id que deixou de existir é simplesmente ignorado.

## Categorias expansíveis

As categorias ficam na tabela `activity_categories` (slug + rótulo em PT e EN + ordem). Para criar uma nova, basta inserir uma linha; nenhum código precisa mudar.

## Carregamento

- A seção pública só baixa o cliente do Supabase quando chega perto da tela (import dinâmico), para não pesar o carregamento inicial.
- O painel é uma página separada (`admin/index.html`), com `noindex`, fora do sitemap e bloqueada no `robots.txt`. Não carrega o GoatCounter.
- Sem as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, o build funciona normalmente: a seção mostra um estado vazio e o painel explica como configurar.

## Calendário de atividade x GitHub

O calendário mostra só o que é registrado à mão no painel. Ele é rotulado como "registro manual" e aponta para o perfil do GitHub em um link separado; commits do GitHub nunca são somados às atividades.

## Duolingo (busca automática)

O Duolingo não tem API oficial. O perfil público é lido de um endereço interno do app (`/2017-06-30/users?username=`), que pode mudar sem aviso.

- **Onde roda:** dentro do próprio Supabase. A extensão `pg_cron` agenda a função `duolingo_fetch()` a cada 3 horas (a última às 23h55 de Brasília), e a extensão `http` faz a requisição. Não há servidor nem chave extra, e o navegador do visitante nunca fala com o Duolingo.
- **O que é guardado:** só ofensiva, data de início da ofensiva, XP total e, por idioma, código, título e XP, numa linha por dia (`duolingo_snapshots`). O resto da resposta (telefone, e-mail verificado e outros dados do perfil) é descartado.
- **XP por dia:** é a diferença entre o XP total de um dia e o do dia anterior. Como o perfil público não tem histórico, os valores só existem a partir do primeiro dia de busca.
- **Falhas:** cada busca fica registrada em `duolingo_sync_log` (só a admin lê, e o painel mostra a última). Se o endereço parar de funcionar, o site continua mostrando a última foto boa e avisa quando ela tem mais de 2 dias.
- **Separação:** o bloco é rotulado "Automático" e não soma nada ao calendário do registro manual.
- **Testes:** `20261211000000_duolingo.sql` é testado no PGlite. `20261211000100_duolingo_schedule.sql` depende de extensões que só existem no Supabase e é pulado nos testes (marcador `-- test: skip`).

## Idioma do conteúdo

A interface pública é bilíngue, como o resto do site. O conteúdo das atividades e retrospectivas é escrito em um idioma só (o que você usar no painel). O painel é só em português.

## Configuração

Passo a passo em [docs/supabase-setup.md](supabase-setup.md).
