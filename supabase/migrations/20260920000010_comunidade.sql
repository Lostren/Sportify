-- Migration 010 — comunidade: `groups`, `group_members` e a RLS de grupo aberto
-- Ver docs/data-model.md §5 (v3), §7 (recursão de RLS), §8 (decisões A e B) e §9 (ordem).
--
-- O §9 reservava a `010` para o `closed_at` e a `012` para a comunidade. A comunidade veio
-- antes, então ela é a `010` e as duas da v2 descem um número — a numeração do plano é
-- ordem, nunca promessa, e migration aplicada não muda de nome.
--
-- **Grupo é aberto** (decisão A, §8): qualquer conta autenticada descobre e entra sozinha.
-- Não existe fila de solicitação nem `groups.visibility`. O caminho de volta é aditivo,
-- então adiar não cria dívida.
--
-- Três correções do protótipo estão materializadas aqui, e cada uma custou um bug:
--   - chave primária composta em `group_members`, no lugar do `update({})` vazio que
--     deixava a mesma pessoa entrar várias vezes e inflava a contagem;
--   - relação por `group_id`, nunca por `group_name` — dois grupos homônimos de esportes
--     diferentes compartilhavam membros;
--   - RLS por participação isolada em função `security definer`, sem a qual uma policy em
--     `group_members` que consulta `group_members` entra em recursão infinita (§7).

-- ── groups ───────────────────────────────────────────────────────────────────────

create table public.groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 3 and 60),
  sport_slug   text not null references public.sports (slug),
  city_id      uuid not null references public.cities (id),
  -- Nullable de propósito (decisão B, §8): o grupo se ancora numa quadra onde a
  -- importação do OSM cobriu, ou fica só na cidade quando não. "Quem treina nesta
  -- quadra" é o cruzamento da v2 com a v3, e o custo é uma coluna que aceita null.
  location_id  uuid references public.sport_locations (id),
  level        text check (level in ('iniciante', 'intermediario', 'avancado', 'todos')),
  -- Sem `on delete`, portanto restrito: apagar a conta de quem criou um grupo falha em
  -- vez de escolher sozinha entre apagar o grupo dos outros membros e mentir sobre a
  -- autoria. Não há caminho de exclusão de conta no app; quando houver, ele decide.
  created_by   uuid not null references public.profiles (id),
  created_at   timestamptz not null default now()
);

comment on table public.groups is
  'Grupo de treino. Aberto: qualquer conta autenticada descobre e entra sozinha (data-model.md §8, decisão A).';
comment on column public.groups.location_id is
  'Local de referência, quando existe na base. Null = o grupo é da cidade (decisão B, §8).';

create index groups_sport_city_idx on public.groups (sport_slug, city_id);
create index groups_location_idx on public.groups (location_id) where location_id is not null;

-- ── group_members ────────────────────────────────────────────────────────────────

