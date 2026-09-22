# Sportify — Modelo de Dados

Companheiro de [product-brief.md](./product-brief.md) (o *porquê*) e
[rebuild-plan.md](./rebuild-plan.md) (o *como*). Este documento define **o que é
guardado, onde, e quem pode ler**.

> **Status por fase**
> — v1 (`profiles`, `quiz_submissions`, `cities`): fechado, pronto para implementar.
> — v2 (locais): estrutura definida, detalhes de importação em aberto.
> — v3/v4 (grupos, chat): estrutura e políticas definidas (§8).

---

## 1. O princípio

O banco guarda **duas coisas apenas**:

1. o que é **do usuário** (perfil, respostas, participações, mensagens);
2. o que **muda sozinho no mundo** (locais esportivos, grupos criados por pessoas).

Tudo o mais é conteúdo do repositório. O catálogo dos 20 esportes — nome, descrição,
benefícios, vetores dos eixos — vive em `src/features/sports/catalog/`, versionado e
revisado em pull request, porque muda por decisão de produto e é igual para todo mundo.

Consequência prática: adicionar um esporte é abrir um PR, não rodar um INSERT.

## 2. A costura entre catálogo e banco

Se o catálogo saiu do banco, como `sport_locations` referencia um esporte?

**Decisão: existe uma tabela `sports` contendo apenas o slug**, populada por seed gerado
a partir do catálogo TypeScript.

```sql
create table sports (
  slug text primary key
);
```

Uma tabela de uma coluna, que existe unicamente para dar integridade referencial. A
alternativa — `sport_slug text` solto, sem FK — deixa passar linhas apontando para
`'ciclismoo'` e transforma qualquer renomeação de slug em corrupção silenciosa.

**Como o seed se mantém honesto:** o seed da `006` foi escrito à mão, e o
`e2e/catalogo-no-banco.spec.ts` compara o conteúdo da tabela com `SPORTS.map(s => s.slug)`
e falha se divergirem — roda no job `e2e` do CI, contra o banco de verdade. Esporte novo no
catálogo pede migration nova com o slug. Sem essa verificação, a duplicação vira
dessincronia em algumas semanas.

## 3. v1 — auth, quiz e resultado

```sql
-- Referência. Leitura pública, escrita só por migration.
create table cities (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  state      char(2) not null,
  latitude   numeric(9, 6) not null,
  longitude  numeric(9, 6) not null,
  unique (name, state)
);

create table profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text not null check (char_length(display_name) between 2 and 40),
  birth_year    smallint check (birth_year between 1900 and 2020),
  city_id       uuid references cities(id),
  neighborhood  text,          -- sem feature: o bairro é derivado do CEP na leitura
  postal_code   text check (postal_code ~ '^[0-9]{8}$'),  -- migration 009
  active_sport_slug text references sports(slug) on delete set null,  -- migration 013
  avatar_path   text,          -- caminho no storage, não URL pública
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Histórico imutável: uma linha por tentativa, nunca sobrescrita.
create table quiz_submissions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references profiles(id) on delete cascade,
  answers       jsonb not null,   -- respostas cruas
  axis_profile  jsonb not null,   -- vetor derivado
  results       jsonb not null,   -- ranking completo com score
  algo_version  text not null,    -- 'axes-1.0'
  feedback      text check (feedback in ('good', 'unsure', 'bad')),
  created_at    timestamptz not null default now()
);

create index on quiz_submissions (user_id, created_at desc);
```

Seis decisões deliberadas:

1. **`profiles` nasce por trigger em `auth.users`**, não por insert do cliente. Elimina o
   cadastro em dois passos sem transação, que no protótipo podia deixar conta criada sem
   perfil e endereço órfão no banco.
2. **`birth_year`, não `age`.** Idade guardada como número fica errada sozinha.
3. **Sem rua, número e complemento.** A v1 precisa de cidade e bairro. Isso elimina de
   uma vez o modal de conflito de CEP, o modo manual de endereço e um volume relevante de
   PII. Dado que não existe não vaza.
4. **`answers` cru + `algo_version`.** Quando o modelo evoluir, dá para recalcular todo
   mundo e comparar. O protótipo guardava só o resultado final, sem como auditar.
5. **`feedback` na própria submissão.** É a métrica central do briefing, nascendo junto
   com a tabela em vez de virar dívida técnica.
