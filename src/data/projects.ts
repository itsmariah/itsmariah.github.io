import { Bird, CakeSlice, CalendarDays, PencilRuler, Rocket, Scissors, Wallet, type LucideIcon } from 'lucide-react';
import type { Localized } from '../i18n/I18nProvider';

export interface ProjectImage {
  /** Versão grande (1600 px), usada na galeria */
  src: string;
  /** Versões de 480, 960 e 1600 px para o srcset (só nos WebP, gerados por scripts/project-variants.py) */
  srcSet?: string;
  /** Versão de 480 px, para as miniaturas */
  thumb?: string;
  caption: Localized;
}

/** Um par título + texto (decisões técnicas do estudo de caso) */
export interface CaseNote {
  title: Localized;
  text: Localized;
}

/**
 * Estudo de caso: página em tela cheia com o processo por trás do projeto.
 * Só fatos reais, tirados do README, do histórico e dos testes do repositório.
 */
export interface CaseStudy {
  /** Meu papel no projeto */
  role: Localized;
  /** Quando começou e em que pé está */
  period: Localized;
  /** Números reais (testes, estudo com usuários, fases): nunca estimativas */
  metrics?: { value: string | Localized; label: Localized }[];
  /** O que foi decidido e por quê */
  decisions: CaseNote[];
  /** O que o projeto me ensinou */
  learnings: Localized[];
}

export interface Project {
  id: string;
  name: string;
  status: 'published' | 'in-progress';
  /** Aparece no topo, em layout grande. Precisa de imagens para ficar bom. */
  featured?: boolean;
  /** Projeto feito em grupo (ex.: trabalho da faculdade) */
  team?: boolean;
  /** Como o projeto começou/evoluiu — aparece no destaque e no modal */
  origin?: Localized;
  /** Do problema ao resultado — aparece no modal. Só fatos reais, sem números inventados. */
  story?: { problem: Localized; solution: Localized; result: Localized };
  /** Página de estudo de caso; sem isso o projeto abre no modal */
  caseStudy?: CaseStudy;
  /** Selos extras, como "em breve" ou "app em desenvolvimento" */
  notes?: Localized[];
  description: Localized;
  /** O que foi construído — aparece no destaque e no modal */
  highlights: Localized[];
  tags: string[];
  repoUrl: string;
  liveUrl?: string;
  /** Cor da capa e ícone usados quando não há imagem */
  accent: string;
  icon: LucideIcon;
  /** 'browser' para sites (16:9); 'app' para telas verticais (jogo) */
  frame: 'browser' | 'app';
  images: ProjectImage[];
}

const img = (project: string, file: string, pt: string, en: string): ProjectImage => {
  const src = `/assets/images/projects/${project}/${file}`;
  if (!file.endsWith('.webp')) return { src, caption: { pt, en } };
  const base = src.slice(0, -'.webp'.length);
  return {
    src,
    srcSet: `${base}-480.webp 480w, ${base}-960.webp 960w, ${src} 1600w`,
    thumb: `${base}-480.webp`,
    caption: { pt, en },
  };
};

