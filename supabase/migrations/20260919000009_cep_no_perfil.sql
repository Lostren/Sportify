-- O CEP passa a fazer parte do perfil (issue #37).
--
-- A tela de locais (`/locais/[slug]`) mede distância a partir de um CEP, que até aqui só
-- chegava pela URL e não sobrevivia à visita. Guardá-lo no perfil é o que permite a ela
-- já abrir listando, sem pedir de novo a cada vez.
--
-- É uma coluna só de propósito. O bairro sai do CEP em `data/ceps/*.json` (CNEFE do Censo
-- 2022) na hora de ler, e por isso `neighborhood` continua sem ninguém que a escreva:
-- gravar o bairro junto seria uma segunda cópia da mesma informação, livre para
-- discordar da primeira. Quem não sabe o próprio CEP escolhe o bairro no cadastro, e o
-- que fica gravado é o CEP que representa esse bairro — de novo, uma coluna só.
--
-- Oito dígitos sem máscara, que é a forma das chaves de `data/ceps/*.json`; a máscara é
-- assunto da tela. `null` é permitido porque as contas que já existem não têm CEP, e o
-- trigger abaixo continua saneando em vez de recusar.

alter table public.profiles
  add column postal_code text check (postal_code ~ '^[0-9]{8}$');

comment on column public.profiles.postal_code is
  'CEP de referência, só os oito dígitos. Origem da distância na tela de locais. O bairro '
  'correspondente sai de data/ceps/*.json na leitura, e não é gravado.';

-- O grant cresce junto com a tela que preenche a coluna, como a 005 deixou escrito.
grant update (postal_code) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- O trigger passa a ler o CEP do metadado do cadastro
-- ---------------------------------------------------------------------------

-- Mesma função da migration 002, com `postal_code` a mais. Continua tolerante pela mesma
-- razão de lá: qualquer exceção aqui aborta o insert em `auth.users` e derruba o cadastro
-- inteiro, então CEP malformado vira `null` e não erro.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
  v_birth_year   smallint;
  v_city_id      uuid;
  v_postal_code  text;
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

  v_postal_code := nullif(trim(new.raw_user_meta_data ->> 'postal_code'), '');
  if v_postal_code !~ '^[0-9]{8}$' then
    v_postal_code := null;
  end if;

  insert into public.profiles (id, display_name, birth_year, city_id, postal_code)
  values (new.id, v_display_name, v_birth_year, v_city_id, v_postal_code);

  return new;
end;
$$;