6. **`avatar_path`, não `avatar_url`.** Guardar o caminho e assinar a URL na leitura
   permite trocar bucket ou fechar o acesso depois. URL pública gravada em coluna é
   irreversível.

### RLS

```sql
alter table cities enable row level security;
create policy "cities: leitura pública" on cities for select using (true);

alter table profiles enable row level security;
create policy "profiles: leio o meu"    on profiles for select using (auth.uid() = id);
create policy "profiles: edito o meu"   on profiles for update using (auth.uid() = id)
                                                        with check (auth.uid() = id);

alter table quiz_submissions enable row level security;
create policy "submissions: leio as minhas"  on quiz_submissions for select
  using (auth.uid() = user_id);
create policy "submissions: gravo as minhas" on quiz_submissions for insert
  with check (auth.uid() = user_id);
create policy "submissions: avalio as minhas" on quiz_submissions for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Na v3 a política de `profiles` se amplia para incluir membros dos mesmos grupos (§6).

`quiz_submissions` foi escrita verbo a verbo, e não como uma política `for all`, porque
`for all` cobre update e delete da linha inteira — o que contradiz a frase "histórico
imutável" da tabela. A política de update existe apenas para o widget de feedback; quem
garante que ela não vire reescrita do resultado são duas camadas abaixo dela: o grant é
por coluna (`grant update (feedback)`), e um trigger `before update` recusa qualquer
mudança fora de `feedback`, inclusive vinda de quem escapa da RLS. Não há política de
delete: a linha some por cascade junto com a conta.

`profiles` recebeu o mesmo tratamento quando a edição de perfil passou a existir
(migration `005`): o `update` é concedido coluna a coluna — `display_name`, `birth_year`
e `city_id` —, e não na tabela. A política sozinha diz *quais linhas* a pessoa edita, e
não *quais colunas*: com o grant de tabela, um token de sessão válido reescreveria
`created_at` e `avatar_path` pelo PostgREST sem violar política nenhuma. `updated_at`
fica de fora porque quem a escreve é o trigger, e concedê-la sugeriria que o cliente
escolhe esse valor.

## 4. v2 — Explore (locais)

```sql
create table sport_locations (
  id                  uuid primary key default gen_random_uuid(),
  sport_slug          text not null references sports(slug),
  city_id             uuid not null references cities(id),
  name                text not null,
  kind                text not null,          -- 'estabelecimento' | 'publico' (migration 008)
  location            geography(point, 4326) not null,
  address             text,
  phone               text,
  website             text,
  opening_hours       text,
  source              text not null,          -- 'osm' | 'manual'
  source_external_id  text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (source, source_external_id)
);

create index on sport_locations using gist (location);
create index on sport_locations (sport_slug, city_id);

-- Correção pelo usuário: o dado do OSM envelhece.
create table location_reports (
  id           uuid primary key default gen_random_uuid(),
  location_id  uuid not null references sport_locations(id) on delete cascade,
  user_id      uuid not null references profiles(id) on delete cascade,
  kind         text not null check (kind in ('fechado', 'errado', 'duplicado', 'outro')),
  note         text,
  status       text not null default 'pendente'
               check (status in ('pendente', 'aceito', 'recusado')),
  created_at   timestamptz not null default now()
);

-- Nunca prometer local que não existe.
create table city_sport_coverage (
  city_id           uuid not null references cities(id),
  sport_slug        text not null references sports(slug),
  status            text not null check (status in ('importado', 'parcial', 'ausente')),
  last_imported_at  timestamptz,
  primary key (city_id, sport_slug)
);
```

`city_sport_coverage` responde a um risco listado no briefing: se Cariacica não tem
escalada importada, a interface diz isso explicitamente em vez de mostrar uma lista vazia
que parece bug.

**Sobre a busca por proximidade:** o protótipo tinha `sl.name NOT LIKE '% - %'` dentro da
função RPC — limpeza de dados escondida na query, que descartava locais legítimos como
"Arena Vitória - Unidade 2". A função nova não filtra por nome; a limpeza acontece na
importação, onde é visível e auditável.

## 5. v3 — Comunidade

```sql
create table groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 3 and 60),
  sport_slug   text not null references sports(slug),
  city_id      uuid not null references cities(id),
  location_id  uuid references sport_locations(id),   -- ver decisão B (§8)
  level        text check (level in ('iniciante', 'intermediario', 'avancado', 'todos')),
  created_by   uuid not null references profiles(id),
  created_at   timestamptz not null default now()
);

