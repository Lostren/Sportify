-- Retrato estrutural do banco, em linhas ordenadas e comparáveis.
--
-- Existe por causa do incidente que gerou as migrations 004 e 005: um privilégio
-- errado que passou pela suíte inteira porque tudo *executava*. Comando que sai com
-- código zero não prova que o banco está certo — o que prova é comparar o retrato de
-- dois bancos e não achar diferença.
--
-- Uso (ver docs/rollback.md §6):
--
--   psql "$URL_A" -q -At -f scripts/verifica-banco.sql > a.txt
--   psql "$URL_B" -q -At -f scripts/verifica-banco.sql > b.txt
--   diff a.txt b.txt
--
-- O `-q` não é opcional: sem ele o psql injeta `SET` na saída e polui o diff.
--
-- **A role precisa de `bypassrls`** — não de superusuário. Sem ele, as contagens da
-- seção A voltam zero *sem dar erro*, porque as políticas de profiles e
-- quiz_submissions comparam com auth.uid(), nulo fora de uma requisição. A linha
-- `0-identidade` declara sob qual role o retrato foi tirado, justamente para que isso
-- não passe despercebido.
--
-- Ler o resultado, nesta ordem:
--   - primeira linha é `0-identidade`? Se o arquivo está vazio, o retrato não foi
--     tirado — e dois arquivos vazios dão um diff limpo, que é o pior desfecho possível;
--   - última linha é `Z-fim`? Se não, a consulta abortou no meio;
--   - seção 0 diverge de propósito (nome do banco, role, versão). Leia, não compare;
--   - seções 1 a 9 são estruturais: diferença nelas é defeito;
--   - seção A é contagem, e diverge legitimamente entre dois momentos.
--
-- Serve também depois de todo `db push`: rode antes e depois, e o diff é exatamente o
-- que a migration mudou. É a forma barata de ver o que ela fez de verdade na nuvem,
-- em vez do que ela dizia que ia fazer.

-- Sem isto, um erro no meio da consulta deixa o psql sair com código 0 e a saída
-- vazia. Foi medido: a primeira versão deste arquivo tinha um erro de tipo, e é
-- exatamente isso que aconteceu.
\set ON_ERROR_STOP on

-- Sem search_path, `regclass` imprime o nome qualificado e nada depende de em que
-- schema o leitor estava. `pg_catalog` continua implícito, então as consultas abaixo
-- funcionam sem prefixo.
set search_path = '';

