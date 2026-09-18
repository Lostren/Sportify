# Sportify — Plano de Reconstrução

Companheiro do [product-brief.md](./product-brief.md). Aquele define o *porquê*; este, o
*como*.

## Decisões travadas

| Decisão | Escolha |
|---|---|
| Stack | Next.js (App Router) + TypeScript |
| Estratégia | Reescrita limpa, repositório novo |
| Banco | Projeto Supabase novo, do zero |
| Escopo v1 | Auth + quiz + match + detalhe do esporte |

---

## 1. Por que essa stack resolve os problemas concretos

Não é preferência de moda — cada escolha mata um defeito identificado na auditoria:

| Defeito atual | Como a stack resolve |
|---|---|
| Chave e lógica de negócio 100% no cliente | Server Components e Route Handlers rodam no servidor; o cliente recebe HTML, não regra |
| Sessão em `localStorage` com expiração caseira e ignorada | `@supabase/ssr` guarda a sessão em cookie e a renova no middleware, com expiração imposta pelo servidor de auth (ver a nota abaixo sobre `httpOnly`) |
| Rota protegida por redirect dentro de `DOMContentLoaded` (a tela pisca antes) | `middleware.ts` barra antes do render |
| XSS por interpolação de string em HTML | JSX escapa por padrão; injetar exige `dangerouslySetInnerHTML` explícito |
| Schema e código divergindo em silêncio | Tipos gerados do Supabase quebram o build quando a coluna muda |
| Bug do algoritmo invisível por não haver teste | Domínio puro, sem DOM nem rede, testável em milissegundos |

**O cookie não é `httpOnly`, e esta linha já afirmou que era.** Não pode ser: o
`createBrowserClient` do `@supabase/ssr` lê a sessão no navegador, e cookie `httpOnly`
é justamente o que o JavaScript não alcança. Vale escrever o que a troca de fato compra,
sem arredondar para cima:

- o que melhora é a **expiração**, que passa a ser do servidor de auth e não de uma
  conta de tempo escrita à mão no cliente, e a **renovação**, que acontece no middleware
  antes do render em vez de depender de a página lembrar de checar;
- o que **não** melhora é a exposição a XSS. Um script injetado lê o cookie como lia o
  `localStorage`. A defesa contra isso continua sendo o JSX escapar por padrão e não
  existir `dangerouslySetInnerHTML` no projeto — não o transporte da sessão.

Um documento que atribui à stack uma propriedade de segurança que ela não tem é pior
que um documento omisso: alguém decide em cima dela. Se um dia o cliente de navegador
sair do projeto, a sessão pode virar `httpOnly` de verdade — e aí esta nota sai.

## 2. Estrutura de pastas

Organização **por feature**, não por tipo de arquivo. O erro do projeto atual foi separar
`controllers/`, `models/`, `views/` — para entender o quiz era preciso abrir três pastas,
e a regra de negócio acabou espalhada entre o controller e o HTML.

```
sportify/
├── src/
│   ├── app/                          # rotas (App Router) — fininho, só compõe
│   │   ├── (marketing)/page.tsx      # landing pública
│   │   ├── (auth)/entrar/page.tsx
│   │   ├── (auth)/cadastro/page.tsx
│   │   ├── (app)/quiz/page.tsx
│   │   ├── (app)/resultado/page.tsx
│   │   ├── (app)/esporte/[slug]/page.tsx
│   │   ├── (app)/perfil/page.tsx
│   │   ├── auth/callback/route.ts
│   │   └── layout.tsx
│   │
│   ├── features/
│   │   ├── quiz/
│   │   │   ├── domain/               # ← PURO: sem React, sem rede, sem DOM
│   │   │   │   ├── axes.ts           # os 6 eixos e seus tipos
│   │   │   │   ├── questions.ts      # perguntas + contribuição por eixo
│   │   │   │   ├── profile.ts        # respostas → vetor do usuário
│   │   │   │   ├── match.ts          # vetor + catálogo → ranking
│   │   │   │   └── *.test.ts
│   │   │   ├── components/
│   │   │   └── actions.ts            # server actions (persistência)
│   │   ├── sports/
│   │   │   ├── catalog/              # 20 esportes, um arquivo por esporte
│   │   │   ├── catalog.test.ts       # invariantes do catálogo
│   │   │   └── components/
│   │   └── auth/
│   │
│   ├── components/ui/                # design system (Button, Card, Field…)
│   ├── lib/
│   │   ├── supabase/{client,server,middleware}.ts
│   │   └── database.types.ts         # GERADO — não editar à mão
│   ├── styles/
│   └── middleware.ts                 # irmão de app/, onde o Next o procura
│
├── supabase/migrations/              # schema versionado, incluindo RLS
└── e2e/                              # Playwright
```

