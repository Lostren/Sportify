-- Migration 007 — locais de esporte, cobertura por cidade e busca por proximidade
-- Ver docs/data-model.md §4 (v2 — Explore) e §9 (ordem).
--
-- As duas tabelas são de referência, como `cities` e `sports`: leitura pública, escrita
-- só por migration ou importação feita como `postgres`. Nenhum papel da API escreve aqui.
-- A correção pelo usuário é a `location_reports`, na migration 008.

-- ── sport_locations ──────────────────────────────────────────────────────────────

create table public.sport_locations (
  id                  uuid primary key default gen_random_uuid(),
  sport_slug          text not null references public.sports (slug),
  city_id             uuid not null references public.cities (id),
  name                text not null,
  location            extensions.geography(point, 4326) not null,
  address             text,
  phone               text,
  website             text,
  opening_hours       text,
  source              text not null check (source in ('osm', 'manual')),
  source_external_id  text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (source, source_external_id)
);

comment on table public.sport_locations is
  'Locais reais de esporte. Leitura pública; escrita só por migration ou importação.';

create index sport_locations_location_idx on public.sport_locations using gist (location);
create index sport_locations_sport_city_idx on public.sport_locations (sport_slug, city_id);

-- A mesma função da migration 002: o dado do OSM envelhece, e `updated_at` diz quando
-- a linha foi mexida pela última vez.
create trigger sport_locations_set_updated_at
  before update on public.sport_locations
  for each row
  execute function public.set_updated_at();

-- ── city_sport_coverage ──────────────────────────────────────────────────────────
-- Nunca prometer local que não existe: se Cariacica não tem escalada importada, a tela
-- diz isso em vez de mostrar uma lista vazia que parece bug (data-model.md §4).

create table public.city_sport_coverage (
  city_id           uuid not null references public.cities (id),
  sport_slug        text not null references public.sports (slug),
  status            text not null check (status in ('importado', 'parcial', 'ausente')),
  last_imported_at  timestamptz,
  primary key (city_id, sport_slug)
);

comment on table public.city_sport_coverage is
  'Quanto da base de locais existe por cidade e esporte. Leitura pública; escrita só por importação.';

-- ── RLS e privilégios ────────────────────────────────────────────────────────────
-- Na mesma migration que cria as tabelas, e descritivos como a 004: revoga antes de
-- conceder. Só `select`, para `anon` também — local de esporte é informação pública.

alter table public.sport_locations enable row level security;
alter table public.city_sport_coverage enable row level security;

create policy "sport_locations: leitura pública"
  on public.sport_locations
  for select
  using (true);

create policy "city_sport_coverage: leitura pública"
  on public.city_sport_coverage
  for select
  using (true);

revoke all on public.sport_locations from anon, authenticated, service_role;
revoke all on public.city_sport_coverage from anon, authenticated, service_role;

grant select on public.sport_locations to anon, authenticated;
grant select on public.city_sport_coverage to anon, authenticated;

-- ── Busca por proximidade ────────────────────────────────────────────────────────
-- Base: legacy/migrations/002_get_nearby_locations.sql, com duas diferenças.
--
-- Sem o `name not like '% - %'` do protótipo, que descartava locais legítimos como
-- "Arena Vitória - Unidade 2". A limpeza acontece na importação, onde é visível.
--
-- `security invoker` (o padrão, escrito para não parecer esquecimento): a função lê com
-- os privilégios e a RLS de quem chama, e não abre nada que o `select` direto não abra.

create function public.nearby_locations(
  p_sport_slug    text,
  p_lat           double precision,
  p_lng           double precision,
  p_radius_meters integer default 5000
)
returns table (
  id               uuid,
  name             text,
  latitude         double precision,
  longitude        double precision,
  address          text,
  phone            text,
  website          text,
  opening_hours    text,
  distance_meters  double precision,
  city_name        text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with origem as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as ponto
  )
  select
    sl.id,
    sl.name,
    extensions.st_y(sl.location::extensions.geometry),
    extensions.st_x(sl.location::extensions.geometry),
    sl.address,
    sl.phone,
    sl.website,
    sl.opening_hours,
    extensions.st_distance(origem.ponto, sl.location),
    c.name
  from public.sport_locations sl
  join public.cities c on c.id = sl.city_id
  cross join origem
  where sl.sport_slug = p_sport_slug
    and extensions.st_dwithin(origem.ponto, sl.location, p_radius_meters)
  order by 9
  limit 50;
$$;

comment on function public.nearby_locations is
  'Até 50 locais do esporte dentro do raio, do mais perto ao mais longe.';

-- Função nova nasce executável por PUBLIC no Postgres, e a 004 só fechou os defaults de
-- tabela (issue #31). Então o `revoke` aqui é o que decide, e não um brinde do ambiente.
revoke all on function public.nearby_locations(text, double precision, double precision, integer)
  from public, anon, authenticated, service_role;

grant execute on function public.nearby_locations(text, double precision, double precision, integer)
  to anon, authenticated;
