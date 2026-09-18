-- Os privilégios padrão de `public`, para rodar ANTES do schema (docs/rollback.md §5.4).
--
-- São as duas últimas linhas da migration `20260908000004_grants_explicitos.sql`, que é a
-- fonte. Elas estão aqui porque a migration inteira não roda num alvo vazio: os `revoke` e
-- os `grant` dela nomeiam `public.cities`, `public.profiles` e `public.quiz_submissions`,
-- que só existem depois da carga do schema.
--
-- `scripts/defaults-004.test.mjs` recusa qualquer divergência entre este arquivo e o fim
-- daquela migration. Mudou lá, muda aqui — e o `npm run verify` acusa se não mudar.
--
-- POR QUE ANTES, E NÃO SÓ DEPOIS. Medido em 13 de setembro de 2026 (§7.4): o projeto novo
-- nasce com `anon=Dxtm` no default de tabelas de `public`, e toda tabela que a carga do
-- schema cria herda isso. O `GRANT` do dump só acrescenta, então as tabelas restauradas
-- ficavam com `TRUNCATE`, `REFERENCES`, `TRIGGER` e `MAINTAIN` para `anon`, `authenticated`
-- e `service_role` — 36 grants que a origem não tem. Rodar estas linhas depois da carga,
-- como a §5.5 fazia sozinha, não alcança tabela que já existe: `ALTER DEFAULT PRIVILEGES`
-- muda o que as PRÓXIMAS tabelas herdam, e nada do que já foi criado.
--
-- A §5.5 continua rodando o mesmo arquivo depois da carga. As duas linhas são idempotentes,
-- e ali elas valem para tabela criada fora do dump.

alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
