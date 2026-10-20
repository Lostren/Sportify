# Sportify — Onde Paramos

Registro corrente da reconstrução. O [product-brief.md](./product-brief.md) define o
*porquê*, o [rebuild-plan.md](./rebuild-plan.md) o *como* e o
[data-model.md](./data-model.md) o *o quê*. Este diz **até onde chegamos**, e o
[backlog.md](./backlog.md) **o que vem agora**, em ordem.

Atualizado em 19 de outubro de 2026.

---

## 1. Status por fase

| Fase | Escopo | Status |
| --- | --- | --- |
| 0 — Fundação | Next.js, TS strict, Tailwind, ESLint/Prettier, Vitest, CI | Concluída |
| 1 — Domínio do quiz | Eixos, perguntas, catálogo, match, invariantes | Concluída |
| 2 — Auth | Banco, clients, middleware, telas de entrada | Concluída |
| 3 — Quiz e resultado | Telas, persistência, feedback | Concluída |
| 4 — Detalhe e perfil | Página do esporte, histórico | Concluída |
| 5 — Polimento | A11y, responsivo, metadados, deploy | Concluída — a jornada autenticada na nuvem fechou o último item (§4) |
| v2 — Locais | Pesquisa, carga, tela por CEP e mapa (issue #37) | No ar — falta a conferência manual da #48 e os esportes sem arquivo (§5) |
| v3 — Comunidade | Grupos abertos, horário, link de contato, cruzamento com os locais | **No ar** — migrations `010`–`012` aplicadas em produção em 20 de setembro de 2026 (§5) |
| Buddy — demo | "Chamar dupla" e a página do convite, aposta S4 | **No ar, e é mockup**: nenhuma tabela, nenhum dado real de parceiro (§5) |
| Entrada e volta — issue #64 | Cadastro curto, página inicial, quiz que não perde respostas, esporte ativo, locais por localização | **No ar** — PRs #65 a #68 e #70; migration `013` aplicada em produção em 24 de setembro de 2026 (§5) |
| Novo front-end — issue #71 | O design do Claude Design em todas as telas: tema claro, home em `/inicio`, Buddy Ticket na home, resultado em três cards, `/esportes` e `/resultados` | **No ar** — PR #72, mesclado em 24 de setembro de 2026, um commit por tela. O #73 serve as fontes do repositório, e o build não depende mais do Google Fonts. Em PR (#74): a home para quem já tem conta, fotos de esporte no quiz e o atalho para a home no resultado |

## 2. O que existe hoje

**Domínio (Fase 1).** `src/features/quiz/domain/` — eixos, 10 perguntas, derivação do
vetor do usuário e função de match, tudo TypeScript puro. `src/features/sports/catalog/`
— os 20 esportes, um arquivo por esporte. **28 testes** cobrem as invariantes que existem
por causa de um bug real: alcançabilidade, ausência de clones e de perguntas duplicadas.

A fronteira do domínio é imposta por lint (`no-restricted-imports` em
`eslint.config.mjs`), não por disciplina.

**Banco (Fase 2).** Supabase local via Docker, duas migrations aplicadas:

| Migration | Conteúdo |
| --- | --- |
| `20260804000001_extensions_and_cities.sql` | PostGIS, `cities` com RLS de leitura pública, seed das 4 cidades da Grande Vitória |
| `20260804000002_profiles.sql` | `profiles`, trigger `handle_new_user`, trigger de `updated_at`, RLS do próprio perfil |
| `20260828000003_quiz_submissions.sql` | `quiz_submissions`, trigger de imutabilidade, RLS verbo a verbo (Fase 3) |
| `20260908000004_grants_explicitos.sql` | Revoga antes de conceder nas três tabelas, e fecha os default privileges (Fase 5) |
| `20260908000005_perfil_editavel.sql` | `update` de `profiles` estreitado a `display_name`, `birth_year` e `city_id` (Fase 5) |
| `20260918000006_sports.sql` | `sports` só com o slug, leitura pública, seed dos 20 do catálogo (v2). Em produção desde 18 de setembro de 2026 |
| `20260918000007_locais.sql` | `sport_locations`, `city_sport_coverage` e a RPC `nearby_locations`, leitura pública para `anon` (v2). Em produção desde 18 de setembro de 2026 |
| `20260918000008_ramo_dos_locais.sql` | Coluna `kind` em `sport_locations` (`estabelecimento` ou `publico`) e `nearby_locations` devolvendo-a (v2, issue #37). Em produção desde 18 de setembro de 2026 |
| `20260919000009_cep_no_perfil.sql` | `profiles.postal_code` e o `update` estreitado para incluí-la, para a tela de locais abrir já listando (v2, issue #37). Em produção desde 19 de setembro de 2026 |

Três notas sobre as migrations. A primeira: as de Fase 2 ganharam o `grant` que faltava. RLS decide *quais linhas* uma role
enxerga; o `grant` decide *se ela alcança a tabela*. Sem ele o PostgREST recusava com
`permission denied for table cities` antes mesmo de avaliar a política — e a verificação
original não pegou porque foi feita como `postgres`, dono da tabela, que escapa das duas
checagens. O `grant` é mínimo e acompanha as políticas verbo a verbo: `select` em
`cities` para `anon` e `authenticated`; `select` e `update` em `profiles` só para
`authenticated`.

A segunda: **`quiz_submissions` não usa a política `for all`** que o `data-model.md`
prescrevia. `for all` cobre update e delete da linha inteira, o que contradiz a própria
frase "histórico imutável" da tabela — e `answers` cru só vale como registro de auditoria
enquanto for confiável. As políticas foram escritas verbo a verbo, sem delete (a linha
some por cascade com a conta), e a de update existe só para o widget 👍/🤔/👎. Duas
camadas abaixo dela impedem que vire reescrita do resultado: o grant é por coluna
(`grant update (feedback)`), então o Postgres recusa por falta de privilégio antes de
avaliar qualquer política; e um trigger `before update` compara a linha inteira em jsonb
menos `feedback` e recusa o resto, inclusive vindo de quem escapa da RLS — `service_role`
ou função `security definer`. O `data-model.md` §3 foi corrigido para refletir isso.

A terceira: **`profiles` ganhou o mesmo tratamento** na migration `005`, quando a
edição de perfil passou a existir. Até ali o `update` era da tabela inteira, o que
bastava enquanto não havia tela que escrevesse. Com a tela, a diferença passou a
importar: a política diz *quais linhas* a pessoa edita, nunca *quais colunas*, então
um token de sessão válido reescreveria `created_at` — que o perfil mostra como "por
aqui desde" — e `avatar_path`, que aponta para o storage, sem violar política
nenhuma. O grant agora nomeia as três colunas que a tela mexe. `updated_at` ficou de
fora de propósito: quem a escreve é o trigger, que roda depois e sobrescreve o que
viesse do cliente.

Tipos gerados do schema real em `src/lib/database.types.ts` — arquivo gerado, ignorado
pelo ESLint e pelo Prettier, nunca editado à mão.

**Acesso ao banco (Fase 2).** `src/lib/supabase/`:

| Arquivo | Papel |
| --- | --- |
| `env.ts` | Valida as duas variáveis na carga do módulo |
| `client.ts` | Client Components |
| `server.ts` | Server Components, Actions e Route Handlers — função por request, nunca singleton |
| `middleware.ts` | Renova a sessão e barra rota privada antes do render |

Mais `src/middleware.ts`, que é a entrada do Next e define o `matcher`.

Rotas privadas: `/quiz`, `/resultado`, `/perfil`. `/esporte/[slug]` fica pública de
propósito — é a superfície de busca do produto.

**Interface (Fase 2).** Os primeiros primitivos e a primeira tela real:

| Arquivo | Papel |
| --- | --- |
| `src/components/ui/button.tsx` | `primaria` e `secundaria`, com `focus-visible` explícito |
| `src/components/ui/field.tsx` | `TextField` e `SelectField`; ids saem do `name`, e `aria-invalid`/`aria-describedby` se ligam sozinhos |
| `src/features/auth/schemas.ts` | Zod do cadastro, espelhando as constraints da migration 002 |
| `src/features/auth/proximo.ts` | Sanea o parâmetro `proximo` — **9 testes** |
| `src/features/auth/mensagens.ts` | Traduz o código de erro que o callback põe na URL — **3 testes** |
| `src/lib/origem.ts` | A origem por onde o usuário chegou — **5 testes** |
| `src/features/auth/actions.ts` | `cadastrar`, `entrar`, `pedirRecuperacaoDeSenha`, `definirNovaSenha` |
| `src/features/auth/components/` | Os quatro formulários e o `BotaoDeSair` |
| `src/features/auth/queries.ts` | `usuarioAtual()` — sessão validada mais o nome do perfil |
| `src/features/cities/queries.ts` | `listarCidades()`, leitura pública |
| `src/app/auth/callback/route.ts` | Troca o código do e-mail pela sessão |
| `src/app/(auth)/` | Moldura e as quatro telas: cadastro, entrada, recuperação, nova senha |
| `src/app/page.tsx` | Landing, agora com estado de sessão — é onde o "Sair" mora até existir cabeçalho |

A action não insere em `profiles`: manda `display_name`, `birth_year` e `city_id` como
metadado do `signUp` e deixa o trigger criar o perfil na mesma transação da conta.

**Quiz e resultado (Fase 3).** O primeiro fluxo completo do produto:

| Arquivo | Papel |
| --- | --- |
| `src/features/quiz/domain/submissao.ts` | A forma do ranking dentro do banco e a volta dela — **6 testes** |
| `src/features/quiz/domain/profile.test.ts` | Fecha a última lacuna de teste do domínio — **9 testes** |
| `src/features/quiz/schemas.ts` | Zod das respostas e dos dois `jsonb` na leitura |
| `src/features/quiz/actions.ts` | `responderQuiz` e `avaliarResultado` |
| `src/features/quiz/queries.ts` | `ultimaSubmissao()` — lê, valida e reidrata |
| `src/features/quiz/components/quiz.tsx` | O passo a passo, uma pergunta por vez |
| `src/features/quiz/components/avaliacao.tsx` | O widget 👍/🤔/👎, Server Component |
| `src/app/(app)/layout.tsx` | Cabeçalho do app, com nome e "Sair" |
| `src/app/(app)/quiz/` e `(app)/resultado/` | As duas telas |

Quatro decisões que o código materializa:

- **O match é calculado no servidor.** No protótipo o algoritmo rodava no navegador:
  qualquer pessoa mudava o próprio resultado pelo console, e corrigir o modelo
  invalidava em silêncio tudo que já tinha sido mostrado.
- **`results` guarda o slug, nunca o esporte inteiro.** Copiar nome, texto e eixos para
  dentro da submissão congelaria uma cópia que nunca mais acompanha o repositório. O
  preço é reidratar na leitura — e slug que saiu do catálogo é descartado em silêncio,
  para o histórico antigo não quebrar quando o catálogo mudar.
- **O quiz funciona sem JavaScript.** Um `<noscript>` revela as dez perguntas de uma
  vez e some com os controles de navegação: a página fica mais feia e continua inteira.
- **A avaliação é Server Component.** Três botões de submit num `<form>` já mandam o
  valor do botão clicado, e a resposta atual vem do banco — não há estado de cliente
  para guardar. `/resultado` sai do build com 164 B de JS próprio.

**Detalhe e perfil (Fase 4).** As duas telas que faltavam para o produto fechar:

| Arquivo | Papel |
| --- | --- |
| `src/app/(publico)/layout.tsx` | Moldura sem sessão, para a rota poder ser estática |
| `src/app/(publico)/esporte/[slug]/` | As 20 páginas, geradas no build |
| `src/app/(app)/perfil/page.tsx` | Perfil e histórico de tentativas |
| `src/features/sports/components/eixos.tsx` | Os seis eixos em barras, usado pela pessoa e pelo esporte |
| `historicoDeSubmissoes()` em `features/quiz/queries.ts` | A leitura para a qual o índice da migration 003 existe |
| `perfilCompleto()` em `features/auth/queries.ts` | Nome, cidade e ano — o join que o cabeçalho não paga |

Na #71 esta tabela virou história: as páginas de esporte deram lugar a `/esportes` (com
redirecionamento permanente), o histórico saiu do perfil para `/resultados`
(`features/quiz/seus-resultados.ts`), o perfil passou a ler `perfilDaConta()`, e `eixos.tsx`,
`historicoDeSubmissoes()` e `perfilCompleto()` foram removidos.

Três decisões deste par de telas:

- **A página do esporte não fica sob `(app)`.** Aquela moldura lê a sessão, e ler a
  sessão torna a página dinâmica. Como é a única superfície de busca do produto e o
  conteúdo é igual para todo mundo, ela sai pronta do build — as 20 aparecem como SSG.
  O preço é o cabeçalho não cumprimentar quem já entrou.
- **O mesmo componente desenha os eixos da pessoa e os do esporte.** Não é economia de
  código: os dois são descritos no mesmo vocabulário, e ver os dois desenhados igual é
  o que torna a porcentagem conferível a olho.
- **O histórico mostra o pódio de cada tentativa.** Na Fase 4 só a mais recente abria,
  porque não havia URL para as outras. A Fase 5 criou essa URL.

**Permalink e edição (Fase 5).** As duas telas que o histórico e o perfil pediam:

| Arquivo | Papel |
| --- | --- |
| `src/features/quiz/components/resultado.tsx` | O resultado inteiro, para as duas rotas que o mostram |
| `src/app/(app)/resultado/[id]/` | O permalink de uma tentativa |
| `submissaoPorId()` e `idDaUltimaSubmissao()` em `features/quiz/queries.ts` | A leitura por id e a comparação com a mais recente |
| `esquemaDeIdDeSubmissao` em `features/quiz/schemas.ts` | Barra o segmento que não tem forma de uuid antes do banco |
| `src/app/(app)/perfil/editar/` | Nome, ano e cidade |
| `esquemaDePerfil` em `features/auth/schemas.ts` | Os mesmos três campos do cadastro, sem e-mail e senha |
| `atualizarPerfil` em `features/auth/actions.ts` | A escrita, restrita às três colunas pelo privilégio |
| `src/features/auth/components/formulario-perfil.tsx` | O formulário |

Quatro decisões deste par:

- **404 é a única recusa do permalink.** Id malformado, id inexistente e id de outra
  pessoa saem exatamente iguais. Distinguir "não existe" de "existe, mas não é sua"
  entregaria a quem tivesse uma lista de uuids a informação de quais tentativas existem
  no banco — é a mesma razão da mensagem única no login.
- **O id malformado é recusado pelo Zod, antes da consulta.** O Postgres não responde
  "nenhuma linha" a `id = 'quadribol'`: ele estoura com `invalid input syntax for type
  uuid`, e o 404 sairia como 500.
- **`/resultado` continua existindo, e não virou redirect para o permalink da última.**
  É o destino do POST do quiz, e uma URL estável para "o meu resultado de agora" é o que
  dá para guardar sem que ela envelheça sozinha. As duas rotas renderizam o mesmo
  componente; a diferença é que o permalink diz quando está mostrando uma tentativa
  antiga.
- **Os três campos do perfil são o mesmo objeto Zod do cadastro.** As faixas espelham as
  constraints de `profiles`, e duas cópias delas acabariam discordando entre si — e do
  banco. E-mail e senha ficam fora do formulário: trocar e-mail exige confirmar o novo
  endereço antes de ele valer, e a senha tem fluxo próprio.

**Acessibilidade e responsivo (Fase 5).** O que era intenção virou medida:

| Arquivo | Papel |
| --- | --- |
| `e2e/a11y.spec.ts` | axe-core em 10 telas, em dois viewports, mais teclado e foco |
| `playwright.config.ts` | Os projetos `a11y-mobile` (360 px) e `a11y-desktop` |
| `src/features/sports/components/eixos.tsx` | `dl` válido, e a barra virou `meter` com valor em texto |

Quatro problemas saíram da varredura, e nenhum era visível olhando a tela:

| Achado | O que era | O que custava |
| --- | --- | --- |
| `--color-text-3` reprovava o AA | `#6b7883` dava 4.36:1 sobre `surface` e 4.02:1 sobre `surface-raised`, contra os 4.5:1 exigidos. Virou `#7b8892`: 5.43 e 5.01 | É o token de todo o texto pequeno do produto — legenda, dica de campo, rótulo de eixo. Atravessou quatro fases sem ninguém notar, porque parece cinza de propósito |
| O `<dl>` dos eixos era markup inválido | `dt` e `dd` eram **netos** do `dl`, com um `div` de layout entre eles. As regras `definition-list` e `dlitem` do axe recusavam as duas coisas | `dt` fora do lugar deixa de ser termo de lista de definição: o leitor de tela lê seis rótulos soltos, sem o par que os liga aos valores |
| `/quiz` não tinha `h1` | A pergunta mora num `<legend>`, que não é cabeçalho, e a moldura só traz o logo. Nenhuma das duas coisas é título de página | Quem navega por cabeçalhos aterrissava na tela central do produto sem nada que dissesse onde estava |
| A barra de progresso não tinha nome acessível | Tinha `aria-valuenow` e `aria-valuetext`, que descrevem o **valor**. Nenhum dos dois descreve o **elemento** | O anúncio saía "barra de progresso, 30%", sem dizer 30% de quê |

E uma quinta coisa, que não violava regra nenhuma e por isso nenhuma ferramenta ia
apontar: **a posição no eixo só existia para quem enxerga.** O rótulo diz "mais em
grupo"; era a largura da barra que dizia *quanto*, e só para os olhos. Apareceu porque
consertar o `<dl>` obrigou a reescrever o componente de qualquer jeito.

Três decisões:

- **A suíte funcional roda num viewport só; a de a11y, em dois.** O que a primeira mede
  — Server Action, RLS, redirect — não muda com a largura da tela. O que muda com a
  largura é contraste, quebra de layout e alvo de toque, e é ali que os dois passes se
  pagam.
- **As regras `best-practice` do axe ficaram ligadas.** Entraram por sondagem: acusaram
  exatamente um problema real (`/quiz` sem `h1`) e nenhum falso positivo. Regra que só
  encontra coisa de verdade é rede, não ruído.
- **O `h1` de `/quiz` é invisível, e a barra dos eixos virou `meter`.** As duas correções
  podiam ter sido visuais e não foram: um título visível competiria com a pergunta, que
  é o que precisa carregar a atenção, e um número ao lado da barra encheria de dígito
  uma tela que já tem seis. `sr-only` e `aria-valuetext` resolvem para quem precisa sem
  cobrar de quem não precisa.

Quatro coisas que o código faz de propósito e não são óbvias na leitura:

- **`cadastrar` não insere em `profiles`.** Manda `display_name`, `birth_year` e
  `city_id` como metadado do `signUp` e deixa o trigger criar o perfil na mesma
  transação da conta.
- **A tela de cadastro é um oráculo de e-mail, e a de entrada não.** Desde que a
  confirmação foi desligada (§5), cadastrar com endereço já usado devolve "Esse e-mail
  já tem conta" — quem quiser saber se alguém tem conta aqui pergunta ao formulário. Com
  confirmação ligada isso não acontecia: o Supabase respondia a e-mail conhecido igual a
  um novo, de propósito. É o preço da troca, e foi pago de olhos abertos: a frase é
  genuinamente útil para quem esqueceu que já tinha conta, e trocá-la por uma genérica
  puniria o usuário legítimo para atrasar quem enumera endereços em lote. A tela de
  entrada continua sem revelar nada, porque lá a mensagem única não custa nada a ninguém.
- **Senha errada e e-mail inexistente dão a mesma mensagem.** Separar as duas
  transformaria a tela de login em um oráculo de "esse e-mail tem conta aqui?".
  A única exceção é `email_not_confirmed`, que sem mensagem própria prenderia o usuário
  para sempre tentando a senha certa.
- **Sair é POST, nunca link.** Um logout alcançável por GET é disparado por qualquer
  `<img>` em página de terceiro, e também por prefetch e crawler. E `signOut` roda em
  escopo global: quem clica em "Sair" num computador emprestado espera que a sessão
  morra ali, não só naquele navegador.
- **O callback recebe um código, nunca a frase.** `avisoDeLink` só traduz códigos
  conhecidos, então `/entrar?erro=…` não vira cartaz editável por quem mandar o link.

**Locais (v2, issue #37).** A base de locais reais saiu da pesquisa e já tem tela:

| Peça | Onde | Estado |
| --- | --- | --- |
| Pesquisa | `.claude/skills/pesquisa-locais/`, `scripts/locais/` | 47 arquivos em `data/locais/`, **961 locais** (839 públicos, 122 de estabelecimento) nas 4 cidades. Cobertura `parcial` em todos |
| Carga | `scripts/locais/carregar.ts` + `carga.ts`, `npm run db:locais` | SQL para o `psql`, como `postgres` — a migration 007 revoga escrita de todo papel da API. Idempotente pelo `id` imutável do arquivo (`source_external_id`) |
| Tela | `/locais/[esporte]`, `src/features/locations/` | "Ver perto de mim", pela localização do navegador, e a busca por CEP como alternativa. O CEP vai por Server Action, que o grava na conta de quem tem sessão e redireciona para `?cep=`; a localização vai no corpo da action, e nem a URL nem a conta a guardam (issue #64). Lista por distância com ramo, endereço, horário e site, e aviso vindo de `city_sport_coverage` |
| CEP → ponto | `data/ceps/*.json`, `scripts/locais/gerar-ceps.ts` | 14.172 CEPs com bairro e coordenada, do CNEFE do Censo 2022. Sem geocodificação externa: o projeto não usa Google nem Nominatim |
| Endereço no perfil | `profiles.postal_code` (migration 009), `src/features/locations/endereco.ts` | Um CEP por conta, opcional, que `/perfil/editar` edita e a busca de locais grava; a cidade da conta sai dele, pela mesma regra nos dois caminhos (`src/features/auth/endereco-da-conta.ts`). Com sessão, `/locais/[slug]` abre já listando a partir dele |
| Mapa | `src/features/locations/components/mapa-dos-locais.tsx` e `mapa.tsx` | MapLibre GL JS com tiles do OpenFreeMap, marcador por ramo, origem destacada e `fitBounds`. Carregado por `next/dynamic`, fora do First Load JS (issue #60, PR #61) |
| Grafia do bairro | `canonizarBairros` em `src/features/locations/ceps.ts` | O `DSC_LOCALIDADE` do CNEFE é texto livre e o arquivo não tem código de bairro, então a mesma rua aparece como "Consolacao" e "Consoacao". Duas regras conservadoras unificam 18 grafias (514 → 496); o campo do bairro é `<input list>`, que filtra digitando |

Três ramos alimentam os arquivos: `estabelecimento` (CNPJ da Receita + checagem na web),
`publico` (bases e programas das prefeituras) e a **busca direta por esporte**
(`buscar-direta.ts`), que existe porque os dois primeiros não veem escola de surf, ginásio de
escalada nem estúdio de yoga — CNAE de outro ramo, ou nenhum CNPJ. O que a busca direta acha
entra **sem CNPJ**, e aí o endereço da prova precisa de ponto no CNEFE da cidade, porque nada
mais garante que o local é de lá.

**O perfil guarda o CEP, e só ele.** `neighborhood` continua sem ninguém que a escreva: o
bairro sai do CEP em `data/ceps/*.json` na hora de ler (`pontoDoCep`), e gravá-lo junto seria
uma segunda cópia livre para discordar da primeira. Quem não sabe o próprio CEP escolhe o
bairro, e o que fica gravado é o CEP mais próximo do centro dos CEPs daquele bairro — o erro
que isso introduz é a metade do diâmetro de um bairro, pequeno perto do raio de 5 km. O CEP e
a cidade são conferidos um contra o outro: CEP de Vitória com Cariacica escolhida é recusado,
porque nenhum atributo HTML sabe de que cidade é um CEP.

**A carga em produção foi feita em 19 de setembro de 2026**, por conexão direta como `postgres`
no Supabase hospedado — a migration 007 revoga escrita de todo papel da API, então
`service_role` não serve. O banco lá tem **961 locais** (839 públicos, 122 de estabelecimento),
as 47 linhas de `city_sport_coverage` todas em `parcial`, e a RPC `nearby_locations` devolve 50
locais em 5 km da Praia do Canto. Conferido de fora em 20 de setembro contra
`https://sportify-cyan.vercel.app`: musculação pelo CEP 29055-350 lista, com o primeiro a 570 m.
O procedimento está no [`data/locais/README.md`](../data/locais/README.md). No ambiente local a
carga roda a cada e2e, pelo `setup-global`.

**Comunidade (v3).** Grupos abertos, com o que a `012` acrescentou para o ciclo fechar:

| Peça | Onde | Estado |
| --- | --- | --- |
| Dados | `src/features/community/queries.ts`, `domain/grupo.ts` | Seis leituras. `meusGrupos()` filtra por `user_id` de propósito — sem isso a RLS por participação devolve uma linha por pessoa de cada grupo meu |
| Telas | `(app)/comunidade/`, quatro rotas | Descobrir com filtro, criar, ver o grupo, editar. Toda a comunidade exige sessão (`rotas.ts`) |
| No perfil | `(app)/perfil/page.tsx` | "Seus grupos", acima do histórico do quiz |
| Cruzamento com a v2 | `groups.location_id` | A tela de locais leva ao formulário já apontando para a quadra, e a página do grupo mostra os outros grupos do mesmo local |

**"Seus grupos" no perfil é a única tela que mostra o papel.** A lista da comunidade busca
`meuPapel` em `meusGrupos()` e o descarta, porque saber que você administra um grupo não
ajuda a escolher grupo nenhum — ajuda a saber de que você é responsável, que é pergunta de
perfil. O rótulo é escrito na voz de quem lê ("Você administra", "Você participa") e de
propósito não é o crachá "Admin" da lista de membros, que fica ao lado do nome de outra
pessoa: um é responsabilidade, o outro é identificação. O `mostrarPapel` da
`ListaDeGrupos` é união discriminada, não booleano — pedir o papel de uma lista de
descoberta não compila.

**Buddy (aposta S4) — e é mockup, de propósito.** `/dupla` e o botão no resultado do quiz,
em `src/features/buddy/`. **Sem tabela, sem migration, sem Server Action e sem `'use
client'`**: os dois botões são `<a href>` em Server Component. São dois saltos de WhatsApp
diferentes, e separá-los é o ponto — do usuário para o amigo vai `wa.me/?text=` **sem
número**, porque quem escolhe o contato é a pessoa; do amigo para o local vai
`wa.me/<telefone>?text=` com a mensagem de agendamento pronta.

⚠️ **Os telefones e os benefícios são fictícios, e precisam continuar assim enquanto forem
inventados.** `sportify-cyan.vercel.app` é público: desconto anunciado em nome de um
estabelecimento real seria oferta que ninguém prometeu. O lado da oferta nunca foi ouvido —
é a issue #41.

## 3. Como rodar localmente

Requer Docker Desktop no ar.

```bash
npm install
cp .env.example .env.local     # e preencha com o que o passo seguinte imprimir
npm run db:start               # sobe o Supabase local (primeira vez baixa ~2 GB)
npm run dev
```

| Script | O que faz |
| --- | --- |
| `npm run db:start` / `db:stop` | Sobe e derruba o Supabase local |
| `npm run db:reset` | Recria o banco do zero e reaplica as migrations |
| `npm run db:types` | Regenera `src/lib/database.types.ts` a partir do schema |
| `npm run verify` | typecheck + lint + format + testes — o que o job `verify` do CI roda |
| `npm run e2e` | os 55 testes de ponta a ponta, num Chromium de verdade |

O painel local fica em `http://127.0.0.1:54323` e os e-mails enviados caem no Mailpit,
em `http://127.0.0.1:54324`. Nenhum e-mail sai da máquina em desenvolvimento.

O `npm run e2e` **recria o banco** antes de rodar (é o que o torna determinístico) e
sobe o build de produção, não o `next dev` — as 20 páginas de esporte só existem como
SSG depois do build. Quem está iterando num teste só pode usar `E2E_SKIP_DB_RESET=1`
para pular o reset e `E2E_DEV=1` para trocar o build pelo `next dev` e reaproveitar um
servidor já no ar.

A versão do `@playwright/test` está travada sem `^` de propósito: a versão do pacote
amarra o build do navegador, e um range flutuante troca o binário exigido — e portanto
invalida o cache do CI — sem ninguém pedir.

**Ainda não existe projeto na nuvem.** Ele entra na Fase 5, aplicando exatamente estas
mesmas migrations versionadas. As chaves do Supabase local são fixas e iguais em
qualquer instalação, portanto não são segredo; as da nuvem serão.

## 4. O que foi verificado, e como

Distinguir isto de "compila" importa: o protótipo também compilava.

| Afirmação | Como foi checada |
| --- | --- |
| As migrations aplicam do zero, em sequência | `db:reset` recria o banco e reaplica as três |
| RLS está ligado em `cities` e `profiles` | `pg_tables.rowsecurity` |
| O seed tem as 4 cidades | Consulta direta |
| Cadastro válido gera o perfil certo | Signup pela API de auth → perfil `Ana Souza / 1998 / Vitória` |
| Metadado inválido **não derruba o cadastro** | Signup com nome de 1 caractere, ano 1850 e `city_id` não-uuid → perfil `Atleta / null / null`, conta criada |
| Rota privada barra antes do render | Dev server: `/quiz`, `/resultado` e `/perfil/editar` respondem 307 para `/entrar?proximo=…` |
| Rota pública não é barrada | `/esporte/surf` não redireciona |
| Cadastro válido pela tela cria conta e perfil | POST sem JavaScript em `/cadastro` → 303 para `/quiz`, cookie `sb-…-auth-token` gravado, perfil `Ana Souza / 1998 / Vitória` |
| Entrada inválida não cria nada | Nome de 1 caractere, e-mail torto, senha curta, ano 1850 e cidade não-uuid → 200 com as cinco mensagens, `auth.users` intocado |
| `proximo` hostil não vira redirect aberto | `?proximo=//evil.com` → 303 para `/quiz`; `?proximo=/perfil` → 303 para `/perfil` |
| Rota privada libera para quem tem sessão | Com o cookie do cadastro, `/perfil` responde 404 (página da Fase 4) em vez de 307 |
| `authenticated` lê só o próprio perfil | PostgREST com o token da Ana devolve 1 das 4 linhas; como `anon`, `permission denied` |
| Login funciona e honra o `proximo` | 303 para `/quiz`; com `?proximo=/perfil`, para `/perfil`; com `?proximo=//evil.com`, de volta para `/quiz` |
| Login não vira oráculo de e-mail | Senha errada e e-mail inexistente devolvem a mesma frase |
| Quem tem sessão não vê a tela de entrada | `/entrar` com cookie responde 307 para `/quiz` |
| `/nova-senha` exige sessão | Sem cookie, 307 para `/entrar?proximo=%2Fnova-senha` |
| Callback recusa link sem código, com código inválido e com erro do provedor | 307 para `/entrar?erro=link-invalido` nos dois primeiros, `link-expirado` no terceiro |
| Texto forjado na query não vira mensagem | `/entrar?erro=Sua+conta+foi+bloqueada…` renderiza sem aviso nenhum |
| Recuperação completa, com e-mail de verdade | Pedido → Mailpit → link → callback → `/nova-senha` com sessão → nova senha → 303 `/quiz`; a senha antiga passa a ser recusada |
| Link de recuperação é de uso único e preso ao navegador | Aberto em outro navegador (sem o code-verifier do PKCE), vira `link-invalido`; reaberto no mesmo, `link-expirado` |
| Confirmação de cadastro fecha o ciclo *(histórico)* | Com `enable_confirmations = true`: tela "confira seu e-mail", login recusado até confirmar, link → callback → sessão em `/quiz`. Valeu da Fase 5 até 9 de setembro de 2026, quando a confirmação foi desligada (§5) |
| Sair encerra a sessão no servidor, não só no navegador | Cadastro → sair → login de novo deixa **1** linha em `auth.sessions`; sem revogação seriam 2 |
| RLS está ligada em `quiz_submissions` | `pg_class.relrowsecurity` |
| O grant de update é só de `feedback` | `information_schema.column_privileges`: `authenticated` tem `select`/`insert` em tudo e `update` só em `feedback`; `anon` não tem DML nenhum |
| Dá para gravar e ler a própria submissão | PostgREST com o token da Ana: POST 201, GET devolve a linha |
| Não dá para gravar submissão no nome de outro | POST com o `user_id` do Bruno → 403, `new row violates row-level security policy` |
| `anon` não alcança a tabela | GET sem token → 401, `permission denied for table quiz_submissions` |
| O widget de feedback funciona | `PATCH {"feedback":"good"}` → 204 |
| Valor de feedback fora do domínio é recusado | `PATCH {"feedback":"otimo"}` → 400, viola o check |
| Reescrever o resultado é recusado pelo privilégio | `PATCH {"answers":[…]}` → 403, `permission denied` — nem chega ao trigger |
| Apagar submissão é recusado | `DELETE` → 403; não existe política nem grant de delete |
| O trigger barra quem escapa da RLS | `update … set answers` como `postgres`, dono da tabela → exceção `quiz_submissions é histórico imutável`; `update … set feedback` na mesma sessão passa |
| `answers` fora do formato é recusado | Insert com `answers` string → viola `quiz_submissions_answers_check` |
| Apagar a conta apaga o histórico | `delete from auth.users` → a submissão some por cascade |
| O quiz sai inteiro no HTML, sem JavaScript | POST direto na Server Action: as 10 perguntas estão no HTML e o `<noscript>` que as revela também |
| Envio incompleto é recusado | POST com 1 resposta de 10 → volta a tela com "Responda todas as perguntas" |
| Índice inexistente é recusado | POST com opção 9 numa pergunta de 3 opções → mesma recusa |
| Envio válido grava e leva ao resultado | 303 para `/resultado`; a linha tem `answers` cru, `algo_version` e 20 matches |
| O resultado é o de quem está logado | Ana, que respondeu ter mar por perto, vê 20 matches; Bruno, que não, vê 16 e 4 excluídos — cada tela leu a própria linha |
| O filtro rígido aparece como recusa, nunca como recomendação | Sem acesso ao mar, kitesurf, skimboard, stand up paddle e surf saem para "Ficaram de fora" com o motivo |
| O widget de feedback grava e a tela confirma | POST `feedback=good` → 200 e "Anotado" no recarregamento |
| Refazer o quiz não apaga o anterior | Segunda submissão vira linha nova; a primeira mantém o `feedback` que já tinha |
| Quem nunca respondeu não recebe erro | `/resultado` sem submissão nenhuma → 307 para `/quiz` |
| As 20 páginas de esporte existem e são públicas | `next start`: as 20 respondem 200 sem cookie nenhum, e saem do build como SSG |
| Slug inventado é 404, não página vazia | `/esporte/quadribol` → 404 |
| A página traz título, canonical e o requisito rígido | `<title>Surf · Sportify</title>`, `rel="canonical"`, e o aviso de acesso ao mar — que não aparece em yoga |
| Nenhum link do resultado cai em 404 | Os 12 slugs linkados na tela de resultado respondem 200 |
| O perfil exige sessão | `/perfil` sem cookie → 307 para `/entrar?proximo=%2Fperfil` |
| O perfil mostra quem é, com cidade | Nome, `Vitória/ES` e ano de nascimento na tela |
| Quem nunca respondeu vê convite, não lista vazia | "ainda não respondeu o quiz", e o botão diz "Fazer", não "Refazer" |
| O histórico lista cada tentativa, da mais nova para a mais velha | Duas tentativas → dois pódios, só a primeira marcada "resultado atual" e só ela linkando para `/resultado` |
| A avaliação dada aparece no histórico | 🤔 gravado no resultado → "Mais ou menos" na linha correspondente |
| O permalink recusa tudo que não é seu, do mesmo jeito | `/resultado/<id de outro>`, `/resultado/<uuid inexistente>` e `/resultado/quadribol` respondem **404** os três; o do outro usuário não vaza nem o nome dele |
| `authenticated` só atualiza quatro colunas de `profiles` | `column_privileges`: `update` em `display_name`, `birth_year`, `city_id` e `postal_code` (esta desde a migration 009), e mais nada. PATCH em `created_at`, `avatar_path` e `neighborhood` pelo PostgREST, com o token da própria pessoa → **403** `42501` |
| A edição salva e o cabeçalho acompanha | Nome, ano e cidade novos aparecem em `/perfil` e no link do cabeçalho — que é Server Component e ficaria com o nome antigo sem o `revalidatePath` do layout |
| A landing reflete a sessão | Anônima mostra "Criar conta"/"Entrar"; com sessão, "Olá, Elena Rocha" e o `<form method="POST">` do Sair; depois de sair, volta ao estado anônimo e `/perfil` responde 307 |

A partir da Fase 5 boa parte desta tabela deixou de depender de alguém repetir os passos:
os **55** testes de `e2e/` cobrem cadastro sem confirmação, recuperação de senha de
ponta a ponta pelo Mailpit, renovação de token no middleware, quiz, resultado, avaliação,
histórico, permalink de tentativa (com os quatro negativos de autorização), edição de
perfil, as cinco rotas privadas, as páginas públicas, o `proximo` hostil, o oráculo de
login e a saída — num Chromium de verdade, contra o build de produção, a cada PR.

Dezoito deles são de acessibilidade: o axe-core contra WCAG 2.1 A e AA em dez telas,
mais as regras de boa prática, rodando em 360 px e no desktop; a ausência de rolagem
horizontal em cada uma; e duas coisas que o axe não alcança — a ordem do Tab com
indicador de foco visível, e o Tab não vazar para as perguntas escondidas do quiz.

O que isso **não** é: leitor de tela. O axe lê o DOM parado e encontra contraste, nome
acessível e markup inválido. Se o anúncio resultante é útil, se a ordem de leitura conta
a história certa, se o texto alternativo descreve a coisa certa — nada disso foi ouvido
por ninguém ainda.

Sete coisas que a suíte só conseguiu afirmar depois de errar, e que valem ficar
escritas:

| Achado | O que era |
| --- | --- |
| O `service_role` não abre as tabelas deste projeto | As migrations revogaram os grants padrão do Supabase: `role_table_grants` mostra `service_role` sem select, insert, update ou delete em `cities`, `profiles` e `quiz_submissions`. Os helpers de teste leem com a sessão do próprio usuário, pela mesma RLS do app — o que é uma asserção melhor, e não um contorno |
| O anunciador de rota do Next é um `<div role="alert">` vazio | `getByRole('alert')` sem escopo acha duas coisas na página e lê a errada. As asserções de mensagem são presas ao `<form>` |
| O `redirect_to` do e-mail viaja duplamente codificado | `decodeURIComponent` uma vez acerta por acaso; o teste lê o parâmetro pelo parser de URL |
| Sem privilégio o PostgREST responde 403, não 401 | O 401 da tabela acima é o que `anon` recebe: sem token, a recusa é de autenticação. Com um token válido e privilégio faltando, a resposta é 403 — e é essa que a edição de perfil produz |
| O `db reset` reinicia os containers, e a suíte começava antes de o auth voltar | Três execuções seguidas: duas verdes, a terceira com **30 falhas** iguais — `não consegui criar o usuário: {}` — e `502` na API de admin. Não era teste nem produto: o `globalSetup` reseta o banco, a CLI devolve o controle quando o comando termina e não quando o GoTrue volta a servir, e os testes entravam nessa janela. Ela normalmente fecha sozinha porque o `npm run build` demora mais que o boot; abre quando o build está quente. O `globalSetup` agora espera `/auth/v1/health` antes de liberar a suíte |
| O grupo de rádio põe **um** botão na ordem do Tab, não todos | O teste do quiz contava rádios alcançados e esperava três. As setas é que andam dentro do grupo; o Tab entra e sai dele uma vez. A asserção estava errada sobre o navegador, não sobre o app — virou "nada dentro de um passo escondido recebe foco", que é o risco de verdade |
| O `minLength` do campo impedia o teste de chegar ao servidor | Um nome de 1 caractere nunca era enviado: o navegador recusava o submit, e o teste media a validação do Chromium. `'  M  '` atravessa — cinco caracteres para o atributo, um depois do `trim()` do Zod — e é o único caso que prova que a recusa é nossa |

E o achado maior, que só a nuvem podia revelar — as migrations 001 a 003 **só concedem
privilégio, nunca revogam**, na suposição de que o não concedido não existe. É verdade no
Postgres do `supabase start` e falso no projeto da nuvem, cujos default privileges
entregam os verbos de escrita a `anon` e `service_role` em toda tabela nova de `public`.
Medido pelo PostgREST, com `anon`, logo após o `db push`:

| `anon` tentando `delete` | Local | Nuvem |
| --- | --- | --- |
| `profiles` | 401 (`42501 permission denied`) | **204**, zero linhas |
| `quiz_submissions` | 401 | **204** |
| `cities` | 401 | **204** |

Nada vazou nem foi apagado: a RLS está ligada nas três e nenhuma tem política permissiva
para esses verbos. Mas no local havia duas barreiras independentes — privilégio e
política — e na nuvem restava uma. A migration `004` fecha isso revogando antes de
conceder, o que também torna as migrations descritivas em vez de incrementais: o
privilégio de cada papel passa a ser o que está escrito no arquivo, e não o que o
ambiente resolveu entregar de brinde. O `alter default privileges` no fim existe para a
migration 005 não recriar o problema.

Na nuvem, depois do `db push` e do `config push`, foram conferidos pela API do próprio
projeto — não pela tela do painel, que diz o que pretende e não o que vale:

| Afirmação | Como foi checada |
| --- | --- |
| As quatro migrations aplicaram, e só elas | `supabase migration list`: `local` e `remote` casando nas quatro |
| `anon` lê `cities` | PostgREST devolve as 4 cidades sem token nenhum |
| `anon` não escreve em lugar nenhum | `delete` em `profiles`, `quiz_submissions` e `cities` → 401 `42501`, depois da migration 004 |
| A confirmação de e-mail está exigida lá *(histórico)* | `/auth/v1/settings`: `mailer_autoconfirm: false`. Valeu até 9 de setembro de 2026 |
| O cadastro está aberto | mesma resposta: `disable_signup: false` |
| O domínio serve o build | `/` e `/esporte/surf` em 200 sem cookie, `/quiz` em 307 |
| A migration `005` aplicou, e o privilégio na nuvem é o do arquivo | `migration list`: as cinco casando. `db dump --linked`: `profiles` com `select` e `update` só em `display_name`, `birth_year` e `city_id`; `quiz_submissions` com `update` só em `feedback`; o único grant de `anon` em qualquer das três é o `select` em `cities`. Lido do catálogo do banco remoto, não do painel — e cobre todo papel e todo verbo de uma vez, em vez de sondar coluna a coluna |
| O ciclo de e-mail fecha em produção *(histórico — o cadastro não manda mais e-mail)* | Cadastro real em `/cadastro` → tela "Confira seu e-mail" → link recebido numa caixa de verdade → aterrissagem em `/quiz`, logado. É o que prova a allowlist: fora dela, o Supabase teria trocado o destino pelo `site_url` em silêncio |

Depois de a Fase 5 subir — as duas telas novas e a migration `005` —, o ambiente de
produção passou por um check delimitado. Não são os 55 testes rodando contra a nuvem:
isso sujaria o banco e dependeria de rede. É o conjunto mínimo que sustenta a frase "o
produto no ar funciona", que o E2E local **não** sustenta sozinho — foi exatamente
assim que o problema dos grants atravessou a suíte inteira.

| Afirmação | Como foi checada |
| --- | --- |
| RLS está ligada nas três tabelas, lá | `db dump --linked`: `enable row level security` nas três |
| As seis políticas existem, verbo a verbo | O dump traz 6 `create policy`, nenhuma `for all` e nenhuma de `delete` — a linha só some por cascade |
| Os três triggers de defesa estão lá | `handle_new_user`, `set_updated_at` e `quiz_submissions_immutable` no dump |
| Os default privileges **de tabela** continuam fechados | Lido de `pg_default_acl` em produção, em 16 de setembro de 2026 ([rollback.md](./rollback.md) §7.8): em `public`, para `postgres`, a regra de tabela tem só o dono — tabela nova não nasce alcançável. Esta linha dizia antes "9 `alter default privileges` no dump", e **contagem de comando não prova estado**: o `pg_dump` escreve default ACL só como `GRANT`, e o `REVOKE` da `004` não viaja. A conclusão estava certa; a evidência citada não a sustentava. E ela vale só para tabelas: as regras de **sequence** e de **função** seguem abertas para `anon`, `authenticated` e `service_role` (issue #31) |
| `anon` lê `cities` e não escreve em lugar nenhum | GET devolve as 4 cidades; `delete` em `profiles`, `quiz_submissions` e `cities` → 401 nos três |
| O cadastro está aberto | `/auth/v1/settings`: `disable_signup: false` |
| As guardas de rota valem no domínio, inclusive nas telas novas | Sem cookie: `/quiz`, `/resultado`, `/resultado/[id]`, `/perfil`, `/perfil/editar` e `/nova-senha` → 307 com o `proximo` certo; `/` e `/esporte/surf` → 200; slug inventado → 404 |
| O permalink não vira oráculo nem para quem está de fora | `/resultado/quadribol` sem sessão responde 307 para `/entrar`, não 404: o middleware decide antes, então quem não entrou não descobre se o id existe |
| A nuvem deixou de exigir confirmação, junto com o local | Depois do `config push` de 9 de setembro de 2026 — cujo diff trouxe exatamente uma linha, `enable_confirmations` de `true` para `false` —, `/auth/v1/settings` responde `mailer_autoconfirm: true`. Os dois ambientes voltaram a concordar |

O que aquele check não cobria era o produto funcionando **com uma conta de verdade** —
e era a última coisa que separava "a suíte local está verde" de "o produto no ar
funciona". Era cara enquanto o cadastro dependia de confirmação por e-mail; com a
confirmação desligada (§5) passou a custar um minuto, e em **9 de setembro de 2026** os
seis passos do [deploy.md §8](./deploy.md) foram percorridos em produção:

| Afirmação | Como foi checada |
| --- | --- |
| O cadastro real entra direto, sem passo de e-mail | `/cadastro` no domínio, com endereço novo → `/quiz` logado. A tela "Confira seu e-mail" não chega a renderizar. É o `mailer_autoconfirm: true` valendo no produto, e não só no `/auth/v1/settings` |
| O perfil nasce com a conta, na nuvem | `/perfil` logo depois do cadastro traz nome, cidade e ano — o trigger `handle_new_user` rodou lá, na mesma transação |
| O quiz sai inteiro e grava | As dez perguntas estão no HTML da página em produção; responder leva a `/resultado` com o pódio de três |
| A avaliação persiste, e não só na tela | 👍 → "Anotado.", e **depois do reload** o botão continua com `aria-pressed="true"`: a linha foi atualizada no banco da nuvem, pelo grant de coluna da migration 003 |
| O histórico mostra a tentativa, com a avaliação | `/perfil` com uma tentativa, marcada "resultado atual" e com "Fez sentido" ao lado |
| O resultado aberto pelo histórico é o mesmo | O pódio de `/resultado` bate item a item com o que o histórico desenha |
| A edição de perfil salva na nuvem | Nome, ano e cidade trocados em `/perfil/editar` → "Perfil salvo.", e `/perfil` mostra `Marina da Nuvem`, `Serra/ES`, `nascido em 1990`. **É o exercício da migration `005` com sessão de verdade**: grant de coluna errado lá apareceria aqui como recusa, e não apareceu |
| O cabeçalho acompanha a edição | O link do cabeçalho passa a mostrar o nome novo — o `revalidatePath` do layout valendo em produção, não só no E2E |
| Refazer não apaga, em produção | Segunda tentativa vira linha nova e assume "resultado atual"; a primeira continua no histórico, com o mesmo pódio e o 👍 que já tinha. É a imutabilidade de `quiz_submissions` medida na nuvem |
| O permalink da tentativa antiga abre, e se anuncia | "Ver esta tentativa" → `/resultado/<uuid>` em 200, com o aviso "não é a sua tentativa mais recente" e o pódio de então, não o de agora |
| O permalink continua recusando o que não é seu | Com sessão de verdade: `/resultado/quadribol` e `/resultado/<uuid inexistente>` respondem **404** os dois |
| Sair encerra e a guarda volta a valer | "Sair" leva à landing; `/perfil` em seguida vai para `/entrar?proximo=%2Fperfil` |

Foram percorridos num Chromium de verdade, dirigido por um script de uma vez só — não à
mão, e não pela suíte: `npm run e2e` continua rodando só contra o Supabase local, que é
a escolha registrada no §6. O script mora em `.playwright/nuvem/` (fora do controle de
versão) e a conta que ele criou, `jornada-nuvem-20260909221845@example.com`, ficou no
projeto de produção — some pelo painel de Authentication quando incomodar.

O que a jornada **não** cobre: recuperação de senha na nuvem, que é o único caminho que
ainda manda e-mail e por isso continua verificado só no local, pelo Mailpit.

A confirmação de e-mail foi desligada em 9 de setembro de 2026 (§5). O que foi medido
depois, no local:

| Afirmação | Como foi checada |
| --- | --- |
| O GoTrue de fato parou de exigir confirmação | `GOTRUE_MAILER_AUTOCONFIRM=true` no container do auth — e só depois de `db:stop`/`db:start`: o `db:reset` sozinho não re-renderiza o env, e a armadilha vale nos dois sentidos |
| O signup devolve sessão na hora | API de auth: resposta **com** `access_token` e `confirmation_sent_at` nulo |
| Nenhum e-mail sai no cadastro | O Mailpit não tem mensagem para o endereço depois do cadastro concluído |
| E-mail já cadastrado passa a devolver erro próprio | Segundo signup no mesmo endereço → 422 `user_already_exists`. É o oráculo descrito no §2, medido em vez de suposto |
| A recuperação de senha continua fechando o ciclo | Pedido → Mailpit → link → `/nova-senha` com sessão → nova senha → `/quiz`; a senha antiga passa a ser recusada. Agora no E2E, não mais só à mão |

A renovação de token no middleware, que era a pendência mais antiga do projeto, passou a
ter teste. A receita óbvia é impossível — esperar `jwt_expiry = 3600` passar dentro de um
teste —, e baixar o `jwt_expiry` do `config.toml` mudaria o ambiente da suíte inteira
para exercitar um caminho só. O que funciona é outra coisa: o `@supabase/ssr` decide se a
sessão venceu pelo campo `expires_at` **do cookie**, não relendo o JWT. Reescrever esse
campo para o passado produz o mesmo estado que uma hora de espera, sem forjar token
nenhum — o `access_token` continua assinado e íntegro, e o `refresh_token` continua
válido.

| Afirmação | Como foi checada |
| --- | --- |
| Token vencido é renovado na navegação | `/perfil` abre, e o `access_token` do cookie **rotacionou**. A segunda metade é o que importa: sem ela o teste passaria com um token ainda válido, provando só que a página abre |
| A renovação sobrevive à request que redireciona | `/entrar` com sessão renova e redireciona na mesma passagem. É o caso para o qual `redirecionarPreservandoCookies` existe: um `NextResponse.redirect` novo nasce sem os cookies que o `setAll` acabou de gravar, e devolver o redirect puro descartaria o token novo — logout aleatório de quem navegou na hora errada. A defesa estava escrita desde a Fase 2 e nunca tinha sido exercitada |
| Sessão irrecuperável cai no login | Com `refresh_token` inválido, `/perfil` responde 307 para `/entrar?proximo=%2Fperfil`. Sem este caso, os dois acima passariam mesmo que o middleware tivesse parado de checar qualquer coisa |

E um vermelho que a suíte não causou, mas expôs: o job `verify` do CI estava quebrado
desde a Fase 2. O `env.ts` valida as variáveis do Supabase na carga do módulo, e sem elas
o `npm run build` morre em "Collecting page data" — nas duas últimas execuções antes
desta. Nada no build fala com o Supabase (as páginas de esporte saem do catálogo
versionado, e toda tela que lê o banco é dinâmica), então valores de fachada bastam para
o job; quem exercita o app contra um Supabase de verdade é o job `e2e`.
| A CLI 2.111.0 lê mesmo `[remotes.<nome>]` | Dois controles: tabela inventada (`[zzz_nao_existe]`) passa batido, mas `site_url = 12345` dentro de `[remotes.producao.auth]` derruba o parse com `ProjectConfigParseError`. Se `remotes` fosse ignorado, os dois teriam passado |
| A confirmação de e-mail está de fato ligada no local *(histórico — hoje está desligada)* | `GOTRUE_MAILER_AUTOCONFIRM=false` no container do auth — e só depois de `db:stop`/`db:start`: o `db:reset` sozinho reaplica as migrations mas não re-renderiza o env do GoTrue |
| Com confirmação ligada, o signup não devolve sessão *(histórico)* | API de auth: resposta sem `access_token`, com `id` e `confirmation_sent_at` |
| Login antes de confirmar é recusado com código próprio | `email_not_confirmed` — o único caso em que a tela de entrada não usa a mensagem única |
| O perfil nasce mesmo sem sessão | Trigger cria `Ana Souza / 1998 / Vitória` com `email_confirmed_at` nulo |
| A tela de cadastro renderiza o ramo certo *(histórico)* | POST sem JavaScript → **200 com "Confira seu e-mail"**, não mais 303 para `/quiz`; o cookie de code-verifier do PKCE é gravado |
| O link do e-mail carrega o destino da Server Action | `redirect_to=http://127.0.0.1:3000/auth/callback?proximo=%2Fquiz` — passou pela allowlist em vez de ser trocado pelo `site_url` |
| Confirmar fecha o ciclo inteiro *(histórico)* | Seguindo o link com o mesmo navegador: destino final `/quiz` em 200, `/perfil` 200 com cookie e 307 sem, e o login com senha passa a devolver `access_token` |

O item do metadado inválido é o que mais importa no trigger. Qualquer exceção dentro dele aborta o
`insert` em `auth.users` e derruba o cadastro inteiro — por isso a função saneia os
metadados em vez de confiar neles.

## 5. Próximo passo

O escopo da v1 está de pé: criar conta, responder o quiz, ver o resultado, avaliá-lo,
ler sobre o esporte e voltar ao histórico. **A Fase 5 fechou em 9 de setembro de 2026**,
e os seis itens abaixo estão todos riscados — o último caiu com a jornada autenticada na
nuvem (§4). O que vier daqui em diante é escopo novo, não conclusão da v1.

A ordem abaixo foi revista depois de uma revisão cruzada com outro modelo, que discordou
de duas coisas e tinha razão nas duas: deploy é risco de integração externa e não
acabamento, então sobe para o começo; e o harness de teste deve cobrir o caminho crítico
de hoje antes de aparecerem telas novas, para os testes serem **estendidos** e não
reescritos. Se adicionar tela obriga a reescrever o E2E, o E2E está acoplado demais à
implementação.

1. ~~`tsconfig.tsbuildinfo` fora do controle de versão~~ — **feito**.
2. ~~**Nuvem e preview**~~ — **feito**. Projeto `fwveqgtatklrgfaeamfx` em `sa-east-1`,
   deploy em `https://sportify-cyan.vercel.app`, as quatro migrations aplicadas, config
   de auth empurrado a partir do `[remotes.producao]`. Smoke test completo, inclusive o
   ciclo real de e-mail — o link chega numa caixa de verdade e aterrissa em `/quiz`.
3. ~~**Playwright no CI**, com `db reset` e fixtures determinísticas~~ — **feito**:
   19 testes cobrindo cadastro com confirmação, quiz, resultado, avaliação, histórico e
   as guardas de rota, mais um job próprio no CI que sobe o Supabase em containers.
4. ~~**`/perfil/editar` e `/resultado/[id]`**, em lockstep com os testes~~ — **feito**.
   Os quatro negativos do permalink entraram junto (id de outro usuário, sem sessão, id
   malformado e id inexistente), e a suíte foi de 19 para 32 testes. A edição trouxe
   também a migration `005`: com tela que escreve em `profiles`, o grant de tabela
   deixou de ser suficiente.
5. ~~**Acessibilidade e responsivo** de verdade, com asserções automáticas de a11y e
   mais de uma viewport~~ — **feito**. 18 testes novos: axe-core em dez telas, dois
   viewports, teclado e foco. Quatro problemas reais saíram daí, e o maior era um token
   de cor que reprovava o AA desde a Fase 0.
6. ~~**Release em produção**~~ — a tarefa que faltava está **feita**: a jornada
   autenticada foi percorrida na nuvem em 9 de setembro de 2026, e as doze afirmações
   que ela produziu estão no §4. Cadastro real sem passo de e-mail, quiz, resultado,
   avaliação que sobrevive ao reload, histórico, permalink da tentativa antiga com os
   dois negativos, edição de perfil pela migration `005` e saída — tudo contra o
   domínio, com uma conta de verdade.

   Com isso a Fase 5 fecha. O domínio serve o `main`, as cinco migrations estão
   aplicadas, o `config push` da confirmação foi feito, o check sem sessão passou e a
   jornada com sessão também. **Chamar a v1 de pronta é só decisão** — não falta
   verificação nenhuma para tomá-la, e o §6 não tem mais nada além de dívida conhecida.

### v2 — locais (issue #37), em 20 de setembro de 2026

**A v2 está de pé e no ar.** Pesquisa, carga, tela e mapa estão no `main`, e o banco de
produção tem os locais — a tela hospedada lista de verdade. O caminho inteiro percorreu
dezesseis PRs, do #44 ao #61, entre 18 e 19 de setembro de 2026.

O que já fechou:

- ~~**Pesquisa.**~~ 47 arquivos em `data/locais/`, 961 locais nas 4 cidades, por três ramos
  (estabelecimento, público e busca direta por esporte).
- ~~**Carga.**~~ Idempotente pelo `id` do arquivo. **Em produção desde 19 de setembro de
  2026**, com 961 locais (§2).
- ~~**Tela.**~~ `/locais/[esporte]`, busca por CEP, distância, ramo e aviso de cobertura.
- ~~**Endereço no cadastro.**~~ `profiles.postal_code` (migration `009`); o cadastro e
  `/perfil/editar` o pedem por dois caminhos, e com sessão a tela abre já listando.
  `neighborhood` segue sem escrita, por decisão: o bairro é derivado do CEP na leitura.
- ~~**Mapa.**~~ [#60](https://github.com/Lostren/Sportify/issues/60), fechada pelo PR #61,
  mesclado em 19 de setembro de 2026.

O que falta, em ordem:

1. **Conferência manual da [#48](https://github.com/Lostren/Sportify/issues/48)**, 62 itens da
   busca direta (9 sem ponto no CNEFE, 23 escolas de praia, 30 sem endereço), entregue aos
   poucos pelo mantenedor. Faltam duas peças para o resultado virar arquivo, e **nenhuma das
   duas existe**: o script que aplica a conferência ao cache e um campo de coordenada na
   curadoria.
2. **Esportes sem arquivo**, sobretudo os de água (surf, kite, SUP, skimboard), escalada e
   Cariacica inteira. O motivo está medido, não suposto: CNAE de outro ramo, ausência de CNPJ
   e pico ou praia serem tipo `area`, que a skill deixa de fora sem ponto de acesso.
3. **Ponto manual da Estação Cidadania de Cariacica**, que resolve skate, corrida e dança
   de uma vez.
4. **`location_reports`** (correção de local pelo usuário), prevista na migration 007 e sem
   tela nenhuma — é a issue [#40](https://github.com/Lostren/Sportify/issues/40) junto com
   `closed_at` e a cobertura.
5. **Percursos como linha** ([#43](https://github.com/Lostren/Sportify/issues/43)): ciclovia e
   orla entram hoje como um ponto de referência, e a `sport_locations` só guarda
   `geography(point)`.

Até 19 de setembro de 2026, esta seção terminava afirmando que mapa era "fora de escopo por
decisão, não por falta de tempo". **Estava errado, e contradizia o próprio brief:** o `product-brief.md:169`
traz "locais reais **no mapa**" como a entrega da v2 desde sempre. A decisão real era outra e
muito mais estreita — recusar OSM, MapTiler ou Google como **fonte de tile**, tomada dentro da
#37 —, e ao ser escrita aqui virou uma decisão de produto que ninguém chegou a tomar. Fica o
registro de como aconteceu, porque o modo de errar é mais útil que o erro.

O mapa em si: MapLibre GL JS com tiles do OpenFreeMap (estilo Positron), marcador por local com
a cor do ramo, origem destacada, enquadramento sobre origem e locais, e carga por `next/dynamic`
para ficar fora do First Load JS — a rota segue em 108 kB, e os 276 KB do mapa só descem depois
que a página aparece. Cinco testes e2e afirmam **DOM**, nunca pixel do canvas, e o axe passa nas
duas larguras com o mapa na tela.

**O `maplibre-gl` está preso em `^5.24.0` de propósito, e subir para a 6 quebra o mapa.** A 6.x
distribui o worker como módulo ES à parte (`maplibre-gl-worker.mjs`, que ainda importa um
`maplibre-gl-shared.mjs` irmão), e o bundler do Next não emite nenhum dos dois: o worker nasce
mudo, os pedidos de tile entram e nunca voltam, nenhum `.pbf` é requisitado — e **o MapLibre não
emite erro nenhum**. O sintoma é um retângulo cinza calado, que já custou semanas uma vez. O
teste `o mapa pede tile vetorial de verdade` existe para pegar exatamente essa regressão, e foi
visto falhar na 6.10.0 e passar na 5.24.0 antes de entrar na suíte.

### v3 — comunidade, em 20 de setembro de 2026

**A v3 está de pé e no ar.** Três migrations em produção (`010`, `011`, `012`), quatro
telas e a camada de dados, num PR ([#62](https://github.com/Lostren/Sportify/pull/62))
mais dois commits diretos na `main`.

O que ela entrega: descobrir um grupo com filtro por esporte, cidade e nível; entrar e
sair sozinho; ver quem está lá; saber quando o grupo treina; e falar com ele. Grupo é
**aberto** — qualquer conta autenticada descobre e entra, sem aprovação (`data-model.md`
§8, decisão A).

O que o banco ganhou:

- `010` — `groups`, `group_members`, `is_member()`, `is_admin()`, o trigger
  `add_creator_as_admin()`, a view `group_stats` e a RLS de grupo aberto;
- `011` — `shares_group_with()` e a view `public_profiles`;
- `012` — `description`, `contact_url`, `meets_days` e `meets_time` em `groups`.

**A `012` não estava no plano, e é a decisão de produto desta etapa.** A v3 como o §9 do
`data-model.md` a desenhava não fechava o ciclo: dava para descobrir um grupo, entrar e
ver uma lista de nomes — e não havia como combinar de aparecer. O plano jogava isso para
o chat da v4, que é a peça mais cara e a que mais encosta no escopo negativo do brief §5
("não é rede social"). A `012` resolve por outro caminho: o grupo diz quando treina e
aponta para onde ele já conversa. A pesquisa da expansão sustenta a escolha — o grupo
informal mais bem estudado da região não tem estrutura institucional e já vive no
WhatsApp. **Chat continua no plano; deixou de ser pré-requisito para a v3 servir.**

O cruzamento com a v2, que é o que nenhum concorrente genérico copia: `groups.location_id`
referencia `sport_locations`, a tela de locais leva ao formulário já apontando para a
quadra (`/comunidade/novo?local=<id>`), e a página do grupo mostra os outros grupos do
mesmo local. Onde não há local, o grupo fica na cidade e a interface degrada.

**Um defeito de produção saiu daqui.** Construindo o formulário apareceu que um `<select>`
controlado não sobrevive ao reset de formulário do React 19 — em `/perfil/editar`, quem
trocava de cidade e errava o CEP via a cidade voltar sozinha, pronta para ser salva
errada. Estava no ar desde a migration `005`. Conserto em `useSelectDoServidor`, com
regressão em `e2e/perfil.spec.ts`.

**O perfil passou a mostrar os grupos** (`a49a443`), fechando o buraco que a v3 abriu: a
comunidade existia e `/perfil` ainda mostrava só nome, cidade e histórico do quiz. Zero
migration e zero consulta nova — `meusGrupos()` já existia e passou a ser chamada de mais
um lugar. Os grupos vêm **antes** do histórico porque grupo é compromisso em aberto
("sábado, 7h") e o histórico é registro do que já passou. Detalhe do papel no §2.

O que falta, em ordem:

1. **Validar se interação dentro do grupo vale a pena** — decisão do mantenedor, em
   sessão própria. A hipótese registrada é que não: o WhatsApp vai ser a conversa de
   qualquer jeito, e o Sportify ganha mais sendo a descoberta que leva até lá.
2. **Os rádios de endereço do cadastro** têm o mesmo mecanismo de reset do `<select>`
   (`defaultChecked` em vez de `defaultSelected`). Não foi verificado nem consertado.
3. **Promover outra pessoa a admin** não tem tela, e por isso o último admin pode sair e
   deixar o grupo sem quem o edite. O `verifica-banco.sql` vigia o estado
   (`B-reverso|public.groups|sem-admin`); o app não o impede.
4. **`avatar_path` está em `public_profiles` e ninguém o escreve** — o bucket `avatars` é
   migration de v4. A decisão C promete foto que a v3 ainda não mostra.

### Buddy — a demo da S4, em 20 de setembro de 2026

A terceira pergunta do produto ganhou tela, no PR
[#63](https://github.com/Lostren/Sportify/pull/63): o quiz responde "qual esporte combina
comigo", os locais respondem "onde praticar perto de casa", e faltava **"com quem ir na
primeira vez"** — que, segundo a S4, é a que mais trava.

**É mockup de frontend, por decisão do mantenedor, e está no ar.** Detalhe técnico no §2.

Duas coisas para não esquecer antes da apresentação:

1. **Os telefones são fictícios**, então o último clique mostra o aviso de número inválido
   do WhatsApp. Trocar o campo `telefone` de um local por um número real faz o fluxo
   completar na demo.
2. **O "benefício conjunto" é a única parte da S4 que depende de terceiro dizer sim.** É a
   issue #41, e ninguém do lado da oferta foi ouvido. Enquanto for invenção, o nome do
   estabelecimento também precisa ser.

**A S4 nunca passou por ataque nem por validação** — não há entrada em
`product-expansion/decision-log/` para ela, diferente da S3, que foi atacada duas vezes. O
"K-factor positivo" que os documentos prometem é afirmação, não medida. A tela existe para
a demo; a aposta continua sem evidência.

### Entrada e volta — issue #64, em 22 de setembro de 2026

A primeira leva do plano de UX (`docs/ux/08-plano.md`) que muda comportamento sem esperar o
redesenho das telas. Cinco PRs, um por bloco da issue, e com eles os 33 critérios estão
cobertos:

- **[#65](https://github.com/Lostren/Sportify/pull/65) — cadastro e perfil (critérios 1 a
  5).** O cadastro pede só nome, e-mail e senha. No perfil, ano e CEP são opcionais, o CEP é
  o único dado de endereço e a cidade da conta é a do CEP. A alternativa "Não sei meu CEP",
  que pedia o bairro, saiu.
- **[#66](https://github.com/Lostren/Sportify/pull/66) — entrada e destinos (6 a 15).** Uma
  regra só de **página inicial**: o resultado mais recente, para quem tem um, ou o quiz
  (`src/features/auth/pagina-inicial.ts`). Ela é o destino de entrar sem destino guardado,
  das telas de entrada abertas com sessão, do logo (que aponta para `/inicio`, resolvido no
  middleware), do destino descartado por segurança e do fim da troca de senha. Destino
  guardado vence. **Sem sessão, a tela privada leva a `/cadastro?proximo=…`**, e não mais a
  `/entrar`: as linhas do §4 que falam em `/entrar?proximo=` descrevem o comportamento de
  antes. O middleware também deixou de redirecionar Server Action, porque o POST
  redirecionado caía numa rota que não conhecia a action; cada action responde por si sem
  sessão.
- **[#67](https://github.com/Lostren/Sportify/pull/67) — quiz (16 a 20).** As respostas em
  andamento ficam no `localStorage`, pelo id da pergunta, e o quiz retoma na primeira sem
  resposta. O resultado atual as apaga quando são as mesmas da submissão que ele mostra.
  Sessão caída no envio diz que as respostas estão guardadas e oferece "Entrar", que volta ao
  quiz pronto para enviar.
- **[#68](https://github.com/Lostren/Sportify/pull/68) — esporte ativo (21 a 23).** Migration
  `013`: `profiles.active_sport_slug`, com chave estrangeira para `sports`, e um trigger que o
  devolve ao 1º lugar a cada resultado novo. Nenhuma tela o mostra ainda — o controle vem com
  a home. O `update` da coluna veio antes da tela, e o `data-model.md` §9 diz por quê.
- **[#70](https://github.com/Lostren/Sportify/pull/70) — busca de locais (24 a 33).** A tela
  de locais oferece "Ver perto de mim", e a localização só é pedida ao navegador no toque. Ela
  vai para a Server Action no corpo da requisição e vale só para aquela busca: não entra na
  URL nem na conta. A busca por CEP virou Server Action também, porque agora grava — com
  sessão, o CEP válido e reconhecido passa a ser o da conta, com a cidade dele, pela mesma
  regra do perfil (`endereco-da-conta.ts`) — e continua na URL, pelo redirecionamento para
  `?cep=`. Abrir um link com `?cep=` não grava nada. **"Dentro das quatro cidades" é estar a
  até 2 km do CEP mais próximo delas** em `data/ceps/`, e a cidade é a desse CEP: o banco não
  tem o contorno das cidades, e o contorno do IBGE, medido, deixa a orla de fora. O porquê e os
  números estão em `ceps.ts`, em `DISTANCIA_MAXIMA_DO_CEP_EM_METROS`.

O que falta:

1. ~~**`db push` da `013` em produção**~~ — aplicado em 24 de setembro de 2026, com o
   snapshot `20260924160716` do `rollback.md` §3.3 tirado antes e certificado (retratos iguais,
   manifesto gerado, e produção conferida igual a ele imediatamente antes do push). O retrato
   depois do push mostra só o que a `013` cria: a coluna, o grant de `update` para
   `authenticated`, a função, o trigger e a chave estrangeira, sem órfãos. O backfill deu o
   esporte ativo às 41 contas que tinham resultado, das 47, sem nenhuma divergente do 1º lugar
   do resultado mais recente. O #70 não traz migration.
2. **Fechar a issue**, decisão do mantenedor.

Depois do #70, a suíte ponta a ponta tem 125 testes, todos passando contra o Supabase local.

### A confirmação de e-mail foi desligada

Em 9 de setembro de 2026, `enable_confirmations` passou a `false` **nos dois ambientes**.
A Fase 5 tinha feito o contrário — ligado nos dois — e o motivo daquela decisão continua
válido: confirmação ligada de um lado só é a divergência de ambiente que faz o caminho
feliz existir em dev e não existir em produção. O que mudou não foi isso; foi o custo.

Confirmação obrigatória sobre um serviço de e-mail de 2 mensagens por hora não é um
passo a mais no cadastro: é o **teto de cadastro do produto**. A terceira pessoa da mesma
hora vê "Confira seu e-mail" e não recebe nada — o produto reporta sucesso onde houve
falha. Sair disso exigiria SMTP próprio, que exige provedor, que sem domínio próprio
assina com o domínio dele e piora a entrega. Desligar a confirmação remove o teto e a
dependência inteira de uma vez.

O que se perde está escrito no §2 e tem teste: ninguém prova ser dono do endereço que
digitou, e a tela de cadastro vira o oráculo de e-mail que a tela de entrada recusa ser.

O `config push` foi rodado no mesmo dia, e o diff trouxe exatamente uma linha. A nuvem
responde `mailer_autoconfirm: true` desde então (§4): os dois ambientes concordam, que é
a condição sem a qual a decisão não valeria nada.

## 6. Pendências registradas

A frase que abria esta seção dizia "nada aqui bloqueia a Fase 3" — e ficou parada desde
lá, enquanto a lista crescia. Com a v1 inteira de pé, o que interessa saber desta seção
não é o tamanho dela, e sim se tem alguma coisa que não seja dívida tranquila. Hoje não
tem, e é isso que a linha abaixo diz antes da tabela.

**Não há mais bloqueador, e não há mais verificação pendente.** O último bloqueador caiu
em 9 de setembro de 2026, quando a renovação de token passou a ter teste; a última
verificação que faltava — a jornada autenticada na nuvem — foi percorrida no mesmo dia, e
está registrada no §4. **Tudo o que sobra abaixo é dívida conhecida**, anotada para não
virar surpresa. É a condição que faltava para chamar a v1 de pronta.

Esta tabela é o **registro**: cada item com a origem que o explica. Ela não diz o que
fazer primeiro, e nem todo item daqui é tarefa — vários são troca decidida de olhos
abertos. A fila, com os itens dos outros documentos cruzados e postos em ordem, é o
[backlog.md](./backlog.md).

| Pendência | Origem |
| --- | --- |
| ~~O diagrama do `rebuild-plan.md` põe `middleware.ts` na raiz~~ | Corrigido em 16 de setembro de 2026: o `rebuild-plan.md:87` já o mostra em `src/middleware.ts`, irmão de `app/` |
| ~~A migration do `sports` + seed do catálogo traz um teste de CI comparando a tabela com `SPORTS.map(s => s.slug)`~~ | Escrita em 18 de setembro de 2026 como `006`, com o `e2e/catalogo-no-banco.spec.ts`. Aplicada em produção no mesmo dia (backlog item 11) |
| ~~O rascunho do quiz não sobrevive a um refresh~~ | Resolvido em 22 de setembro de 2026 pelo PR #67 (issue #64, critérios 16 a 20): as respostas em andamento ficam no `localStorage` e o quiz retoma de onde parou |
| Baixar o navegador do Playwright falhou nesta rede | `cdn.playwright.dev` deu timeout em 5 tentativas, inclusive com 300s de folga, e o `npx playwright install` **sai com codigo 0 mesmo assim** — o erro so aparece na hora de rodar. A versao 1.62.0 foi escolhida por casar com um build ja presente na maquina. Ao subir a versao, conte com esse download; no CI ele vem do cache ou da rede do runner, que nao tem esse problema |
| Existem dois projetos Supabase chamados "Sportify" | O antigo (`incxtmuqqdrsfdpqygoo`, de maio, do protótipo) está pausado e intocado. Dois projetos homônimos na mesma conta é convite a aplicar migration no lugar errado |
| O E2E nunca roda contra a nuvem, só contra o Supabase local | É a escolha certa — testar contra produção suja o banco e depende de rede —, mas significa que divergências de ambiente continuam invisíveis até alguém olhar. Foi assim que o problema dos grants passou pela suíte inteira e só apareceu no `db push`. A jornada do §4 fechou essa distância **uma vez**, em 9 de setembro de 2026; ela não roda sozinha, então volta a abrir a cada deploy que mude schema, privilégio ou config de auth |
| Nada foi ouvido num leitor de tela | O axe cobre o que é verificável no DOM; não cobre se o anúncio é útil nem se a ordem de leitura conta a história certa. Uma passagem com NVDA ou VoiceOver em `/quiz` e `/resultado` é o próximo degrau, e é trabalho de gente |
| `role="meter"` tem suporte irregular | É o papel certo para a barra dos eixos, e o `aria-valuetext` cobre o caso de o leitor não anunciar o valor sozinho. Se a leitura em campo mostrar que não serve, o caminho é texto visível em vez de mais ARIA |
| Não dá para trocar de e-mail | A tela de perfil edita nome, ano e cidade. Trocar e-mail exige confirmar o novo endereço antes de ele valer, e isso é fluxo próprio — não campo num formulário que salva tudo de uma vez |
| Abrir o link de recuperação em outro navegador queima o link | Consequência do PKCE + token de uso único; a mensagem explica e oferece pedir outro, mas o usuário perde a tentativa |
| Não existe caminho para apagar a conta, e a `010` **estreitou** o que havia | O banco fazia cascade quando a linha some de `auth.users`, mas nenhuma tela chega lá — `deleteUser` só aparece nos helpers de teste. O `product-brief.md` §4 tem "coletar o mínimo" como princípio, e o produto guarda ano de nascimento e cidade: um princípio escrito sem porta de saída se lê mal. **Desde 20 de setembro de 2026 é pior:** `groups.created_by` referencia `profiles` sem `on delete`, então apagar a conta de quem criou um grupo **falha** com erro de chave estrangeira — inclusive pelo painel. Foi decisão (`cascade` levaria o grupo dos outros membros; `set null` mentiria sobre a autoria), e o preço está no `rollback.md` §4 |
| A recuperação de senha ainda passa pelo limite de 2 e-mails por hora | É o único caminho do produto que manda e-mail depois de a confirmação sair. Deixou de ser bloqueador porque não está mais no caminho de todo mundo — só de quem esquece a senha —, mas a terceira pessoa a esquecer na mesma hora espera. Se isso incomodar, o runbook do SMTP continua pronto em [deploy.md §7](./deploy.md) |
| Se um dia houver SMTP próprio, sem domínio ele assina com o domínio do provedor | Decisão de 9 de setembro de 2026: não comprar domínio. O custo seria entregabilidade — cair em spam é real, e não é erro de configuração. Fica registrado porque a decisão sobrevive ao SMTP ter deixado de ser urgente |
| Nada avisa se a entrega de e-mail parar | Vale para a recuperação de senha, que ainda manda e-mail. Não há monitoramento, e a tela não distingue "aceito", "recusado por limite" e "falhou" — ela diz "o link já está a caminho" nos três casos |
| O cadastro não tem CAPTCHA nem defesa contra abuso | Ficou **pior** com a confirmação desligada: antes, cada cadastro automatizado esbarrava no limite de e-mail, que servia de freio acidental. Agora um laço de requisições cria contas na velocidade da rede. Nenhuma delas alcança dado de ninguém — a RLS não muda —, mas enchem `auth.users` e `profiles` |
| 46 grafias de bairro do CNEFE seguem duplicadas | O `DSC_LOCALIDADE` é digitado endereço por endereço, e o CNEFE não tem código de bairro — `COD_SETOR` é setor censitário, mais fino. `canonizarBairros` (`ceps.ts`) junta as 18 que dá para provar: numeral romano/arábico, e "Bairro X" só quando "X" existe sozinho na cidade. As outras exigem julgamento — erro de digitação ("Consoacao", "Vila Nova de Colres"), abreviação ("V N de Colares") — e **juntar por semelhança apagaria bairro real**: dos 111 pares parecidos, a maioria é bairro diferente de verdade ("Serra Dourada I/II/III", "Santa Lucia" e "Santa Luiza"). É cosmético: as duas grafias levam a CEPs no mesmo lugar, e o erro de distância é ruído perto do raio de 5 km. O campo que filtra digitando tira o incômodo sem inventar decisão |
| O plano de rollback nunca foi ensaiado contra dados de produção | Escrito em 11 de setembro de 2026 em [rollback.md](./rollback.md), e ensaiado inteiro até 17 de setembro, pela issue #30: a §7.1 no Supabase local, a §7.2 contra seis projetos descartáveis da nuvem. Nas duas últimas passagens a carga completou, `auth` voltou a ponto de uma conta restaurada entrar com a senha de antes, a mutação plantada não sobreviveu à restauração num alvo novo, e o comparador aprovou. **Toda origem de ensaio foi sintética** — o Supabase local semeado —, e produção entrou só por leitura de catálogo. O que segue sem prova, e não se prova fora de um incidente: uma carga de produção de verdade, um alvo da mesma leva de identificador que produção contra a trava do alvo, e o fechamento das escritas com a Vercel no caminho |
| ~~Os rádios de endereço podem ter o mesmo reset do `<select>`~~ | Deixou de existir em 22 de setembro de 2026: o PR #65 tirou a alternativa "Não sei meu CEP", e com ela os rádios de `enderecoModo`. Os rádios do quiz tinham o mesmo defeito e foram consertados no PR #67 |
| ~~A migration `013` não está em produção~~ | Aplicada em 24 de setembro de 2026, depois do snapshot certificado `20260924160716` (§5, issue #64). A reversão está no `rollback.md` §4 |
| Não existe janela sem escrita para tirar o snapshot do `db push` | Em 24 de setembro de 2026, três snapshots foram descartados antes do certificado porque entrou cadastro ou quiz durante os dumps ou entre o snapshot e o push: as contas foram de 10 para 47 no dia. O `rollback.md` §3.3 supõe um intervalo de alguns minutos sem escrita, e com o produto em uso isso depende de sorte. O próximo push com gente usando precisa de outro caminho: pausar os cadastros durante a janela ou um horário de madrugada combinado |
| O projeto de produção pausa sozinho no plano gratuito | Em 19 de outubro de 2026 o `fwveqgtatklrgfaeamfx` foi encontrado pausado depois de 7 dias sem uso: o subdomínio deixa de existir no DNS, e cadastro, login e quiz param com o site ainda de pé. Foi reativado pelo dashboard no mesmo dia, com os dados intactos, e uma conta criada logo depois provou a escrita. Não há nada que impeça a próxima pausa: falta uma consulta agendada que mantenha o projeto em uso, ou o plano Pro |
| `apagarUsuario` dos fixtures de e2e falha em silêncio | `auth.admin.deleteUser` é chamado sem conferir o erro, e desde a `010` ele falha quando a conta criou um grupo (a mesma FK restrita acima). Não acumula entre execuções — o `globalSetup` recria o banco —, mas torna falsa a promessa de que cada teste limpa o que criou. Apareceu ao semear dados de demonstração e achar seis contas "Ana Souza" vivas |
| `sport_locations` não entra no `A-contagem` do `verifica-banco.sql` | São 961 linhas em produção e nenhuma contagem as vigia numa restauração. A lista foi escrita na v1 e nunca cresceu para a v2; `groups` e `group_members` entraram em 20 de setembro de 2026 porque são dado que só o usuário produz. Local é reconstruível por importação, o que explica a prioridade — não a ausência |
| O snapshot anterior ao `db push` da v3 ficou sem manifesto | Em 20 de setembro de 2026 os passos 5 e 6 do `rollback.md` §3.3 foram pulados: os cinco dumps saíram, o retrato de conferência e o `cmp` não. A janela fechou quando o push rodou, e sem manifesto as travas da §5 recusariam restaurar a partir daquele snapshot. Os arquivos existem e são um backup real; o que falta é a prova de que vieram do mesmo instante. Um snapshot completo e certificado foi tirado logo depois, sobre o estado já migrado |
| A landing virou dinâmica ao ler a sessão | Enquanto não há cabeçalho do app, é a única superfície onde dá para sair. Quando a indexação importar (Fase 5), o trecho de sessão sai para um cabeçalho próprio |