**A regra que mais importa:** `features/quiz/domain/` não importa nada de React, do
Next.js nem do Supabase. É TypeScript puro. Isso é o que torna o algoritmo testável — e é
exatamente a fronteira que não existia antes, razão pela qual o bug do ciclismo passou.

## 3. Catálogo de esportes: conteúdo no repositório, não no banco

Os 20 esportes são **conteúdo editorial**, não dado de usuário: mudam por decisão de
produto, precisam de revisão em pull request e são iguais para todo mundo. Ficam como
módulos TypeScript tipados, um arquivo por esporte.

```ts
// features/sports/catalog/ciclismo.ts
export const ciclismo: Sport = {
  slug: 'ciclismo',
  name: 'Ciclismo',
  emoji: '🚴',
  color: '#F39C12',
  axes: { social: 3, intensity: 3, learningCurve: 2,
          outdoor: 5, structure: 2, sessionLength: 4 },
  requires: [],                      // filtros rígidos: 'water' | 'beach' | ...
  tag: 'Velocidade, paisagem e liberdade total',
  description: '…',
  benefits: ['…'],
  howToStart: '…',
}
```

Ganhos: autocomplete no editor, o build quebra se faltar um eixo, o texto vive em Git com
histórico, e zero query para renderizar a página de detalhe.

O banco guarda só o que é do usuário.

## 4. Schema (projeto Supabase novo)

Apenas o necessário para a v1. Cada tabela nasce com RLS **na mesma migration** — nunca
como passo manual no painel, que foi como as políticas de `profiles` e `addresses`
sumiram do repositório atual.

```sql
-- profiles
id            uuid primary key references auth.users on delete cascade,
display_name  text not null check (char_length(display_name) between 2 and 40),
birth_year    smallint check (birth_year between 1900 and 2020),
city_id       uuid references cities(id),
neighborhood  text,
avatar_url    text,
created_at    timestamptz not null default now()

-- quiz_submissions  (histórico imutável; um registro por tentativa)
id            uuid primary key default gen_random_uuid(),
user_id       uuid not null references profiles(id) on delete cascade,
answers       jsonb not null,      -- respostas cruas, para recalcular no futuro
axis_profile  jsonb not null,      -- vetor derivado
results       jsonb not null,      -- ranking completo com score
algo_version  text not null,       -- 'v2.0' — permite comparar versões do modelo
feedback      text check (feedback in ('good','unsure','bad')),
created_at    timestamptz not null default now()

-- cities  (referência, leitura pública)
id, name, state, latitude, longitude
```

Quatro decisões deliberadas:

1. **`birth_year` em vez de `age`.** Idade guardada como número fica errada sozinha.
2. **Sem rua, número nem complemento.** A v1 precisa de cidade e bairro; endereço
   completo só entraria se houvesse cálculo de distância porta a porta — e mesmo o
   Explore funciona bem por centroide de bairro. Isso elimina de uma vez o modal de
   conflito de CEP, o modo manual, os endereços órfãos e um bom volume de PII.
3. **`answers` cru + `algo_version`.** Quando o modelo evoluir, dá para recalcular todo
   mundo e medir se melhorou. Hoje só sobra o resultado final, sem como auditar.
4. **`feedback` na própria submissão.** É a métrica-chave do briefing, nascendo junto com
   a tabela em vez de virar dívida.

**RLS, na mesma migration:**
```sql
alter table profiles enable row level security;
create policy "own profile read"   on profiles for select using (auth.uid() = id);
create policy "own profile update" on profiles for update using (auth.uid() = id)
                                                    with check (auth.uid() = id);

alter table quiz_submissions enable row level security;
create policy "own submissions" on quiz_submissions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table cities enable row level security;
create policy "cities public read" on cities for select using (true);
```

`profiles` é criado por **trigger** em `auth.users`, não por insert do cliente — some o
cadastro em dois passos sem transação que hoje pode deixar conta criada sem perfil.

## 5. Regras de arquitetura (vinculantes)

1. **Domínio puro é sagrado.** Nada em `features/*/domain/` importa React, Next ou
   Supabase. Garantido por lint (`import/no-restricted-paths`).
2. **Escrita passa por Server Action.** O cliente nunca chama `supabase.from(...).insert()`
   direto. Validação com Zod na entrada da action.
3. **RLS é a última linha, não a única.** Toda tabela tem política, mas a autorização é
   verificada também na action. Defesa em profundidade.
4. **Rota protegida é responsabilidade do middleware.** Nenhum `if (!session) redirect()`
   dentro de componente.
5. **Sem `any`.** `strict: true` no TypeScript, tipos do banco gerados por
   `supabase gen types`.
6. **Nada de estado em `localStorage` como fonte de verdade.** Ele pode servir de cache do
   quiz em andamento; o resultado vive no banco. Isso conserta o caso do usuário que
   perde o resultado ao trocar de navegador.

## 6. Front-end