with retrato as (

  -- 0. Quem tirou o retrato. Existe por dois motivos: provar que o arquivo não está
  --    vazio, e denunciar um retrato tirado por role sem bypassrls — que produz
  --    contagens zeradas sem erro nenhum.
  select '0-identidade|' || current_database()
       || '|role=' || current_user
       || '|superuser=' || coalesce((select r.rolsuper::text from pg_roles r where r.rolname = current_user), '?')
       || '|bypassrls=' || coalesce((select r.rolbypassrls::text from pg_roles r where r.rolname = current_user), '?')
       || '|' || coalesce(substring(version() from 'PostgreSQL [0-9.]+'), 'versao=?') as linha

  union all

  -- 1. Extensões e onde moram. A 001 põe postgis em `extensions`, e a v2 depende dela.
  select '1-extensao|' || e.extname || '|' || n.nspname
  from pg_extension e
  join pg_namespace n on n.oid = e.extnamespace

  union all

  -- 2. Relações de `public` e se a RLS está ligada. Views e matviews entram junto de
  --    propósito: uma view sobre `profiles` concedida a `anon` não é coberta pela RLS
  --    da tabela de baixo a menos que seja `security_invoker` — e essa opção aparece
  --    na coluna `opcoes`.
  select '2-relacao|' || n.nspname || '.' || c.relname
       || '|tipo=' || c.relkind::text
       || '|rls=' || case when c.relrowsecurity then 'on' else 'off' end
       || '|forcada=' || case when c.relforcerowsecurity then 'on' else 'off' end
       || '|opcoes=' || coalesce(array_to_string(c.reloptions, ','), '-')
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')

  union all

  -- 3. Políticas, verbo a verbo, com a expressão. O texto de `qual` entra inteiro de
  --    propósito: política que volta com a condição trocada é indistinguível de
  --    política certa se só o nome for comparado.
  select '3-politica|' || p.schemaname || '.' || p.tablename
       || '|' || p.policyname
       || '|' || p.cmd
       || '|' || array_to_string(p.roles, ',')
       || '|using=' || coalesce(p.qual, '-')
       || '|check=' || coalesce(p.with_check, '-')
  from pg_policies p
  where p.schemaname = 'public'

  union all

  -- 4. Privilégios de tabela, por papel. A medição que gerou a 004 vive aqui.
  select '4-grant|' || n.nspname || '.' || c.relname
       || '|' || case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end
       || '|' || a.privilege_type
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  cross join lateral aclexplode(c.relacl) a
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')

  union all

  -- 4b. `aclexplode` é estrita: com `relacl` nulo ela devolve zero linhas e o `cross
  --     join lateral` faz a relação sumir da seção acima. Nulo significa "só o dono,
  --     implícito", que é diferente de "nenhum privilégio medido" — e a diferença
  --     importa, porque é o estado de uma tabela cujos `grant` falharam na restauração.
  select '4-grant|' || n.nspname || '.' || c.relname || '|(sem acl explicita)|-'
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and c.relacl is null

  union all

  -- 5. Privilégios por coluna. É onde a 005 mora — `update` de profiles estreitado a
  --    três colunas, e o `update (feedback)` de quiz_submissions da 003. Some numa
  --    restauração e o banco volta mais permissivo do que devia, sem erro nenhum.
  select '5-grant-coluna|' || n.nspname || '.' || c.relname || '.' || att.attname
       || '|' || case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end
       || '|' || a.privilege_type
  from pg_attribute att
  join pg_class c on c.oid = att.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  cross join lateral aclexplode(att.attacl) a
  where n.nspname = 'public' and att.attacl is not null

  union all

  -- 6. Privilégios padrão do schema (`alter default privileges`, final da 004). Não é
  --    privilégio de tabela: é a regra que decide o que a PRÓXIMA tabela vai nascer
  --    concedendo.
  --
  --    O estado correto para `public|postgres|tipo=r` é a linha existir contendo só a
  --    entrada do dono — `[postgres=arwdDxtm/postgres]`. O que se procura é a ausência
  --    de anon, authenticated e service_role DENTRO dos colchetes, não a ausência da
  --    linha. (E repare no `tipo=S`: a 004 revogou os defaults de tabelas, não os de
  --    sequences. Ver docs/rollback.md §2.2.)
  select '6-default-acl|' || coalesce(n.nspname, '(todos)')
       || '|' || pg_get_userbyid(d.defaclrole)
       || '|tipo=' || d.defaclobjtype::text
       || '|[' || coalesce(array_to_string(d.defaclacl, ','), '') || ']'
  from pg_default_acl d
  left join pg_namespace n on n.oid = d.defaclnamespace

  union all

  -- 7. Triggers, incluindo os de `auth`. Esta seção existe por causa do
  --    `on_auth_user_created`, que a 002 cria em auth.users: ele fica FORA de um dump
  --    escopado em `public`, e sem ele toda conta nova nasce sem perfil, em silêncio.
  --    Ver docs/rollback.md §2.1.
  select '7-trigger|' || n.nspname || '.' || c.relname
       || '|' || t.tgname
       || '|' || pn.nspname || '.' || p.proname
       || '|habilitado=' || t.tgenabled::text
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  join pg_proc p on p.oid = t.tgfoid
  join pg_namespace pn on pn.oid = p.pronamespace
  where not t.tgisinternal
    and n.nspname in ('public', 'auth', 'storage')

  union all

  -- 8. Funções de `public`, com security definer, search_path e ACL. As três do projeto
  --    são `set search_path = ''`, e `handle_new_user` é security definer — uma
  --    restauração que perca esses atributos muda quem a função é, não só onde ela
  --    está. O ACL entra porque `execute` concedido a mais gente é privilégio, e
  --    `handle_new_user` roda como dono.
  select '8-funcao|' || n.nspname || '.' || p.proname
       || '|secdef=' || p.prosecdef::text
       || '|config=' || coalesce(array_to_string(p.proconfig, ','), '-')
       || '|acl=' || coalesce(array_to_string(p.proacl, ','), '(padrao: execute para public)')
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'

  union all

  -- 9. Chaves estrangeiras e o que acontece no delete. `profiles.id -> auth.users` com
  --    cascade é o que faz apagar conta levar perfil e histórico junto: se o `c` virar
  --    `a` numa restauração, o cascade some e o banco passa a acumular órfão.
  select '9-fk|' || c.conrelid::regclass::text
       || '|' || c.conname
       || '|-> ' || c.confrelid::regclass::text
       || '|ondelete=' || c.confdeltype::text
  from pg_constraint c
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace

  union all

  -- A. Contagem de linhas. Diverge legitimamente entre dois momentos; serve para ver
  --    se a restauração trouxe os dados, não para exigir igualdade. Com role sem
  --    bypassrls as três primeiras voltam zero sem erro — ver o cabeçalho.
  select 'A-contagem|public.cities|'           || (select count(*) from public.cities)::text
  union all
  select 'A-contagem|public.profiles|'         || (select count(*) from public.profiles)::text
  union all
  select 'A-contagem|public.quiz_submissions|' || (select count(*) from public.quiz_submissions)::text
  union all
  select 'A-contagem|auth.users|'              || (select count(*) from auth.users)::text

  union all

  -- Z. Marcador de fim. Se a última linha do arquivo não for esta, o retrato veio
  --    truncado — e um retrato truncado comparado com outro truncado dá diff limpo.
  select 'Z-fim|retrato completo'
)
select linha from retrato order by 1;
