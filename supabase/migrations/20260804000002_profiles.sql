-- Migration 002 — `profiles`, trigger de criação e RLS
-- Ver docs/data-model.md §3 (v1) e §9 (ordem das migrations).
--
-- Decisões que este arquivo materializa:
--   - o perfil nasce por trigger em auth.users, não por insert do cliente: elimina o
--     cadastro em dois passos sem transação, que no protótipo deixava conta sem perfil;
--   - `birth_year`, não `age`, porque idade guardada como número fica errada sozinha;
--   - sem rua, número e complemento — cidade e bairro bastam para a v1;
--   - `avatar_path` (caminho no storage), não `avatar_url`, para poder assinar a URL
--     na leitura e fechar o acesso depois.

create table public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text not null check (char_length(display_name) between 2 and 40),
  birth_year    smallint check (birth_year between 1900 and 2020),
  city_id       uuid references public.cities (id),
  neighborhood  text,
  avatar_path   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.profiles is
  'Perfil do usuário. Criado por trigger em auth.users; o cliente nunca insere.';
comment on column public.profiles.avatar_path is
  'Caminho no storage, não URL pública. A URL é assinada na leitura.';

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Criação do perfil junto com a conta
-- ---------------------------------------------------------------------------

-- Roda como owner (security definer) para poder inserir apesar do RLS, e com
-- search_path vazio para que nenhum schema no caminho do usuário seja consultado.
--
-- A função é deliberadamente tolerante: qualquer exceção aqui aborta o insert em
-- auth.users e o cadastro inteiro falha. Por isso os metadados são saneados em vez
-- de confiados — nome fora do range e ano inválido viram valor padrão, não erro.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
  v_birth_year   smallint;
  v_city_id      uuid;
begin
  v_display_name := nullif(trim(new.raw_user_meta_data ->> 'display_name'), '');

  if v_display_name is null or char_length(v_display_name) < 2 then
    v_display_name := nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), '');
  end if;

  if v_display_name is null or char_length(v_display_name) < 2 then
    v_display_name := 'Atleta';
  end if;

  v_display_name := left(v_display_name, 40);

  begin
    v_birth_year := (new.raw_user_meta_data ->> 'birth_year')::smallint;
    if v_birth_year not between 1900 and 2020 then
      v_birth_year := null;
    end if;
  exception
    when others then v_birth_year := null;
  end;

  begin
    v_city_id := (new.raw_user_meta_data ->> 'city_id')::uuid;
    if not exists (select 1 from public.cities where id = v_city_id) then
      v_city_id := null;
    end if;
  exception
    when others then v_city_id := null;
  end;

  insert into public.profiles (id, display_name, birth_year, city_id)
  values (new.id, v_display_name, v_birth_year, v_city_id);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

create policy "profiles: leio o meu"
  on public.profiles
  for select
  using ((select auth.uid()) = id);

-- Sem política de insert: o perfil só nasce pelo trigger acima.
-- Sem política de delete: some junto com a conta, por cascade.
create policy "profiles: edito o meu"
  on public.profiles
  for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- O GRANT acompanha as políticas acima, verbo a verbo: sem `insert` (o perfil só nasce
-- pelo trigger) e sem `delete` (some por cascade com a conta).
--
-- `anon` fica de fora de propósito: as duas políticas comparam com `auth.uid()`, que é
-- nulo para quem não tem sessão — dar select a anon só produziria zero linhas com uma
-- superfície a mais.
grant select, update on public.profiles to authenticated;
