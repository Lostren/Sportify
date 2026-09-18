-- Migration 008 — o ramo de cada local: estabelecimento ou equipamento público
-- Ver docs/data-model.md §4 e a issue #37.
--
-- A pesquisa de locais tem dois ramos, com fontes diferentes: estabelecimentos (academia,
-- estúdio, dojo, arena, clube), que vêm do CNPJ, e equipamentos públicos (quadra de praça,
-- pista, orla, núcleo de programa municipal), que vêm das prefeituras. O app mostra a
-- diferença, porque para quem vai começar um esporte importa se é de graça.
--
-- `not null` sem default: a tabela ainda está vazia em produção, e um default escolheria
-- o ramo por quem não pesquisou. Se houver linha, a migration falha em vez de adivinhar.

alter table public.sport_locations
  add column kind text not null check (kind in ('estabelecimento', 'publico'));

comment on column public.sport_locations.kind is
  'estabelecimento (empresa, em geral paga) ou publico (equipamento ou programa público).';

-- ── nearby_locations devolve o ramo ──────────────────────────────────────────────
-- O tipo de retorno muda, e `create or replace` não troca tipo de retorno: é `drop` e
-- `create`. Corpo, `security invoker` e grants iguais aos da 007, mais a coluna `kind`.

drop function public.nearby_locations(text, double precision, double precision, integer);

create function public.nearby_locations(
  p_sport_slug    text,
  p_lat           double precision,
  p_lng           double precision,
  p_radius_meters integer default 5000
)
returns table (
  id               uuid,
  name             text,
  kind             text,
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
    sl.kind,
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
  order by 10
  limit 50;
$$;

comment on function public.nearby_locations is
  'Até 50 locais do esporte dentro do raio, do mais perto ao mais longe.';

-- Função recriada nasce executável por PUBLIC de novo: o `revoke` da 007 foi junto com o
-- `drop`, e é repetido aqui.
revoke all on function public.nearby_locations(text, double precision, double precision, integer)
  from public, anon, authenticated, service_role;

grant execute on function public.nearby_locations(text, double precision, double precision, integer)
  to anon, authenticated;
