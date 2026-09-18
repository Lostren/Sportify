-- Migration 006 — `sports`
-- Ver docs/data-model.md §2 (a costura entre catálogo e banco) e §9 (ordem).
--
-- O catálogo dos 20 esportes vive em `src/features/sports/catalog/`, não no banco. Esta
-- tabela guarda só o slug, e existe por um motivo: dar chave estrangeira às tabelas da
-- v2 (`sport_locations`, `city_sport_coverage`). Sem ela, `sport_slug` seria texto solto,
-- e uma linha apontando para 'ciclismoo' entraria sem erro.
--
-- As duas cópias — o array `SPORTS` e as linhas daqui — são comparadas pelo
-- `e2e/catalogo-no-banco.spec.ts`, contra o banco de verdade. Esporte novo no catálogo
-- exige migration nova com o slug, ou o teste falha.

create table public.sports (
  -- Mesmo formato que o `catalog.test.ts` exige: kebab-case, seguro para URL.
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

comment on table public.sports is
  'Slugs do catálogo versionado, só para integridade referencial. Escrita só por migration.';

-- RLS na mesma migration que cria a tabela — nunca como passo manual no painel.
alter table public.sports enable row level security;

create policy "sports: leitura pública"
  on public.sports
  for select
  using (true);

-- Descritiva, como a 004: revoga antes de conceder, e o privilégio de cada papel é o que
-- está escrito aqui. Os default privileges da 004 já deixam a tabela nascer sem grant
-- para `postgres`, mas o `revoke` não depende disso.
--
-- Só `select`, como `cities`: tabela de referência, e os slugs já são públicos nas URLs
-- de `/esporte/[slug]`. Escrita é por migration.
revoke all on public.sports from anon, authenticated, service_role;

grant select on public.sports to anon, authenticated;

-- Seed: os 20 slugs de `SPORTS`, em ordem alfabética.
insert into public.sports (slug) values
  ('basquete'),
  ('beach-tennis'),
  ('ciclismo'),
  ('corrida'),
  ('crossfit'),
  ('danca'),
  ('escalada'),
  ('futebol'),
  ('jiu-jitsu'),
  ('judo'),
  ('kitesurf'),
  ('musculacao'),
  ('natacao'),
  ('skate'),
  ('skimboard'),
  ('stand-up-paddle'),
  ('surf'),
  ('tenis'),
  ('volei'),
  ('yoga')
on conflict (slug) do nothing;
