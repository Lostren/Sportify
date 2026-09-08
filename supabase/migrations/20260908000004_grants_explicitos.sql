-- Alinha os privilégios de tabela ao que as políticas de RLS realmente dizem.
--
-- O problema que esta migration corrige só apareceu quando o banco subiu para a nuvem.
-- As migrations 001 a 003 apenas concedem (`grant`), nunca revogam, na suposição de que
-- o que não foi concedido não existe. Isso é verdade no Postgres do `supabase start` e
-- **falso** no projeto da nuvem, cujos default privileges entregam a `anon` e a
-- `service_role` os verbos de escrita em toda tabela nova de `public`.
--
-- O sintoma, medido pelo PostgREST com a chave `anon` do projeto:
--
--                                   local          nuvem
--   delete em profiles           401 (42501)    204 (0 linhas)
--   delete em quiz_submissions   401 (42501)    204 (0 linhas)
--   delete em cities             401 (42501)    204 (0 linhas)
--
-- Nada foi apagado nem vazou: a RLS está ligada nas três e nenhuma tem política
-- permissiva para esses verbos. Mas a diferença importa. No local havia duas barreiras
-- independentes — o privilégio e a política. Na nuvem restava uma. Uma política escrita
-- larga demais no futuro, ou uma tabela que esqueça o `enable row level security`,
-- viraria escrita anônima lá e continuaria barrada aqui — a divergência que faz um bug
-- passar em desenvolvimento e só existir em produção.
--
-- Revogar antes de conceder também torna as migrations descritivas em vez de
-- incrementais: depois desta, o privilégio de cada papel é o que está escrito aqui,
-- independente do que o ambiente tenha decidido entregar de brinde.

-- ── Ponto de partida conhecido ───────────────────────────────────────────────────
-- `authenticated` entra na lista para que os grants abaixo sejam a definição completa,
-- e não um acréscimo ao que já houvesse.

revoke all on public.cities from anon, authenticated, service_role;
revoke all on public.profiles from anon, authenticated, service_role;
revoke all on public.quiz_submissions from anon, authenticated, service_role;

-- ── cities ───────────────────────────────────────────────────────────────────────
-- Tabela de referência, pública para leitura: o formulário de cadastro precisa dela
-- antes de existir sessão. Escrita é por migration.

grant select on public.cities to anon, authenticated;

-- ── profiles ─────────────────────────────────────────────────────────────────────
-- Sem `insert` (o perfil só nasce pelo trigger) e sem `delete` (some por cascade com a
-- conta). `anon` fica de fora: as políticas comparam com `auth.uid()`, nulo sem sessão.

grant select, update on public.profiles to authenticated;

-- ── quiz_submissions ─────────────────────────────────────────────────────────────
-- Histórico imutável: escreve-se uma vez e nunca se reescreve. O `update` é só da
-- coluna `feedback` — a granularidade é o que impede refazer o resultado de uma
-- tentativa antiga, e o trigger da migration 003 é a segunda linha dessa mesma defesa.

grant select, insert on public.quiz_submissions to authenticated;
grant update (feedback) on public.quiz_submissions to authenticated;

-- ── A raiz, para as próximas tabelas ─────────────────────────────────────────────
-- Sem isto, a migration 005 recria o problema: a tabela nova nasceria na nuvem com os
-- verbos de escrita já entregues a `anon`, e quem a escrevesse não teria como perceber.
-- `authenticated` sai da regra de default de propósito — o padrão passa a ser "nenhum
-- papel alcança tabela nova até que uma migration diga qual verbo, para quem".

alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
