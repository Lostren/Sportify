-- Migration 001 — extensões e `cities`
-- Ver docs/data-model.md §3 (v1) e §9 (ordem das migrations).
--
-- `cities` é tabela de referência: leitura pública, escrita apenas por migration.
-- Ela nasce aqui porque `profiles.city_id` (002) a referencia.

-- PostGIS entra desde já: a v2 (locais esportivos) depende dele para o índice GIST e
-- a busca por proximidade. Instalar agora evita uma migration só de extensão depois.
create extension if not exists postgis with schema extensions;

create table public.cities (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  state      char(2) not null,
  latitude   numeric(9, 6) not null,
  longitude  numeric(9, 6) not null,
  unique (name, state)
);

comment on table public.cities is
  'Cidades atendidas. Referência: escrita só por migration, leitura pública.';

-- RLS na mesma migration que cria a tabela — nunca como passo manual no painel.
alter table public.cities enable row level security;

create policy "cities: leitura pública"
  on public.cities
  for select
  using (true);

-- RLS decide *quais linhas*; o GRANT decide *se a role alcança a tabela*. Sem ele o
-- PostgREST responde "permission denied for table cities" antes de a política ser
-- avaliada — e nenhum teste feito como `postgres` enxerga isso, porque o dono da
-- tabela escapa das duas checagens.
--
-- Só `select`: escrita em tabela de referência é por migration.
grant select on public.cities to anon, authenticated;

-- Seed: a Grande Vitória/ES, escopo declarado do produto (product-brief.md §2).
-- Coordenadas são o centroide de cada município.
insert into public.cities (name, state, latitude, longitude) values
  ('Vitória',    'ES', -20.315500, -40.312800),
  ('Vila Velha', 'ES', -20.329700, -40.292500),
  ('Cariacica',  'ES', -20.263400, -40.416600),
  ('Serra',      'ES', -20.128800, -40.307800)
on conflict (name, state) do nothing;