**Estilo:** Tailwind + tokens de design (cores, espaçamento, tipografia) declarados uma
vez. Os 2.840 linhas de `style.css` atuais viram ~10 componentes reutilizáveis. A
identidade visual atual (fundo escuro, verde-limão `#B7EC02`, tipografia pesada) é boa e
será preservada — o problema nunca foi o visual, foi a ausência de sistema.

**Componentes:** `Button`, `Card`, `Field`, `Progress`, `Toast`, `Dialog`. Primitivos
acessíveis via Radix onde houver comportamento (foco em modal, teclado), estilo próprio.

**O que corrigir de UX na passagem:**
- formulários viram `<form>` de verdade — submit por Enter, validação nativa,
  gerenciador de senha funcionando (hoje é tudo `onclick`);
- `alert()` e `confirm()` saem;
- estados de carregamento e erro deixam de ser `console.error`;
- foco visível e navegação por teclado no quiz;
- os botões Google/Apple ou passam a funcionar ou saem da tela — UI morta corrói
  confiança;
- a landing para de anunciar "14 esportes" com 20 no catálogo (número derivado do
  catálogo, não escrito à mão).

## 7. Qualidade

| Camada | Ferramenta | O que trava o merge |
|---|---|---|
| Tipos | `tsc --noEmit` | qualquer erro |
| Lint | ESLint + regra de fronteira do domínio | erro |
| Formato | Prettier | diferença |
| Unidade | Vitest | domínio do quiz e invariantes do catálogo |
| E2E | Playwright | cadastro → quiz → resultado |
| CI | GitHub Actions | tudo acima, em PR |

**Os testes que existem por causa de um bug real** (seção 7 do briefing): alcançabilidade,
ausência de clones, ausência de perguntas duplicadas, distribuição e coerência semântica.
São a rede que impede a reescrita de recriar o problema que motivou a reescrita.

## 8. Fases de execução

**Fase 0 — Fundação**
Projeto Next.js, TypeScript strict, Tailwind com tokens, ESLint/Prettier, Vitest,
Playwright, CI. Projeto Supabase novo, primeira migration com `cities` + `profiles` +
trigger, tipos gerados. *Entregável: app roda, CI verde, sem funcionalidade.*

**Fase 1 — Domínio do quiz (sem UI)**
Eixos, 10 perguntas reescritas, catálogo dos 20 esportes com vetores calibrados, função
de match, e a suíte completa de invariantes. *Entregável: `npm test` prova que o
algoritmo é correto e sem viés — antes de existir uma tela.*

Esta é a fase mais importante e a que mais parece "não estar produzindo nada". É o
inverso do que aconteceu antes: interface pronta sobre um motor que ninguém verificou.

**Fase 2 — Auth**
Cadastro, login, recuperação de senha, middleware, callback. Cadastro pede nome, e-mail,
senha, ano de nascimento e cidade — só isso.

**Fase 3 — Quiz e resultado**
Telas do quiz, persistência em `quiz_submissions`, tela de resultado com `%` honesto,
top-3, e o widget de feedback 👍/🤔/👎.

**Fase 4 — Detalhe e perfil**
Página do esporte por slug (renderizada no servidor, indexável), perfil com histórico de
matches e refazer quiz.

**Fase 5 — Polimento**
Acessibilidade, responsivo, metadados, estados de erro, deploy na Vercel.

Ao fim da Fase 5 o produto tem menos telas que o atual e faz muito menos — mas o que faz,
faz certo, e as fases v2/v3 do briefing assentam sobre base sólida.

## 9. O que se aproveita do projeto atual

| Item | Destino |
|---|---|
| Textos dos 20 esportes (descrição, benefícios, como começar) | Copiar para o catálogo — é conteúdo bom |
| Identidade visual (paleta, tipografia, ritmo) | Referência para os tokens |
| `migrations/002_get_nearby_locations.sql` | Base do Explore na v2 (sem o `NOT LIKE '% - %'`) |
| `scripts/import-osm.js` | Reaproveitável na v2 para popular o banco novo |
| `legacy/docs/database-status.md` | Referência do modelo antigo |
| Pontuações do quiz | **Descartar** — é a origem do problema |
| Controllers, views, CSS | **Descartar** |

O repositório atual não é apagado: fica como registro do protótipo que validou a ideia e
revelou o que precisava mudar.

## 10. Riscos da própria reescrita

| Risco | Mitigação |
|---|---|
| Reescrita vira refatoração infinita e nada chega | Fases fechadas, escopo v1 pequeno e vinculante |
| Curva de Next.js/TypeScript atrasa tudo | Fase 0 é curta e mecânica; Fase 1 é TypeScript puro, sem framework |
| Calibrar 20 esportes × 6 eixos trava a Fase 1 | Sair com valores razoáveis; corrigir com o feedback real |
| "Já que estamos reescrevendo, vamos aproveitar e…" | Seção 5 do briefing (escopo negativo) responde |