create table group_members (
  group_id   uuid not null references groups(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  role       text not null default 'membro' check (role in ('membro', 'admin')),
  joined_at  timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index on group_members (user_id);
```

**A chave primária composta é o conserto principal.** No protótipo, `group_members` não
tinha restrição e o app tentava um `update({})` vazio como fallback de insert duplicado —
o update não afetava linha nenhuma e retornava sucesso, então a mesma pessoa entrava
várias vezes no mesmo grupo e a contagem de membros inflava. Aqui isso é impossível por
construção, sem depender de o app se comportar.

**`group_id`, nunca `group_name`.** O protótipo relacionava tudo por texto. Dois grupos
homônimos de esportes diferentes compartilhavam membros e o mesmo chat.

**`location_id` é nullable de propósito** (decisão B, §8): o grupo pode se ancorar numa
quadra específica onde a importação do OSM cobriu, ou ficar só na cidade quando não.

### RLS — grupo aberto

```sql
alter table groups enable row level security;

create policy "groups: qualquer autenticado descobre" on groups for select
  using (auth.uid() is not null);
create policy "groups: qualquer autenticado cria"     on groups for insert
  with check (auth.uid() = created_by);
create policy "groups: só admin edita"                on groups for update
  using (is_admin(id)) with check (is_admin(id));

alter table group_members enable row level security;

-- A lista de quem está no grupo só aparece para quem já entrou.
create policy "group_members: vejo os meus grupos" on group_members for select
  using (is_member(group_id));
-- Entrar é livre, mas só em nome próprio E só como membro comum.
create policy "group_members: entro sozinho"       on group_members for insert
  with check (auth.uid() = user_id and role = 'membro');
create policy "group_members: saio sozinho"        on group_members for delete
  using (auth.uid() = user_id);
-- Promover a admin é privilégio de admin, nunca do próprio interessado.
create policy "group_members: admin gerencia papéis" on group_members for update
  using (is_admin(group_id)) with check (is_admin(group_id));
```

⚠️ **O `role = 'membro'` no `with check` não é detalhe.** Sem ele, "entrar em nome
próprio" permitiria entrar em qualquer grupo já como admin — escalada de privilégio em
uma linha. O criador vira admin por trigger, não por insert do cliente:

```sql
create function add_creator_as_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'admin');
  return new;
end;
$$;

create trigger groups_creator_admin
  after insert on groups
  for each row execute function add_creator_as_admin();
```

A contagem de membros aparece na listagem **antes** de entrar, mas a lista de nomes não.
Isso exige uma superfície que exponha só o agregado:

```sql
create view group_stats with (security_invoker = off) as
  select g.id as group_id, count(m.user_id) as member_count
  from groups g
  left join group_members m on m.group_id = g.id
  group by g.id;
```

`security_invoker = off` faz a view rodar com o dono, contornando o RLS de
`group_members` — correto aqui justamente porque ela só devolve contagem, nunca
identidade. É a exceção que confirma a regra, e por isso está escrita em vez de
implícita.

### Como o grupo se encontra (migration 012)

Quatro colunas que o plano original não previa, e que existem porque a v3 sem elas não
fechava o ciclo: dava para descobrir um grupo, entrar e ver uma lista de nomes — e não
havia como combinar de aparecer.

```sql
alter table groups
  add column description  text check (char_length(description) <= 600),
  add column contact_url  text,
  add column meets_days   smallint[],   -- ISO-8601: 1 = segunda … 7 = domingo
  add column meets_time   time;         -- hora de relógio, sem fuso
```

**`time` e não `timestamptz`.** "Sábado 7h" é um compromisso semanal que se repete, não
um ponto na linha do tempo. Com fuso seria preciso escolher uma data para ancorá-lo, e o
horário andaria sozinho no horário de verão. O fuso é implícito e único — o produto
inteiro é Grande Vitória.

**Dias em array, não em tabela.** "Terça e quinta 6h" é o caso comum, e uma
`group_meetings` custaria um join em toda listagem. O que isto **não** cobre é horário
diferente por dia ("terça 6h, sábado 8h"), e o caminho de volta não é aditivo: migraria
dado existente. Se aparecer grupo assim, é sinal de que a tabela era a escolha certa.

**Dias e hora andam juntos ou nenhum** (`groups_encontro_completo`): meio horário é pior
que nenhum, porque parece informação.

⚠️ **`contact_url` tem allowlist de domínios, no banco e na action.** O grupo é aberto
(decisão A) e o site é público: qualquer conta cria um grupo e vira admin dele por
trigger. URL livre aqui seria um campo de phishing hospedado por nós. Só `wa.me`,
`chat.whatsapp.com`, `api.whatsapp.com` e `instagram.com` — acrescentar um domínio custa
uma linha; descobrir que aceitamos qualquer coisa não tem conserto barato.

**Por que isto, e não chat.** O chat da v4 (§6) resolveria o mesmo problema, e é a peça
mais cara do plano e a que mais encosta no escopo negativo do brief §5 ("não é rede
social"). A pesquisa que embasou o grupo aberto achou o argumento contra construí-lo
agora: o grupo informal mais bem estudado da região não tem estrutura institucional e já
conversa no WhatsApp. `contact_url` leva até lá em vez de competir — e mantém o Sportify
como camada de descoberta, que é onde ele tem vantagem. Chat continua no plano; deixou de
ser pré-requisito para a v3 servir para alguma coisa.

## 6. v4 — Chat e eventos

```sql
create table messages (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references groups(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  body        text,
  kind        text not null default 'texto'
              check (kind in ('texto', 'imagem', 'video', 'audio', 'evento')),
  file_path   text,                     -- caminho no storage
  created_at  timestamptz not null default now(),
  edited_at   timestamptz,
  deleted_at  timestamptz,
  check (body is not null or file_path is not null)
);

create index on messages (group_id, created_at desc);

create table message_mentions (
  message_id  uuid not null references messages(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  primary key (message_id, user_id)
);

create table group_reads (
  group_id      uuid not null references groups(id) on delete cascade,
  user_id       uuid not null references profiles(id) on delete cascade,
  last_read_at  timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table group_mutes (
  group_id  uuid not null references groups(id) on delete cascade,
  user_id   uuid not null references profiles(id) on delete cascade,
  primary key (group_id, user_id)
);

create table events (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references groups(id) on delete cascade,
  title        text not null,
  description  text,
  location     text,
  starts_at    timestamptz not null,
  created_by   uuid not null references profiles(id),
  created_at   timestamptz not null default now()
);

create table event_rsvps (
  event_id  uuid not null references events(id) on delete cascade,
  user_id   uuid not null references profiles(id) on delete cascade,
  status    text not null check (status in ('vou', 'nao_vou')),
  primary key (event_id, user_id)
);
```

Três correções contra defeitos concretos do protótipo:

1. **Nada de `user_name` e `user_avatar` gravados na mensagem.** Era exatamente aí que
   morava a impersonação: o cliente escolhia o nome exibido, e a policy só verificava
   `auth.uid() IS NOT NULL`. Agora o nome vem de join em `profiles` e não é falsificável.
2. **Menções em tabela, por id.** O protótipo guardava um array de texto com nomes,
   comparado por igualdade de string — quebrava assim que alguém editasse o perfil.
3. **`deleted_at` em vez de DELETE.** Apagar mensagem no meio de uma conversa deixa
   buracos; marcar permite exibir "mensagem removida" e preserva a auditoria.

## 7. RLS por participação — e a armadilha da recursão

O chat do protótipo tinha `USING (true)`: qualquer conta autenticada lia o chat de
qualquer grupo, bastando trocar o parâmetro na URL. A correção é política por
participação.

⚠️ **Uma policy em `group_members` que consulta `group_members` entra em recursão
infinita no Postgres.** A saída padrão é isolar a checagem numa função `security definer`,
que roda fora do RLS:

```sql
create function is_member(target_group uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from group_members
    where group_id = target_group and user_id = auth.uid()
  );
$$;

create function is_admin(target_group uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from group_members
    where group_id = target_group and user_id = auth.uid() and role = 'admin'
  );
$$;
```

Com isso as políticas ficam diretas:

```sql
create policy "messages: membros leem" on messages for select
  using (is_member(group_id));

create policy "messages: membros escrevem como si mesmos" on messages for insert
  with check (is_member(group_id) and auth.uid() = user_id);

create policy "messages: edito as minhas" on messages for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

A regra de arquitetura do plano continua valendo: **RLS é a última linha, não a única.**
Toda escrita passa por Server Action, que valida a entrada com Zod e confere a
autorização antes de chegar no banco. Defesa em profundidade.

### Visibilidade de perfil

A tabela `profiles` continua fechada: cada pessoa lê e edita apenas a própria linha
(§3). A exposição para terceiros acontece por uma **view com colunas recortadas**, não
por afrouxamento da tabela — assim `birth_year`, `city_id`, `neighborhood` e `postal_code`
permanecem privados mesmo quando nome e foto ficam visíveis (decisão C, §8).

```sql
create function shares_group_with(target uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from group_members meus
    join group_members deles on deles.group_id = meus.group_id
    where meus.user_id = auth.uid() and deles.user_id = target
  );
$$;

create view public_profiles with (security_invoker = off) as
  select id, display_name, avatar_path
  from profiles
  where id = auth.uid() or shares_group_with(id);
```

O filtro mora **dentro** da view. Uma view com `security_invoker = off` sem `where`
devolveria o nome de todos os usuários da base para qualquer conta autenticada — é o
erro fácil de cometer aqui.

Todo join de chat, lista de membros e menção usa `public_profiles`, nunca `profiles`.

### Storage

Dois buckets, ambos **privados**, com URL assinada na leitura:

| Bucket | Conteúdo | Quem lê |
| --- | --- | --- |
| `avatars` | foto de perfil | o dono e quem compartilha grupo (`shares_group_with`) |
| `group-uploads` | mídia de chat | membros do grupo (`is_member`) |

O protótipo usava um único bucket público chamado `chat-uploads`, que também guardava
avatares — qualquer pessoa com o link acessava qualquer arquivo, para sempre. O caminho
dos arquivos inclui o `group_id`, permitindo policy de storage por participação.

## 8. Decisões registradas

As três eram o que travava a v3. Ficam aqui com a alternativa que foi descartada, porque
daqui a alguns meses a pergunta "por que não é assim?" vai reaparecer.

### A. Grupo é aberto — sem aprovação

Qualquer usuário autenticado descobre e entra sozinho. Não existe `group_join_requests`.

**Descartado:** entrada com aprovação do criador. Exigiria fila de solicitações, papel de
admin operante e alguém disposto a administrar diariamente. É complexidade que só se paga
quando há abuso real — e não haverá com dezenas de usuários.

**Quando reabrir:** se aparecer spam de entrada ou um grupo pedir para se fechar. O
caminho de volta é aditivo (uma tabela de solicitações e uma coluna `groups.visibility`),
então adiar não cria dívida.

**Implicação:** `insert` livre em `group_members`, restrito a `auth.uid() = user_id` — a
pessoa entra sozinha, mas nunca inscreve terceiros. Ver §5.

### B. Grupo se atrela a um local, opcionalmente

`groups.location_id` é nullable e referencia `sport_locations`.

**Descartado:** vincular só à cidade. Seria mais simples e não dependeria da maturidade
da base de locais, mas jogaria fora a ligação entre as duas metades do produto.

**Por quê:** "quem treina nesta quadra" é a funcionalidade mais distintiva que o Sportify
pode ter — nasce do cruzamento da v2 com a v3 e nenhum concorrente genérico consegue
copiar sem uma base local curada. O custo é uma coluna nullable.

**Implicação:** onde a importação do OSM não cobriu, o grupo simplesmente fica sem local
e a interface cai para o nível cidade. Degrada bem.

### C. Perfil é visível para quem compartilha grupo — só nome e foto

Terceiros enxergam `display_name` e `avatar_path`, e nada além disso.

**Descartado:** perfil visível para qualquer conta autenticada (expõe a base inteira a
quem criar uma conta) e perfil totalmente privado (deixaria o chat sem nomes, inviável).

**Implicação de projeto:** a tabela `profiles` **não** é afrouxada. A exposição acontece
por uma view com colunas recortadas, `public_profiles`, filtrada por
`shares_group_with()`. `birth_year`, `city_id`, `neighborhood` e `postal_code` seguem
privados mesmo para quem divide grupo — o CEP é endereço, e é o que mais pesa nessa lista.
Ver §7.

**Regra derivada:** nenhum join de UI toca `profiles` de outra pessoa — sempre
`public_profiles`. Vale checar isso em revisão de código.

## 9. Ordem das migrations

| # | Conteúdo | Fase |
| --- | --- | --- |
| `001` | extensões (`postgis`), `cities` + seed das 4 cidades | 2 |
| `002` | `profiles`, trigger de criação, RLS | 2 |
| `003` | `quiz_submissions`, RLS | 3 |
| `004` | revoga e reconcede os grants das três tabelas; `alter default privileges` | 5 |
| `005` | `update` de `profiles` estreitado às três colunas que a edição mexe | 5 |
| `006` | `sports` + seed do catálogo, verificação no CI — aplicada em produção em 18/09/2026 | v2 |
| `007` | `sport_locations`, `city_sport_coverage`, índice GIST, RPC de proximidade (`nearby_locations`) — aplicada em produção em 18/09/2026 | v2 |
| `008` | coluna `kind` em `sport_locations` (estabelecimento ou público) e `nearby_locations` devolvendo-a (issue #37) — aplicada em produção em 18/09/2026 | v2 |
| `009` | `profiles.postal_code` e o `update` estreitado para incluí-la (issue #37) — aplicada em produção em 19/09/2026 | v2 |
| `010` | `groups`, `group_members`, `is_member()`, `is_admin()`, `add_creator_as_admin()`, `group_stats`, RLS | v3 |
| `011` | `shares_group_with()`, view `public_profiles` | v3 |
| `012` | `groups.description`, `contact_url`, `meets_days`, `meets_time`; allowlist de domínios | v3 |
| `013` | `profiles.active_sport_slug` (o esporte ativo), o trigger que o devolve ao 1º lugar a cada resultado novo e o backfill das contas com resultado (issue #64) — **ainda não aplicada em produção** | #64 |
| `014` | `closed_at` em `sport_locations`, ignorada por `nearby_locations` e pela leitura pública (issue #40) | v2 |
| `015` | `location_reports` | v2 |
| `016` | `messages`, `message_mentions`, `group_reads`, `group_mutes` | v4 |
| `017` | `events`, `event_rsvps` | v4 |
| `018` | buckets de storage e policies | v4 |

Quatro migrations não estavam neste plano, e cada uma empurrou o resto um número abaixo.
As duas de correção da Fase 5 (`004` e `005`) foram as primeiras. Depois a pesquisa de
locais (issue #37) trouxe outras duas: a `008`, quando a pesquisa separou estabelecimentos
de equipamentos públicos, e a `009`, quando a tela de locais precisou do CEP guardado no
perfil para abrir já listando. Ficam registradas em vez de renumeradas: migration aplicada
não muda de nome, e a numeração do plano nunca foi promessa — é ordem.

A v3 mexeu na tabela por dois motivos. O primeiro é o caso limpo da regra: as duas
migrations da comunidade estavam no plano, como `012` e `013`, e nenhuma migration nova
apareceu — elas só foram construídas antes das duas da v2 que ainda faltavam. Então são a
`010` e a `011`.

O segundo é uma migration que o plano **não** previa, a `012`. Ela existe porque a v3, do
jeito que o plano a desenhava, não fechava o ciclo: dava para descobrir um grupo, entrar
nele e ver uma lista de nomes — e não havia como combinar de aparecer. O plano jogava isso
inteiro para o chat da v4, e chat é a peça mais cara e a que mais encosta no escopo negativo
do brief §5. A `012` resolve por outro caminho, muito mais barato: o grupo diz quando treina
e aponta para onde ele já conversa. Ver §5.

Com ela, `closed_at` e `location_reports` descem três números, e a v4 inteira desce um.
Ordem se reordena; o que nunca muda de nome é migration já aplicada, e nenhuma destas foi.

A sexta fora do plano, depois das quatro acima e da `012`, é a `013`, do esporte ativo (issue #64, critérios 21 a 23). O
esporte ativo pertence à conta e só muda por dois caminhos: a escolha explícita da pessoa e
um resultado novo, que o devolve ao 1º lugar desse resultado. O segundo caminho é um trigger
em `quiz_submissions`, para a regra não depender de a action lembrar dela. O `update` da
coluna foi concedido **antes** da tela que o faz (o controle vem com a home), e é a única
exceção à regra da `005` de o grant crescer junto com a tela: a #64 define que a escolha
pode ser gravada desde já. Com ela, `closed_at` e `location_reports` descem mais um número.

Por isso `location_reports`, que o plano original chamava de `009`, é hoje a `015`, e o
`closed_at` da issue #40 ocupa a `014`.

Toda migration cria a tabela **e** habilita RLS com suas políticas, no mesmo arquivo.
Nunca como passo manual no painel — foi assim que as políticas de `profiles` e
`addresses` sumiram do repositório do protótipo e se tornaram impossíveis de auditar.
