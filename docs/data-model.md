# Sportify — Modelo de Dados

Companheiro de [product-brief.md](./product-brief.md) (o *porquê*) e
[rebuild-plan.md](./rebuild-plan.md) (o *como*). Este documento define **o que é
guardado, onde, e quem pode ler**.

> **Status por fase**
> — v1 (`profiles`, `quiz_submissions`, `cities`): fechado, pronto para implementar.
> — v2 (locais): estrutura definida, detalhes de importação em aberto.
> — v3/v4 (grupos, chat): estrutura definida, dependente das três decisões da §8.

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

**Como o seed se mantém honesto:** um script lê o catálogo e gera o SQL; um teste no CI
compara o conteúdo da tabela com `SPORTS.map(s => s.slug)` e falha se divergirem. Sem
essa verificação, a duplicação vira dessincronia em algumas semanas.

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
  neighborhood  text,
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
create policy "submissions: só as minhas" on quiz_submissions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Na v3 a política de `profiles` se amplia para incluir membros dos mesmos grupos (§6).

## 4. v2 — Explore (locais)

```sql
create table sport_locations (
  id                  uuid primary key default gen_random_uuid(),
  sport_slug          text not null references sports(slug),
  city_id             uuid not null references cities(id),
  name                text not null,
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

### Storage

Dois buckets, ambos **privados**, com URL assinada na leitura:

| Bucket | Conteúdo | Quem lê |
| --- | --- | --- |
| `avatars` | foto de perfil | conforme decisão C (§8) |
| `group-uploads` | mídia de chat | membros do grupo |

O protótipo usava um único bucket público chamado `chat-uploads`, que também guardava
avatares — qualquer pessoa com o link acessava qualquer arquivo, para sempre. O caminho
dos arquivos inclui o `group_id`, permitindo policy de storage por participação.

## 8. Decisões em aberto

As três travam a v3. Nenhuma bloqueia as Fases 2 a 5, então dá para seguir sem elas —
mas precisam de resposta antes de qualquer linha de código de comunidade.

### A. Grupo é aberto ou tem aprovação?

| Opção | Consequência |
| --- | --- |
| **Aberto** — qualquer usuário entra sozinho | Policy simples (`insert` livre em `group_members` para si mesmo). Menos atrito, mais crescimento. Risco de grupo virar terra de ninguém. |
| **Com aprovação** — o criador aceita | Precisa de `group_join_requests` e de papel `admin` operante. Mais controle, mais atrito, e alguém tem que administrar. |

Inclinação: **aberto na v3**. Aprovação é complexidade que só se paga quando há abuso
real, e não haverá com dezenas de usuários.

### B. Grupo se atrela a um local ou só à cidade?

`groups.location_id` está no schema como nullable justamente por causa desta pergunta.

| Opção | Consequência |
| --- | --- |
| **Só cidade** | Simples, funciona sem base de locais madura. Perde a ligação entre as fases 2 e 3. |
| **Local opcional** | Permite "quem treina nesta quadra", que é o encontro das duas metades do produto — mas só funciona bem onde a importação do OSM cobriu. |

Inclinação: **local opcional**, exatamente como está. O custo é uma coluna nullable; o
ganho é a funcionalidade mais distintiva do produto inteiro.

### C. Perfil é visível para quem?

| Opção | Consequência |
| --- | --- |
| **Só para mim** | Máxima privacidade, mas o chat fica com nomes indisponíveis — inviável. |
| **Para membros dos meus grupos** | Equilíbrio. Exige policy com `exists` sobre grupos em comum. |
| **Para qualquer autenticado** | Simples, mas expõe nome e foto de todo mundo a qualquer conta criada. |

Inclinação: **membros dos meus grupos**, com um recorte importante — expor apenas
`display_name` e `avatar_path`. `birth_year`, `city_id` e `neighborhood` continuam
privados. Isso provavelmente pede uma view `public_profiles` em vez de abrir a tabela
inteira.

## 9. Ordem das migrations

| # | Conteúdo | Fase |
| --- | --- | --- |
| `001` | extensões (`postgis`), `cities` + seed das 4 cidades | 2 |
| `002` | `profiles`, trigger de criação, RLS | 2 |
| `003` | `quiz_submissions`, RLS | 3 |
| `004` | `sports` + seed do catálogo, verificação no CI | v2 |
| `005` | `sport_locations`, `city_sport_coverage`, índice GIST, RPC de proximidade | v2 |
| `006` | `location_reports` | v2 |
| `007` | `groups`, `group_members`, `is_member()`, RLS | v3 |
| `008` | `messages`, `message_mentions`, `group_reads`, `group_mutes` | v4 |
| `009` | `events`, `event_rsvps` | v4 |
| `010` | buckets de storage e policies | v4 |

Toda migration cria a tabela **e** habilita RLS com suas políticas, no mesmo arquivo.
Nunca como passo manual no painel — foi assim que as políticas de `profiles` e
`addresses` sumiram do repositório do protótipo e se tornaram impossíveis de auditar.