create table public.group_members (
  group_id   uuid not null references public.groups (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       text not null default 'membro' check (role in ('membro', 'admin')),
  joined_at  timestamptz not null default now(),
  -- A chave composta é o conserto principal: entrar duas vezes no mesmo grupo é
  -- impossível por construção, sem depender de o app se comportar.
  primary key (group_id, user_id)
);

comment on table public.group_members is
  'Participação. A PK composta impede entrada duplicada; o papel de admin vem do trigger, nunca do cliente.';

-- A PK serve "quem está no grupo"; este índice serve "de quais grupos eu participo",
-- que é a pergunta de toda tela de comunidade e do próprio `is_member()`.
create index group_members_user_idx on public.group_members (user_id);

-- ── RLS por participação, sem recursão ───────────────────────────────────────────
-- ⚠️ Uma policy em `group_members` que consulta `group_members` entra em recursão
-- infinita no Postgres. As duas funções abaixo rodam como dono (`security definer`),
-- fora da RLS, e é isso que quebra o ciclo. `search_path` vazio e nomes qualificados,
-- como em toda função deste repositório — nenhum schema do caminho do usuário é
-- consultado, e a função não muda de significado conforme quem chama.

create function public.is_member(target_group uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group and user_id = auth.uid()
  );
$$;

create function public.is_admin(target_group uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group and user_id = auth.uid() and role = 'admin'
  );
$$;

comment on function public.is_member is
  'A sessão participa do grupo? security definer para não recursar na RLS de group_members (data-model.md §7).';
comment on function public.is_admin is
  'A sessão é admin do grupo? Mesma razão de is_member().';

-- As duas só respondem sobre `auth.uid()`, então não há o que vazar chamando-as direto.
-- O revoke mesmo assim: função nova nasce executável por PUBLIC (issue #31), e o que vale
-- é o que está escrito aqui, não o que o ambiente entregou de brinde.
revoke all on function public.is_member(uuid) from public, anon, authenticated, service_role;
revoke all on function public.is_admin(uuid) from public, anon, authenticated, service_role;

grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.is_admin(uuid) to authenticated;

-- ── O criador vira admin por trigger ─────────────────────────────────────────────
-- ⚠️ E nunca por insert do cliente. É o que permite o `role = 'membro'` na policy de
-- insert abaixo, que por sua vez é o que impede entrar em grupo alheio já como admin.

create function public.add_creator_as_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'admin');
  return new;
end;
$$;

create trigger groups_creator_admin
  after insert on public.groups
  for each row
  execute function public.add_creator_as_admin();

-- Trigger roda por conta do gatilho, não do grant. Chamável por ninguém: é uma função
-- security definer que escreve papel de admin, e o único jeito legítimo de invocá-la é
-- inserindo em `groups`, onde a policy confere o `created_by`.
revoke all on function public.add_creator_as_admin() from public, anon, authenticated, service_role;

-- ── Políticas ────────────────────────────────────────────────────────────────────
-- `(select auth.uid())` e não `auth.uid()`: a subconsulta é avaliada uma vez por
-- consulta em vez de uma vez por linha, como nas policies da 002.

alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create policy "groups: qualquer autenticado descobre"
  on public.groups
  for select
  using ((select auth.uid()) is not null);

create policy "groups: qualquer autenticado cria"
  on public.groups
  for insert
  with check ((select auth.uid()) = created_by);

create policy "groups: só admin edita"
  on public.groups
  for update
  using (public.is_admin(id))
  with check (public.is_admin(id));

-- Sem policy de delete: grupo não se apaga pela API. Quem quiser sair, sai; um grupo
-- vazio é barato e apagar leva junto o histórico dos outros. Se virar necessidade, entra
-- como policy própria, restrita a admin, e não por afrouxamento desta.

-- A lista de quem está no grupo só aparece para quem já entrou. A contagem, não: ela vem
-- da view `group_stats`, logo abaixo.
create policy "group_members: vejo os meus grupos"
  on public.group_members
  for select
  using (public.is_member(group_id));

-- ⚠️ O `role = 'membro'` não é detalhe. Sem ele, "entrar em nome próprio" permitiria
-- entrar em qualquer grupo já como admin — escalada de privilégio em uma linha.
create policy "group_members: entro sozinho"
  on public.group_members
  for insert
  with check ((select auth.uid()) = user_id and role = 'membro');

create policy "group_members: saio sozinho"
  on public.group_members
  for delete
  using ((select auth.uid()) = user_id);

-- Promover a admin é privilégio de admin, nunca do próprio interessado.
create policy "group_members: admin gerencia papéis"
  on public.group_members
  for update
  using (public.is_admin(group_id))
  with check (public.is_admin(group_id));

-- ── group_stats ──────────────────────────────────────────────────────────────────
-- A contagem de membros aparece na listagem **antes** de entrar; a lista de nomes, não.
-- Isso exige uma superfície que devolva só o agregado.
--
-- ⚠️ `security_invoker = off` faz a view rodar com o dono, contornando a RLS de
-- `group_members`. É a única exceção de RLS do projeto, e está escrita em vez de
-- implícita (data-model.md §5). Correta aqui justamente porque as duas colunas são
-- `group_id` e um `count` — nunca identidade. Coluna nova nesta view é mudança de
-- decisão, não manutenção.

create view public.group_stats with (security_invoker = off) as
  select g.id as group_id, count(m.user_id) as member_count
  from public.groups g
  left join public.group_members m on m.group_id = g.id
  group by g.id;

comment on view public.group_stats is
  'Só a contagem de membros por grupo. security_invoker = off de propósito: contorna a RLS para mostrar o número antes de entrar, sem vazar nomes (data-model.md §5).';

-- ── Privilégios ──────────────────────────────────────────────────────────────────
-- Descritivos como na 004: revoga antes de conceder, e o privilégio de cada papel é o que
-- está escrito aqui. `anon` fica de fora das três — o grupo é aberto para quem tem conta,
-- e toda policy acima compara com `auth.uid()`, nulo sem sessão.
--
-- A granularidade do `update` é a mesma ideia do `update (feedback)` da 004: o que a
-- policy permite é editar o grupo e mexer em papel, não reescrever autoria nem data.

revoke all on public.groups from anon, authenticated, service_role;
revoke all on public.group_members from anon, authenticated, service_role;
revoke all on public.group_stats from anon, authenticated, service_role;

grant select, insert on public.groups to authenticated;
grant update (name, sport_slug, city_id, location_id, level) on public.groups to authenticated;

grant select, delete on public.group_members to authenticated;
grant insert (group_id, user_id, role) on public.group_members to authenticated;
grant update (role) on public.group_members to authenticated;

grant select on public.group_stats to authenticated;