// A ordem deste array é a ordem de exibição (destaques primeiro, depois os demais)
export const projects: Project[] = [
  {
    id: 'skillupdev',
    name: 'SkillUp Dev',
    status: 'published',
    featured: true,
    origin: {
      pt: 'Nasceu como meu Trabalho de Conclusão de Curso em Ciência da Computação, com uma pesquisa extensa e bem estruturada sobre o gap de soft skills na área de TI.',
      en: 'It started as my Computer Science capstone project, backed by extensive, well-structured research on the soft skills gap in tech.',
    },
    story: {
      problem: {
        pt: 'Boa parte dos profissionais de TI concentra os estudos nas habilidades técnicas e deixa de lado as comportamentais, como comunicação e trabalho em equipe, que pesam tanto quanto na carreira e na vida pessoal.',
        en: 'Many tech professionals focus their learning on technical skills and leave behavioral ones, like communication and teamwork, aside, even though they matter just as much for their careers and personal lives.',
      },
      solution: {
        pt: 'Desafios práticos e gamificados, organizados por categoria (comunicação, trabalho em equipe, empatia e outras), com um agente de IA que avalia as respostas dos desafios abertos.',
        en: 'Hands-on, gamified challenges organized by category (communication, teamwork, empathy, and more), with an AI agent that evaluates answers to open-ended challenges.',
      },
      result: {
        pt: 'Quem testou elogiou a proposta, o sistema de gamificação, a estrutura dos desafios e a avaliação das respostas por IA.',
        en: 'Users praised the concept, the gamification system, the structure of the challenges, and the AI evaluation of their answers.',
      },
    },
    caseStudy: {
      role: { pt: 'Projeto individual, do TCC à publicação: pesquisa, design da interface, front-end, back-end, integração com IA e deploy.', en: 'A solo project, from capstone to launch: research, interface design, front-end, back-end, AI integration, and deployment.' },
      period: { pt: 'Mar/2026 até hoje · TCC aprovado em jun/2026 e em evolução desde então', en: 'Mar 2026 to today · capstone approved in Jun 2026 and still evolving' },
      metrics: [
        { value: { pt: '97,9', en: '97.9' }, label: { pt: 'SUS médio na 2ª rodada do estudo piloto (era 91,2 na 1ª)', en: 'Average SUS score in the second pilot round (up from 91.2)' } },
        { value: { pt: '+2,4', en: '+2.4' }, label: { pt: 'na coerência percebida do feedback da IA, que foi de 2,6 para 5,0 (de 5)', en: 'in perceived coherence of the AI feedback, which went from 2.6 to 5.0 (out of 5)' } },
        { value: '15', label: { pt: 'desafios abertos avaliados por IA, cada um com casos de teste próprios', en: 'open-ended challenges graded by AI, each with its own test cases' } },
      ],
      decisions: [
        {
          title: { pt: 'Testar a IA como se testa código', en: 'Testing the AI like code' },
          text: {
            pt: 'Um conjunto fixo de respostas fracas, boas e ideais, além de tentativas de manipular a nota, mede o avaliador a cada mudança de prompt ou de modelo. O resultado é comparado com uma linha de base antes de publicar.',
            en: 'A fixed set of weak, good, and ideal answers, plus attempts to game the score, measures the grader on every prompt or model change. The result is compared against a baseline before shipping.',
          },
        },
        {
          title: { pt: 'Validar com quem usa', en: 'Validating with real users' },
          text: {
            pt: 'O estudo piloto teve duas rodadas. Entre elas, os desafios abertos foram reescritos com cenários únicos, e o feedback da IA deixou de ser percebido como genérico.',
            en: 'The pilot study ran in two rounds. In between, the open-ended challenges were rewritten with unique scenarios, and the AI feedback stopped being seen as generic.',
          },
        },
        {
          title: { pt: 'Banco leve no desenvolvimento, robusto em produção', en: 'A light database in development, a robust one in production' },
          text: {
            pt: 'PostgreSQL no Neon em produção e PGlite, um Postgres que roda dentro do Node, no desenvolvimento e nos testes. A suíte roda sem precisar de um servidor de banco.',
            en: 'PostgreSQL on Neon in production, and PGlite, a Postgres that runs inside Node, for development and tests. The test suite runs without a database server.',
          },
        },
        {
          title: { pt: 'Evoluir depois da entrega', en: 'Evolving after delivery' },
          text: {
            pt: 'Depois do TCC, uma auditoria técnica completa (arquitetura, segurança, performance, testes e produto) virou um roadmap em fases, com prioridades definidas.',
            en: 'After the capstone, a full technical audit (architecture, security, performance, tests, and product) became a phased roadmap with clear priorities.',
          },
        },
      ],
      learnings: [
        {
          pt: 'Ouvir usuários muda as prioridades: foram os números do piloto que mostraram onde o feedback da IA precisava melhorar.',
          en: 'Listening to users changes priorities: the pilot numbers showed exactly where the AI feedback needed work.',
        },
        {
          pt: 'Um recurso com IA precisa de testes próprios. Sem uma linha de base, não dá para saber se uma mudança de prompt melhorou ou piorou o resultado.',
          en: 'An AI feature needs its own tests. Without a baseline, there is no way to tell whether a prompt change made things better or worse.',
        },
      ],
    },
    description: {
      pt: 'Plataforma web gamificada voltada ao aprimoramento de soft skills para desenvolvedores, com desafios interativos e feedback automatizado com apoio de IA.',
      en: 'A gamified web platform focused on developing soft skills for developers, with interactive challenges and AI-powered automated feedback.',
    },
    highlights: [
      { pt: 'Desafios interativos com feedback automatizado por IA', en: 'Interactive challenges with AI-powered automated feedback' },
      { pt: 'Gamificação e dashboard de progresso do usuário', en: 'Gamification and a user progress dashboard' },
      { pt: 'Área administrativa', en: 'Admin area' },
      { pt: 'Back-end em Node.js integrado ao front-end', en: 'Node.js back-end integrated with the front-end' },
    ],
    tags: ['HTML', 'CSS', 'JavaScript', 'Node.js'],
    liveUrl: 'https://skillupdev.onrender.com',
    repoUrl: 'https://github.com/itsmariah/skillupdev',
    accent: '#6d5ae6',
    icon: Rocket,
    frame: 'browser',
    images: [
      img('skillupdev', 'skillupdev_lading1.webp', 'Landing', 'Landing'),
      img('skillupdev', 'skillupdev_funcionalidades.webp', 'Funcionalidades', 'Features'),
      img('skillupdev', 'skillupdev_dashboard1.webp', 'Dashboard', 'Dashboard'),
      img('skillupdev', 'skillupdev_desafio_aberto1.webp', 'Desafio aberto', 'Open challenge'),
      img('skillupdev', 'skillupdev_adm1.webp', 'Administração', 'Admin'),
    ],
  },
  {
    id: 'geldtrack',
    name: 'GeldTrack',
    status: 'published',
    featured: true,
    origin: {
      pt: 'Começou como MoneyTrack, um projeto em grupo na disciplina de Programação de Computadores. Decidi dar continuidade sozinha e hoje desenvolvo e mantenho o GeldTrack como produto.',
      en: 'It started as MoneyTrack, a group project in a Computer Programming course. I chose to keep building it on my own, and today I develop and maintain GeldTrack as a product.',
    },
    notes: [{ pt: 'App mobile em desenvolvimento', en: 'Mobile app in progress' }],
    story: {
      problem: {
        pt: 'Quem quer organizar as finanças, sozinho, em família ou em grupo, costuma precisar de vários apps para acompanhar receitas e despesas, conectar contas e criar metas, orçamentos e recorrências.',
        en: 'People trying to get their finances in order, alone, as a family, or in a group, usually need several apps to track income and expenses, connect accounts, and set up goals, budgets, and recurring items.',
      },
      solution: {
        pt: 'Tudo isso num app só, sincronizado entre a versão web, o app instalável para Windows, macOS e Linux e, em breve, o app mobile para Android e iOS.',
        en: 'All of it in a single app, synced across the web version, an installable app for Windows, macOS, and Linux, and soon a mobile app for Android and iOS.',
      },
      result: {
        pt: 'Ainda não foi divulgado amplamente, mas os primeiros usuários elogiam o layout moderno e a variedade de funcionalidades.',
        en: "It hasn't been widely promoted yet, but early users praise its modern layout and wide range of features.",
      },
    },
    caseStudy: {
      role: { pt: 'Começou em grupo. Desde então desenvolvo e mantenho sozinha: front-end, API, banco de dados, app desktop e deploy.', en: 'It started as a group project. Since then I have built and maintained it on my own: front-end, API, database, desktop app, and deployment.' },
      period: { pt: 'Mar/2026 até hoje · publicado, com o app mobile em desenvolvimento', en: 'Mar 2026 to today · live, with the mobile app in progress' },
      metrics: [
        { value: '600+', label: { pt: 'testes automatizados no back-end, incluindo todas as rotas da API', en: 'automated back-end tests, covering every API route' } },
        { value: '3', label: { pt: 'plataformas com o mesmo código: web, PWA e desktop', en: 'platforms from one codebase: web, PWA, and desktop' } },
        { value: '4', label: { pt: 'moedas, com transferências e despesas em grupo entre elas', en: 'currencies, with transfers and group expenses across them' } },
      ],
      decisions: [
        {
          title: { pt: 'Dinheiro sem erro de arredondamento', en: 'Money without rounding errors' },
          text: {
            pt: 'Os valores ficam em Decimal(12,2) no PostgreSQL, via Prisma, e nunca passam por ponto flutuante nos cálculos financeiros.',
            en: 'Amounts are stored as Decimal(12,2) in PostgreSQL through Prisma and never go through floating point in financial calculations.',
          },
        },
        {
          title: { pt: 'Os dados de cada pessoa são só dela', en: 'Everyone only sees their own data' },
          text: {
            pt: 'Toda rota filtra os dados pelo usuário do token, nunca pelo que chega na requisição. Os testes de integração verificam isso rota por rota.',
            en: 'Every route scopes data by the user in the token, never by what comes in the request. Integration tests check this route by route.',
          },
        },
        {
          title: { pt: 'Sessões que expiram de verdade', en: 'Sessions that really expire' },
          text: {
            pt: 'Trocar a senha invalida todos os tokens emitidos antes, e o token de redefinição de senha fica guardado só como hash.',
            en: 'Changing your password invalidates every token issued before it, and password reset tokens are stored only as hashes.',
          },
        },
        {
          title: { pt: 'Um código, três plataformas', en: 'One codebase, three platforms' },
          text: {
            pt: 'O mesmo front-end em React roda na web, como app instalável (PWA) e empacotado com Electron para Windows, macOS e Linux, com releases automáticas pelo GitHub Actions.',
            en: 'The same React front-end runs on the web, as an installable app (PWA), and packaged with Electron for Windows, macOS, and Linux, with automated releases on GitHub Actions.',
          },
        },
      ],
      learnings: [
        {
          pt: 'Manter um produto sozinha exige testes: com uma suíte grande, dá para mexer em cálculo financeiro sem medo de quebrar o que já funciona.',
          en: 'Maintaining a product on my own takes tests: with a large suite, I can change financial calculations without fear of breaking what already works.',
        },
        {
          pt: 'Acessibilidade sai mais barata desde o início: a reordenação por arraste já nasceu funcionando com mouse, toque e teclado.',
          en: 'Accessibility is cheaper from the start: drag-to-reorder was built to work with mouse, touch, and keyboard from day one.',
        },
      ],
    },
    description: {
      pt: 'Plataforma de gestão financeira pessoal e compartilhada: contas em várias moedas, sincronização bancária via Open Finance, insights automáticos, relatórios, metas, orçamentos e divisão de despesas em grupo. Funciona na web, como PWA e como app desktop.',
      en: 'A personal and shared finance platform: multi-currency accounts, bank sync via Open Finance, automatic insights, reports, goals, budgets, and group expense splitting. Runs on the web, as a PWA, and as a desktop app.',
    },
    highlights: [
      { pt: 'Sincronização bancária via Open Finance (Pluggy), importação OFX e exportação CSV', en: 'Bank sync via Open Finance (Pluggy), OFX import, and CSV export' },
      { pt: 'Dashboard com saldo previsto e insights automáticos sobre gastos e metas', en: 'Dashboard with projected balance and automatic insights on spending and goals' },
      { pt: 'Metas, orçamentos por categoria com alerta por e-mail, eventos e transações recorrentes', en: 'Goals, per-category budgets with email alerts, events, and recurring transactions' },
      { pt: 'Carteira da família e grupos estilo Splitwise para dividir despesas', en: 'Shared family wallet and Splitwise-style groups to split expenses' },
      { pt: 'Contas em várias moedas com cotações e relatórios em PDF com retrospectiva', en: 'Multi-currency accounts with exchange rates, and PDF reports with a monthly recap' },
      { pt: 'API em Node.js/Express com PostgreSQL, Prisma, JWT e testes de integração', en: 'Node.js/Express API with PostgreSQL, Prisma, JWT, and integration tests' },
    ],
    tags: ['React', 'JavaScript', 'Node.js', 'Express', 'PostgreSQL', 'Prisma', 'Electron', 'Vitest'],
    liveUrl: 'https://geldtrack.vercel.app',
    repoUrl: 'https://github.com/itsmariah/geldtrack',
    accent: '#6366f1',
    icon: Wallet,
    frame: 'browser',
    images: [
      img('geldtrack', 'geldtrack_landing.webp', 'Landing', 'Landing'),
      img('geldtrack', 'geldtrack_dashboard.webp', 'Dashboard', 'Dashboard'),
      img('geldtrack', 'geldtrack_contas.webp', 'Contas', 'Accounts'),
      img('geldtrack', 'geldtrack_relatorios.webp', 'Relatórios', 'Reports'),
      img('geldtrack', 'geldtrack_metas.webp', 'Metas', 'Goals'),
      img('geldtrack', 'geldtrack_orcamentos.webp', 'Orçamentos', 'Budgets'),
      img('geldtrack', 'geldtrack_eventos.webp', 'Eventos', 'Events'),
      img('geldtrack', 'geldtrack_categorias.webp', 'Categorias', 'Categories'),
    ],
  },
  {
    id: 'mistydoces',
    name: 'MistyDoces',
    status: 'in-progress',
    notes: [{ pt: 'Lançamento em breve', en: 'Launching soon' }],
    story: {
      problem: {
        pt: 'Uma loja de doces artesanais precisava de uma plataforma própria para receber e acompanhar seus pedidos.',
        en: 'An artisan sweets shop needed its own platform to take and track orders.',
      },
      solution: {
        pt: 'Para os clientes, um site com cardápio, horários e contato. Para a equipe, um painel com níveis de acesso para acompanhar pedidos, avaliações e faturamento, gerenciar cupons e frete, e um módulo financeiro para registrar despesas e compará-las com o faturamento.',
        en: 'For customers, a site with the menu, opening hours, and contact info. For the team, a dashboard with access levels to track orders, reviews, and revenue, manage coupons and shipping, plus a finance module to log expenses and compare them with revenue.',
      },
      result: {
        pt: 'Aprovado pelos proprietários. O lançamento aguarda o registro do domínio e outros trâmites legais.',
        en: 'Approved by the owners. Launch is pending domain registration and other legal steps.',
      },
    },
    caseStudy: {
      role: { pt: 'Projeto individual para uma loja real: levantamento de requisitos, modelagem de dados, design, desenvolvimento full-stack e integração de pagamento.', en: 'A solo project for a real shop: requirements gathering, data modeling, design, full-stack development, and payment integration.' },
      period: { pt: 'Set/2026 até hoje · aprovado pelos proprietários, com lançamento em breve', en: 'Sep 2026 to today · approved by the owners, launching soon' },
      metrics: [
        { value: '8', label: { pt: 'fases do planejamento original concluídas', en: 'phases of the original plan completed' } },
        { value: '5', label: { pt: 'melhorias extras, que surgiram do uso real da loja', en: 'extra improvements that came from real use of the shop' } },
        { value: '3', label: { pt: 'níveis de acesso para a equipe, com permissões por ação', en: 'team access levels, with per-action permissions' } },
      ],
      decisions: [
        {
          title: { pt: 'O webhook não é a fonte da verdade', en: 'The webhook is not the source of truth' },
          text: {
            pt: 'A assinatura do Mercado Pago é validada e, mesmo assim, o status é consultado na API deles antes de o pedido ser marcado como pago.',
            en: 'Mercado Pago\'s signature is validated, and even then the status is checked against their API before an order is marked as paid.',
          },
        },
        {
          title: { pt: 'Cupom sem corrida', en: 'Coupons without race conditions' },
          text: {
            pt: 'O uso de um cupom é debitado de forma atômica, dentro de uma transação, para que dois pedidos simultâneos não usem a última vaga de um cupom limitado.',
            en: 'Coupon usage is debited atomically inside a transaction, so two simultaneous orders cannot both take the last use of a limited coupon.',
          },
        },
        {
          title: { pt: 'Um pedido nunca muda depois de feito', en: 'An order never changes once placed' },
          text: {
            pt: 'Preço, nome do produto, endereço e cupom ficam gravados em cada pedido. Repreçar um produto ou excluir um cupom não altera o histórico.',
            en: 'Price, product name, address, and coupon are stored on each order. Repricing a product or deleting a coupon never changes the history.',
          },
        },
        {
          title: { pt: 'Autorização em duas camadas', en: 'Two layers of authorization' },
          text: {
            pt: 'As rotas são protegidas e cada ação no servidor confere de novo a permissão específica. Esconder um botão nunca é tratado como segurança.',
            en: 'Routes are protected, and every server action checks its specific permission again. Hiding a button is never treated as security.',
          },
        },
      ],
      learnings: [
        {
          pt: 'Planejar antes de codar (requisitos, casos de uso e modelagem) deixou as fases previsíveis e abriu espaço para encaixar o que surgiu no uso real.',
          en: 'Planning before coding (requirements, use cases, and data modeling) kept the phases predictable and left room for what came up in real use.',
        },
        {
          pt: 'Com pagamento, o servidor desconfia de tudo que vem de fora e confirma cada informação antes de agir.',
          en: 'With payments, the server distrusts everything from the outside and confirms each piece of information before acting.',
        },
      ],
    },
    description: {
      pt: 'Sistema web completo para uma confeitaria artesanal real: cardápio, pedidos online, pagamento por Pix e cartão via Mercado Pago e painel administrativo com níveis de acesso.',
      en: 'A full web system for a real artisan bakery: menu, online ordering, Pix and credit card payments via Mercado Pago, and an admin dashboard with role-based access.',
    },
    highlights: [
      { pt: 'Cardápio e pedidos online para uma loja real', en: 'Menu and online ordering for a real shop' },
      { pt: 'Pagamento por Pix e cartão via Mercado Pago', en: 'Pix and credit card payments via Mercado Pago' },
      { pt: 'Painel com níveis de acesso para atendente, gerente e proprietários', en: 'Dashboard with access levels for staff, managers, and owners' },
      { pt: 'Gestão de pedidos, avaliações, cupons de desconto e frete', en: 'Management of orders, reviews, discount coupons, and shipping' },
      { pt: 'Painel financeiro com despesas comparadas ao faturamento', en: 'Finance dashboard comparing expenses with revenue' },
    ],
    tags: ['TypeScript', 'Next.js', 'React', 'Tailwind CSS', 'PostgreSQL'],
    repoUrl: 'https://github.com/itsmariah/mistydoces',
    accent: '#8e6fb3',
    icon: CakeSlice,
    frame: 'browser',
    images: [
      img('mistydoces', 'mistydoces_landing.webp', 'Landing', 'Landing'),
      img('mistydoces', 'mistydoces_ladingdarkmode.webp', 'Landing no modo escuro', 'Landing in dark mode'),
      img('mistydoces', 'mistydoces_about.webp', 'Nossa história', 'Our story'),
      img('mistydoces', 'mistydoces_carrinho.webp', 'Carrinho', 'Cart'),
      img('mistydoces', 'mistydoces_dashboard.webp', 'Painel administrativo', 'Admin dashboard'),
    ],
  },
  {
    id: 'papele',
    name: 'Papelê',
    status: 'in-progress',
    story: {
      problem: {
        pt: 'Uma papelaria real precisava vender online sem depender de um gateway de pagamento por enquanto, mas sem abrir mão de controle: estoque reservado enquanto o cliente fala com a loja, histórico de cada pedido e uma equipe com permissões diferentes.',
        en: 'A real stationery shop needed to sell online without relying on a payment gateway for now, while keeping control: stock reserved while customers talk to the shop, a history of every order, and a team with different permissions.',
      },
      solution: {
        pt: 'Uma loja virtual em que o pedido é salvo no banco, com preço, frete e estoque calculados no servidor, e finalizado pelo WhatsApp. A equipe acompanha pedidos, estoque, produtos e clientes num painel com níveis de acesso.',
        en: 'An online store where each order is saved to the database, with prices, shipping, and stock calculated on the server, and then completed over WhatsApp. The team manages orders, stock, products, and customers in a dashboard with access levels.',
      },
      result: {
        pt: 'Catálogo, conta do cliente, carrinho, pedidos, estoque e painel administrativo já estão prontos. Os próximos passos são campanhas, relatórios e o lançamento com domínio próprio.',
        en: 'The catalog, customer accounts, cart, orders, stock, and admin dashboard are done. Next up are campaigns, reports, and launching on its own domain.',
      },
    },
    caseStudy: {
      role: { pt: 'Projeto individual para uma loja real: especificação, banco de dados e segurança, front-end e painel administrativo.', en: 'A solo project for a real shop: specification, database and security, front-end, and admin dashboard.' },
      period: { pt: 'Nov/2026 até hoje · 7 de 9 fases concluídas', en: 'Nov 2026 to today · 7 of 9 phases completed' },
      metrics: [
        { value: { pt: '7 de 9', en: '7 of 9' }, label: { pt: 'fases do roadmap concluídas', en: 'roadmap phases completed' } },
        { value: '20 min', label: { pt: 'de reserva de estoque por pedido, configurável', en: 'of stock reservation per order, configurable' } },
        { value: '7', label: { pt: 'perfis cobertos pelos testes automáticos de segurança do banco', en: 'user roles covered by automated database security tests' } },
      ],
      decisions: [
        {
          title: { pt: 'O servidor é a fonte da verdade', en: 'The server is the source of truth' },
          text: {
            pt: 'O carrinho guarda só id e quantidade. Preço, frete e estoque são recalculados por uma função SQL que confere tudo de novo dentro de uma transação.',
            en: 'The cart stores only ids and quantities. Prices, shipping, and stock are recalculated by a SQL function that checks everything again inside a transaction.',
          },
        },
        {
          title: { pt: 'Estoque que não conta em dobro', en: 'Stock that never counts twice' },
          text: {
            pt: 'Reservar, confirmar, cancelar e expirar são funções SQL que travam as linhas em ordem fixa. Confirmar ou cancelar duas vezes não mexe no estoque duas vezes.',
            en: 'Reserving, confirming, cancelling, and expiring are SQL functions that lock rows in a fixed order. Confirming or cancelling twice never changes stock twice.',
          },
        },
        {
          title: { pt: 'Segurança em três camadas', en: 'Security in three layers' },
          text: {
            pt: 'A rota, a ação no servidor e o próprio banco (Row Level Security) conferem a permissão. Os testes provam o que cada papel pode ver e fazer.',
            en: 'The route, the server action, and the database itself (Row Level Security) all check permissions. Tests prove what each role can see and do.',
          },
        },
        {
          title: { pt: 'Vitrine rápida, carrinho sempre atualizado', en: 'A fast storefront, an always up-to-date cart' },
          text: {
            pt: 'O catálogo fica em cache e é revalidado quando o painel muda produtos ou estoque. Carrinho e checkout sempre leem direto do banco.',
            en: 'The catalog is cached and revalidated when the dashboard changes products or stock. Cart and checkout always read straight from the database.',
          },
        },
      ],
      learnings: [
        {
          pt: 'Levar as regras de negócio para o banco torna a segurança verificável: dá para testar o que cada papel consegue fazer, em vez de confiar na interface.',
          en: 'Moving business rules into the database makes security verifiable: I can test what each role is able to do instead of trusting the interface.',
        },
        {
          pt: 'Escopo enxuto também é decisão: finalizar pelo WhatsApp, sem gateway, deixou o foco no que a loja mais precisava, estoque e controle.',
          en: 'A lean scope is a decision too: completing orders over WhatsApp, without a payment gateway, kept the focus on what the shop needed most: stock and control.',
        },
      ],
    },
    description: {
      pt: 'Loja virtual completa para uma papelaria real: catálogo com busca, carrinho, pedidos finalizados pelo WhatsApp, controle de estoque com reserva e painel administrativo com níveis de acesso.',
      en: 'A full online store for a real stationery shop: searchable catalog, cart, orders completed over WhatsApp, stock control with reservations, and an admin dashboard with role-based access.',
    },
    highlights: [
      { pt: 'Busca em português que ignora acentos e aceita palavras incompletas, com filtros e subcategorias', en: 'Portuguese full-text search that ignores accents and matches partial words, with filters and subcategories' },
      { pt: 'Carrinho sem login, frete por bairro e pedido enviado pelo WhatsApp a partir do pedido salvo', en: 'Cart without sign-in, shipping by neighborhood, and a WhatsApp message built from the saved order' },
      { pt: 'Reserva de estoque com prazo e baixa, cancelamento e ajustes feitos por funções SQL transacionais', en: 'Time-limited stock reservations, with confirmation, cancellation, and adjustments handled by transactional SQL functions' },
      { pt: 'Painel com quatro níveis de acesso e permissões por ação: pedidos, produtos, estoque, clientes e equipe', en: 'Dashboard with four access levels and per-action permissions: orders, products, stock, customers, and team' },
      { pt: 'Row Level Security em todas as tabelas, com testes automáticos por papel no GitHub Actions', en: 'Row Level Security on every table, with automated per-role tests on GitHub Actions' },
    ],
    tags: ['TypeScript', 'Next.js', 'React', 'Tailwind CSS', 'Supabase', 'PostgreSQL'],
    repoUrl: 'https://github.com/itsmariah/papele',
    accent: '#d63a3a',
    icon: PencilRuler,
    frame: 'browser',
    images: [
      img('papele', 'papele_landing.webp', 'Landing', 'Landing'),
      img('papele', 'papele_landing2.webp', 'Categorias e destaques', 'Categories and featured items'),
      img('papele', 'papele_produtos2.webp', 'Catálogo com filtros', 'Catalog with filters'),
      img('papele', 'papele_produto_individual.webp', 'Página do produto', 'Product page'),
      img('papele', 'papele_dashboard.webp', 'Painel: produtos e estoque', 'Dashboard: products and stock'),
      img('papele', 'papele_escala.webp', 'Painel: escala de folgas', 'Dashboard: staff days off'),
    ],
  },
  {
    id: 'barbearia',
    name: 'Barbearia Clássica',
    status: 'published',
    team: true,
    description: {
      pt: 'Site institucional para uma barbearia fictícia com página de serviços, galeria e formulário de agendamento online.',
      en: 'An institutional site for a fictional barbershop with a services page, gallery, and online booking form.',
    },
    highlights: [
      { pt: 'Página de serviços e galeria', en: 'Services page and gallery' },
      { pt: 'Formulário de agendamento online', en: 'Online booking form' },
    ],
    tags: ['HTML', 'CSS', 'JavaScript'],
    liveUrl: 'https://anitandonato.github.io/projeto-aplicacoes-para-internet',
    repoUrl: 'https://github.com/anitandonato/projeto-aplicacoes-para-internet',
    accent: '#7a5230',
    icon: Scissors,
    frame: 'browser',
    images: [
      img('barbearia', 'barbearia_landing.webp', 'Landing', 'Landing'),
      img('barbearia', 'barbearia_landing2.webp', 'Seção 2', 'Section 2'),
      img('barbearia', 'barbearia_agendamento.webp', 'Agendamento', 'Booking'),
    ],
  },
  {
    id: 'flappypy',
    name: 'FlappyPy',
    status: 'published',
    description: {
      pt: 'Um clone do clássico Flappy Bird feito em Python com Pygame, construído do zero como projeto de estudo de arquitetura de software aplicada a jogos.',
      en: 'A clone of the classic Flappy Bird built in Python with Pygame, built from scratch as a study project in software architecture applied to games.',
    },
    highlights: [
      { pt: 'Jogo completo com menu, configurações, pausa e ranking', en: 'Complete game with menu, settings, pause, and leaderboard' },
      { pt: 'Construído do zero para estudar arquitetura de software em jogos', en: 'Built from scratch to study software architecture in games' },
    ],
    tags: ['Python', 'Pygame'],
    repoUrl: 'https://github.com/itsmariah/flappypy',
    accent: '#3a8fd9',
    icon: Bird,
    frame: 'app',
    images: [
      img('flappypy', 'menu.png', 'Menu', 'Menu'),
      img('flappypy', 'game.png', 'Jogo', 'Gameplay'),
      img('flappypy', 'game3.png', 'Jogo 3', 'Gameplay 3'),
      img('flappypy', 'config.png', 'Configurações', 'Settings'),
      img('flappypy', 'ranking.png', 'Ranking', 'Leaderboard'),
    ],
  },
  {
    id: 'agenda',
    name: 'Agenda.AI',
    status: 'in-progress',
    description: {
      pt: 'Sistema web para cadastro de usuários e gerenciamento de agendamentos, simulando aplicações reais de serviços.',
      en: 'A web system for user registration and appointment management, simulating real-world service applications.',
    },
    highlights: [
      { pt: 'Cadastro de usuários', en: 'User registration' },
      { pt: 'Gerenciamento de agendamentos', en: 'Appointment management' },
    ],
    tags: ['TypeScript', 'JavaScript', 'CSS', 'React'],
    repoUrl: 'https://github.com/itsmariah/agenda.ai',
    accent: '#22863a',
    icon: CalendarDays,
    frame: 'browser',
    images: [],
  },
];
