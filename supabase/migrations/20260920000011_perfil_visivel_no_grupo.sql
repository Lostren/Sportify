-- Migration 011 — `shares_group_with()` e a view `public_profiles`
-- Ver docs/data-model.md §7 (visibilidade de perfil), §8 (decisão C) e §9 (ordem).
--
-- A migration 010 criou os grupos, mas a lista de membros ainda não tem nome para
-- mostrar: `profiles` está fechada desde a 002 e cada conta lê só a própria linha. Esta
-- migration abre exatamente o necessário, e nada além.
--
-- **A tabela não é afrouxada** (decisão C, §8). A exposição acontece por uma view com
-- colunas recortadas: terceiros enxergam `display_name` e `avatar_path`, e o
-- `birth_year`, o `city_id`, o `neighborhood` e o `postal_code` seguem privados mesmo
-- para quem divide grupo. O CEP é endereço, e é o que mais pesa nessa lista.
--
-- A regra derivada vale a partir daqui, e é de revisão de código: **nenhum join de UI
-- toca `profiles` de outra pessoa — sempre `public_profiles`.** A RLS da 002 já devolve
-- zero linhas para o join errado, então o sintoma é nome sumido, não erro.

-- ── shares_group_with ────────────────────────────────────────────────────────────
-- `security definer` pela mesma razão de `is_member()` (§7): a função consulta
-- `group_members`, cuja policy de select chama `is_member()`, que consulta
-- `group_members`. Rodando como dono, fora da RLS, não há ciclo.
--
-- A função existe separada da view porque a view não é a única a precisar dela: a
-- policy de leitura do bucket `avatars` é a mesma pergunta, e vai chamá-la quando o
-- storage entrar.

create function public.shares_group_with(target uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.group_members meus
    join public.group_members deles on deles.group_id = meus.group_id
    where meus.user_id = auth.uid() and deles.user_id = target
  );
$$;

comment on function public.shares_group_with is
  'A sessão divide algum grupo com esta pessoa? Base da visibilidade de perfil (data-model.md §8, decisão C).';

-- Responde só sobre `auth.uid()` de um lado, então é uma pergunta sobre a própria
-- sessão. Ainda assim o revoke, como na 007: função nova nasce executável por PUBLIC
-- (issue #31), e vale o que está escrito aqui.
revoke all on function public.shares_group_with(uuid) from public, anon, authenticated, service_role;

grant execute on function public.shares_group_with(uuid) to authenticated;

-- ── public_profiles ──────────────────────────────────────────────────────────────
-- ⚠️ **O filtro mora dentro da view, e é ele que faz o trabalho todo.** Com
-- `security_invoker = off` a view roda como dono e não enxerga a RLS de `profiles`;
-- sem o `where`, ela devolveria o nome de todos os usuários da base para qualquer
-- conta autenticada. É o erro fácil de cometer aqui, e não dá sintoma nenhum — a tela
-- fica igual, só o vazamento é que existe.
--
-- É a segunda e última exceção de RLS do projeto, junto com `group_stats` (010). As
-- duas estão escritas em vez de implícitas, e as duas se justificam pelo recorte: esta
-- devolve três colunas e só das pessoas que a sessão já encontra num grupo.
--
-- `or` e não `union`: a própria pessoa aparece aqui mesmo sem grupo nenhum, para a view
-- ser a única superfície de que a UI precisa numa lista de membros que inclui você.

create view public.public_profiles with (security_invoker = off) as
  select p.id, p.display_name, p.avatar_path
  from public.profiles p
  where p.id = auth.uid() or public.shares_group_with(p.id);

comment on view public.public_profiles is
  'Nome e foto de quem divide grupo com a sessão, mais a própria pessoa. security_invoker = off com filtro dentro: sem o where, vazaria a base inteira (data-model.md §7).';

-- `avatar_path` vem junto porque o recorte da decisão C são estas três colunas, e não
-- porque já haja o que ler: ninguém escreve a coluna (a 005 deixou `avatar_path` fora
-- do grant de update, de propósito) e o bucket `avatars` é migration de v4. A view não
-- muda quando isso chegar; o grant e a policy de storage é que crescem.

revoke all on public.public_profiles from anon, authenticated, service_role;

-- Só `select`, e só para quem tem sessão: as duas pernas do filtro comparam com
-- `auth.uid()`, nulo sem sessão, então `anon` só produziria zero linhas com uma
-- superfície a mais. Escrever continua sendo na tabela, pela policy da 002.
grant select on public.public_profiles to authenticated;
