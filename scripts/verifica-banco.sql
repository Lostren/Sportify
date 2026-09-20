-- Retrato estrutural do banco, em linhas ordenadas e comparáveis.
--
-- Existe por causa do incidente que gerou as migrations 004 e 005: um privilégio
-- errado que passou pela suíte inteira porque tudo *executava*. Comando que sai com
-- código zero não prova que o banco está certo — o que prova é comparar o retrato de
-- dois bancos pelas regras certas.
--
-- Uso numa restauração (ver docs/rollback.md §6). Da raiz do repositório, com a senha
-- em PGPASSWORD e a URL sem senha (§3.2), e os arquivos no cofre, nunca aqui:
--
--   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -q -At -f scripts/verifica-banco.sql > "${COFRE:?}/retrato-$DATA-antes.txt"
--   ... os dumps, a trava do alvo (que grava o carimbo), a carga, a §5.5 ...
--   PGPASSWORD="$SENHA_ALVO" psql "${URL_DO_ALVO:?}" -X -q -At -f scripts/verifica-banco.sql > "${COFRE:?}/retrato-$DATA-depois.txt"
--   node scripts/compara-retratos.mjs "$COFRE/retrato-$DATA-antes.txt" "$COFRE/retrato-$DATA-depois.txt" \
--     --excecoes "$COFRE/excecoes-$DATA.txt"
--
-- O `-q` não é opcional: sem ele o psql injeta `SET` na saída. O `-X` impede que um
-- ~/.psqlrc mude o formato.
--
-- **Quem lê as contagens precisa enxergar através da RLS.** `auth.users` e as tabelas de
-- `public` têm RLS ligada, e role que não a contorna conta zero *sem dar erro*. Contornam:
-- superusuário, role com `bypassrls`, e o dono da tabela (ou membro dele) quando a RLS não
-- é `force`. Role sem `select` não conta zero — dá erro. Este script não confia em quem
-- roda: cada contagem confere as duas coisas antes de contar, e no lugar do número
-- imprime `?rls`, `?sem-acesso` ou `?ausente`. O comparador trata qualquer `?` como falha.
--
-- As regras de leitura moram no comparador (scripts/compara-retratos.mjs), e não aqui:
--   - `0-identidade` TEM DE DIVERGIR entre antes e depois, e o depois tem de ser o banco
--     que a trava do alvo carimbou;
--   - `0-leitor`, `0-servidor`, `0-versao` e `1-extensao-versao` são para ler;
--   - `A-contagem` e `B-reverso` TÊM DE COINCIDIR, sem exceção possível;
--   - `B-orfao` tem de ser zero no retrato de depois, e não se compara com o antes: as FKs
--     de `auth` e `storage` são da plataforma e mudam de versão para versão;
--   - todo o resto é estrutural e tem de coincidir, salvo exceção declarada ANTES da carga.
--
-- Serve também depois de todo `db push`, e aí o uso é outro: rode antes e depois contra o
-- MESMO banco e leia o `diff` — ele é exatamente o que a migration mudou. Não é veredito,
-- e o comparador recusaria, com razão: a identidade coincide e as contagens se movem.

-- Sem isto, um erro no meio da consulta deixa o psql sair com código 0 e a saída
-- vazia. Foi medido: a primeira versão deste arquivo tinha um erro de tipo, e é
-- exatamente isso que aconteceu.
\set ON_ERROR_STOP on

-- Sem search_path, `regclass` imprime o nome qualificado e nada depende de em que
-- schema o leitor estava. `pg_catalog` continua implícito, então as consultas abaixo
-- funcionam sem prefixo.
set search_path = '';

with

-- Contagens, declaradas como texto e executadas uma a uma por `query_to_xml`. É o jeito
-- de contar tabela que pode não existir (o ledger antes da carga do histórico, `auth` num
-- Postgres cru) sem abortar o retrato inteiro: uma referência estática a tabela ausente
-- falha na análise da consulta, antes de qualquer linha sair.
contagem (linha, consulta, tabelas) as (
  values
    -- A. Linhas. Numa restauração, o retrato de antes foi tirado junto com o dump e o
    --    alvo tem de reproduzir exatamente estes números. Diferença é dado perdido ou
    --    sobrando — inclusive o que entrou depois do snapshot, se as escritas não pararam.
    ('A-contagem|public.cities',           'select count(*) as n from public.cities',           array['public.cities']),
    ('A-contagem|public.profiles',         'select count(*) as n from public.profiles',         array['public.profiles']),
    ('A-contagem|public.quiz_submissions', 'select count(*) as n from public.quiz_submissions', array['public.quiz_submissions']),
    -- A comunidade (migration 010). Entram aqui, e `sport_locations` não, porque estas duas
    -- guardam o que só o usuário produziu: grupo perdido na restauração não volta de
    -- importação nenhuma.
    ('A-contagem|public.groups',           'select count(*) as n from public.groups',           array['public.groups']),
    ('A-contagem|public.group_members',    'select count(*) as n from public.group_members',    array['public.group_members']),
    ('A-contagem|auth.users',              'select count(*) as n from auth.users',              array['auth.users']),
    ('A-contagem|auth.identities',         'select count(*) as n from auth.identities',         array['auth.identities']),
    -- O ledger vem num dump à parte (docs/rollback.md §5.5). Esquecê-lo dá `?ausente`.
    ('A-contagem|supabase_migrations.schema_migrations',
     'select count(*) as n from supabase_migrations.schema_migrations',
     array['supabase_migrations.schema_migrations']),

    -- B. O avesso das chaves estrangeiras, que nenhuma FK vigia. Conta que existe sem
    --    identidade ocupa o e-mail e não entra; conta sem perfil quebra o /quiz. Não têm de
    --    ser zero (conta anônima não tem identidade) — têm de coincidir com a origem.
    ('B-reverso|auth.users|sem-identidade',
     'select count(*) as n from auth.users u where not exists (select 1 from auth.identities i where i.user_id = u.id)',
     array['auth.users', 'auth.identities']),
    ('B-reverso|auth.users|sem-perfil',
     'select count(*) as n from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)',
     array['auth.users', 'public.profiles']),
    -- Grupo sem nenhum membro é grupo que ninguém administra: o trigger `groups_creator_admin`
    -- não rodou, ou o último membro saiu. Nenhuma FK vigia isso, e a carga roda com as FKs
    -- desligadas de qualquer forma. Não tem de ser zero — tem de coincidir com a origem.
    ('B-reverso|public.groups|sem-membro',
     'select count(*) as n from public.groups g where not exists (select 1 from public.group_members m where m.group_id = g.id)',
     array['public.groups', 'public.group_members']),
    ('B-reverso|public.groups|sem-admin',
     'select count(*) as n from public.groups g where not exists (select 1 from public.group_members m where m.group_id = g.id and m.role = ''admin'')',
     array['public.groups', 'public.group_members'])

  union all

  -- B. Órfãos de toda FK dos quatro schemas que o dump de dados carrega. A carga roda com
  --    `session_replication_role = replica`, que desliga a checagem de FK em todos eles —
  --    não só em `public`. Segue a semântica de MATCH SIMPLE: linha com alguma coluna da
  --    chave nula não é órfã.
  select
    'B-orfao|' || c.conrelid::regclass::text || '|' || c.conname,
    format(
      'select count(*) as n from %s f where %s and not exists (select 1 from %s p where %s)',
      c.conrelid::regclass,
      (select string_agg(format('f.%I is not null', fa.attname), ' and ' order by k.ordem)
         from unnest(c.conkey, c.confkey) with ordinality as k(filha, mae, ordem)
         join pg_attribute fa on fa.attrelid = c.conrelid and fa.attnum = k.filha),
      c.confrelid::regclass,
      (select string_agg(format('p.%I = f.%I', ma.attname, fa.attname), ' and ' order by k.ordem)
         from unnest(c.conkey, c.confkey) with ordinality as k(filha, mae, ordem)
         join pg_attribute fa on fa.attrelid = c.conrelid and fa.attnum = k.filha
         join pg_attribute ma on ma.attrelid = c.confrelid and ma.attnum = k.mae)
    ),
    array[c.conrelid::regclass::text, c.confrelid::regclass::text]
  from pg_constraint c
  join pg_namespace n on n.oid = c.connamespace
  where c.contype = 'f'
    and n.nspname in ('public', 'auth', 'storage', 'supabase_functions')
),

-- Por que uma contagem não pode ser confiada, se não pode. Nada de `to_regclass` aqui: sem
-- `usage` no schema ele levanta erro em vez de devolver nulo (medido com `authenticated`),
-- e o retrato inteiro abortaria. `pg_namespace` e `pg_class` qualquer papel lê. O `case` é
-- por tabela, e não dentro do agregado, porque `case` só avalia o ramo que alcança — e
-- `has_table_privilege` em tabela de schema sem `usage` também levanta erro.
bloqueio as (
  select
    ct.linha,
    ct.consulta,
    (select case max(case
                       when ns.oid is null then 3
                       when not has_schema_privilege(ns.oid, 'USAGE') then 2
                       when cl.oid is null then 3
                       when not has_table_privilege(cl.oid, 'SELECT') then 2
                       when cl.relrowsecurity
                            and not (r.rolsuper or r.rolbypassrls
                                     or (pg_has_role(cl.relowner, 'USAGE') and not cl.relforcerowsecurity))
                         then 1
                       else 0
                     end)
              when 3 then '?ausente'
              when 2 then '?sem-acesso'
              when 1 then '?rls'
            end
       from unnest(ct.tabelas) as t(nome)
       cross join pg_roles r
       left join pg_namespace ns on ns.nspname = split_part(t.nome, '.', 1)
       left join pg_class cl on cl.relnamespace = ns.oid and cl.relname = split_part(t.nome, '.', 2)
      where r.rolname = current_user) as motivo
  from contagem ct
),

retrato as (

  -- 0. De qual banco veio o retrato. `current_database()` e `current_user` são `postgres`
  --    em todo projeto Supabase. A identidade são três campos, e um banco é o mesmo só quando
  --    os três coincidem:
  --      - `cluster`, o identificador gravado no `initdb`. Sem privilégio para lê-lo, sai `?`
  --        — e o comparador recusa, porque identidade que não se prova diferente não é;
  --      - `oid` do banco dentro do cluster (5 em todo projeto Supabase);
  --      - `servidor`, o endereço da instância. Entrou na Fase I.1, porque os projetos do
  --        gerenciado nascem de imagens já inicializadas, e produção tem o `cluster` de
  --        outros projetos da mesma leva (§7.8). Pelo pooler, `inet_server_addr()` é o da
  --        instância, e não o do pooler: diferiu entre projetos e ficou estável entre conexões.
  --        Só o session pooler foi medido; loopback ou `socket` num alvo remoto a trava recusa.
  --        Se ele mudar para o mesmo banco, o comparador recusa — recusa falsa, não aprovação.
  --
  --    Um clone físico (restauração de backup do painel para projeto novo) herda o `cluster`.
  select '0-identidade|cluster='
       || coalesce(case when has_function_privilege('pg_catalog.pg_control_system()', 'execute')
                        then (select s.system_identifier::text from pg_control_system() s) end, '?')
       || '|banco=' || current_database()
       || '|oid=' || coalesce((select d.oid::text from pg_database d where d.datname = current_database()), '?')
       || '|servidor=' || coalesce(host(inet_server_addr()), 'socket')
       as linha

  union all

  -- Quem tirou o retrato, e por onde. Para ler, não para comparar.
  select '0-leitor|role=' || current_user
       || '|superuser=' || coalesce((select r.rolsuper::text from pg_roles r where r.rolname = current_user), '?')
       || '|bypassrls=' || coalesce((select r.rolbypassrls::text from pg_roles r where r.rolname = current_user), '?')

  union all

  select '0-servidor|' || coalesce(host(inet_server_addr()), 'socket') || ':' || coalesce(inet_server_port()::text, '-')

  union all

  select '0-versao|' || coalesce(substring(version() from 'PostgreSQL [0-9.]+'), '?')

  union all

  -- 1. Extensões, onde moram e de quem são. A 001 põe postgis em `extensions`, e a v2
  --    depende dela. A versão sai numa linha à parte, só para ler: ela é do projeto de
  --    destino (o dump traz `create extension` sem versão), e muda com a plataforma.
  select '1-extensao|' || e.extname || '|' || n.nspname
       || '|dono=' || pg_get_userbyid(e.extowner)
  from pg_extension e
  join pg_namespace n on n.oid = e.extnamespace

  union all

  select '1-extensao-versao|' || e.extname || '|' || e.extversion
  from pg_extension e

  union all

  -- 1b. Dono e ACL dos schemas que vêm do dump: `public` e o do histórico de migrations.
  --     O `usage on public` não vem de migration nenhuma: vem do projeto, e é o que um
  --     `drop schema public cascade` leva embora. Sem `usage`, `anon` e `authenticated`
  --     não alcançam tabela nenhuma, e todas as outras seções continuariam idênticas. Os
  --     schemas do Supabase (`auth`, `storage`, `extensions`) ficam de fora: a ACL deles é
  --     da plataforma e muda de versão para versão (docs/rollback.md §6.5).
  --
  --     Em toda ACL deste retrato o dono aparece como `(dono)`, e não pelo nome: assim uma
  --     troca de dono aparece numa linha só — a do objeto —, e não também em cada
  --     privilégio que o dono tem sobre ele. Uma linha por papel e privilégio, para a
  --     ordem do array não virar diferença.
  select '1b-schema|' || n.nspname || '|dono=' || pg_get_userbyid(n.nspowner)
  from pg_namespace n
  where n.nspname in ('public', 'supabase_migrations')

  union all

  select '1b-schema-grant|' || n.nspname
       || '|' || case when a.grantee = 0 then 'PUBLIC'
                      when a.grantee = n.nspowner then '(dono)'
                      else pg_get_userbyid(a.grantee) end
       || '|' || a.privilege_type
       || '|opcao-de-grant=' || a.is_grantable::text
  from pg_namespace n
  cross join lateral aclexplode(n.nspacl) a
  where n.nspname in ('public', 'supabase_migrations')

  union all

  select '1b-schema-grant|' || n.nspname || '|(sem acl explicita)|-'
  from pg_namespace n
  where n.nspname in ('public', 'supabase_migrations')
    and n.nspacl is null

  union all

  -- 2. Relações de `public`, se a RLS está ligada, e de quem são. Views e matviews entram
  --    junto de propósito: uma view sobre `profiles` concedida a `anon` não é coberta pela
  --    RLS da tabela de baixo a menos que seja `security_invoker` — e essa opção aparece
  --    na coluna `opcoes`. O dono entra porque é quem escapa da RLS e quem concede: uma
  --    troca de dono na carga muda os dois, e antes só se via de viés, pela ACL.
  select '2-relacao|' || n.nspname || '.' || c.relname
       || '|tipo=' || c.relkind::text
       || '|rls=' || case when c.relrowsecurity then 'on' else 'off' end
       || '|forcada=' || case when c.relforcerowsecurity then 'on' else 'off' end
       || '|opcoes=' || coalesce(array_to_string(c.reloptions, ','), '-')
       || '|dono=' || pg_get_userbyid(c.relowner)
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')

  union all

  -- 2b. Colunas: tipo, `not null`, default, identidade e geração. Uma carga que caia num
  --     schema de outra versão passa por todas as outras seções. A posição da coluna fica
  --     de fora de propósito: coluna apagada na origem desloca o `attnum`, e o dump não a
  --     recria.
  select '2b-coluna|' || n.nspname || '.' || c.relname || '.' || a.attname
       || '|tipo=' || format_type(a.atttypid, a.atttypmod)
       || '|notnull=' || a.attnotnull::text
       || '|default=' || coalesce(pg_get_expr(d.adbin, d.adrelid), '-')
       || '|identidade=' || coalesce(nullif(a.attidentity::text, ''), '-')
       || '|gerada=' || coalesce(nullif(a.attgenerated::text, ''), '-')
  from pg_attribute a
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and a.attnum > 0 and not a.attisdropped

  union all

  -- 2c. Índices, pela definição inteira. Inclui os que sustentam chave primária e `unique`.
  select '2c-indice|' || n.nspname || '.' || c.relname
       || '|' || i.relname
       || '|' || pg_get_indexdef(x.indexrelid)
  from pg_index x
  join pg_class c on c.oid = x.indrelid
  join pg_class i on i.oid = x.indexrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'

  union all

  -- 3. Políticas, verbo a verbo, com a expressão. O texto de `qual` entra inteiro de
  --    propósito: política que volta com a condição trocada é indistinguível de
  --    política certa se só o nome for comparado. E o modo entra porque RESTRICTIVE
  --    virando PERMISSIVE troca um AND por um OR com a mesma expressão.
  select '3-politica|' || p.schemaname || '.' || p.tablename
       || '|' || p.policyname
       || '|' || p.cmd
       || '|modo=' || p.permissive
       || '|' || array_to_string(array(select unnest(p.roles) order by 1), ',')
       || '|using=' || coalesce(p.qual, '-')
       || '|check=' || coalesce(p.with_check, '-')
  from pg_policies p
  where p.schemaname = 'public'

  union all

  -- 4. Privilégios de tabela, por papel. A medição que gerou a 004 vive aqui.
  select '4-grant|' || n.nspname || '.' || c.relname
       || '|' || case when a.grantee = 0 then 'PUBLIC'
                      when a.grantee = c.relowner then '(dono)'
                      else pg_get_userbyid(a.grantee) end
       || '|' || a.privilege_type
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  cross join lateral aclexplode(c.relacl) a
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')

  union all

  -- 4b. `aclexplode` é estrita: com `relacl` nulo ela devolve zero linhas e o `cross
  --     join lateral` faz a relação sumir da seção acima. Nulo significa "só o dono,
  --     implícito", que é diferente de "nenhum privilégio medido" — e a diferença
  --     importa, porque é o estado de uma tabela cujos `grant` falharam na restauração.
  select '4-grant|' || n.nspname || '.' || c.relname || '|(sem acl explicita)|-'
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
    and c.relacl is null

  union all

  -- 5. Privilégios por coluna. É onde a 005 mora — `update` de profiles estreitado a
  --    três colunas, e o `update (feedback)` de quiz_submissions da 003. Some numa
  --    restauração e o banco volta mais permissivo do que devia, sem erro nenhum.
  select '5-grant-coluna|' || n.nspname || '.' || c.relname || '.' || att.attname
       || '|' || case when a.grantee = 0 then 'PUBLIC'
                      when a.grantee = c.relowner then '(dono)'
                      else pg_get_userbyid(a.grantee) end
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
  --
  --    Só `public` e as regras globais, que também valem para `public`. As dos schemas do
  --    Supabase são da plataforma.
  select '6-default-acl|' || coalesce(n.nspname, '(todos)')
       || '|' || pg_get_userbyid(d.defaclrole)
       || '|tipo=' || d.defaclobjtype::text
       || '|[' || coalesce(array_to_string(d.defaclacl, ','), '') || ']'
  from pg_default_acl d
  left join pg_namespace n on n.oid = d.defaclnamespace
  where d.defaclnamespace = 0 or n.nspname = 'public'

  union all

  -- 6b. Configuração das roles por onde o PostgREST atende (`ALTER ROLE ... SET`), um
  --     parâmetro por linha. O `statement_timeout` de `anon`, `authenticated` e
  --     `authenticator` é proteção da API pública, e vem no arquivo de papéis, em que a §5.4
  --     comenta linha. Só essas três: as outras roles são da plataforma. Na Fase H, produção
  --     e um projeto novo da nuvem tinham os mesmos valores. `escopo` diz se vale para todo
  --     banco (`todos`) ou só para este.
  select '6b-config-role|' || r.rolname
       || '|escopo=' || case when s.setdatabase = 0 then 'todos' else 'este' end
       || '|' || c.parametro
  from pg_db_role_setting s
  join pg_roles r on r.oid = s.setrole
  cross join lateral unnest(s.setconfig) as c(parametro)
  where r.rolname in ('anon', 'authenticated', 'authenticator')
    and s.setdatabase in (0, (select d.oid from pg_database d where d.datname = current_database()))

  union all

  -- 7. Triggers do projeto, incluindo os que ele pôs em `auth`. Esta seção existe por causa
  --    do `on_auth_user_created`, que a 002 cria em auth.users: ele fica FORA de um dump
  --    escopado em `public`, e sem ele toda conta nova nasce sem perfil, em silêncio.
  --    Ver docs/rollback.md §2.1. A definição entra inteira: momento e evento trocados
  --    mantêm nome e função. "Do projeto" é trigger em tabela de `public` ou que chama
  --    função de `public`; os que o Supabase põe em `storage` mudam com a plataforma.
  select '7-trigger|' || n.nspname || '.' || c.relname
       || '|' || t.tgname
       || '|' || pn.nspname || '.' || p.proname
       || '|habilitado=' || t.tgenabled::text
       || '|' || pg_get_triggerdef(t.oid)
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  join pg_proc p on p.oid = t.tgfoid
  join pg_namespace pn on pn.oid = p.pronamespace
  where not t.tgisinternal
    and (n.nspname = 'public' or pn.nspname = 'public')

  union all

  -- 8. Funções de `public`, pela assinatura, com security definer, search_path, ACL e
  --    dono. Todas as do projeto são `set search_path = ''`, e várias são security
  --    definer — rodam como o DONO, então trocar o dono muda quem elas são. Nas da
  --    comunidade (010 e 011) isso é a própria razão de existirem: `is_member`,
  --    `is_admin` e `shares_group_with` só quebram a recursão da RLS porque rodam fora
  --    dela, e `add_creator_as_admin` escreve papel de admin, então a ACL dela tem de
  --    seguir só do dono. O corpo entra como hash da definição inteira: corpo trocado
  --    com os mesmos atributos passava limpo.
  select '8-funcao|' || p.oid::regprocedure::text
       || '|secdef=' || p.prosecdef::text
       || '|config=' || coalesce(array_to_string(p.proconfig, ','), '-')
       || '|acl=' || case when p.proacl is null then '(padrao: execute para public)'
                          else array_to_string(array(
                                 select distinct case when a.grantee = 0 then 'PUBLIC'
                                                      when a.grantee = p.proowner then '(dono)'
                                                      else pg_get_userbyid(a.grantee) end
                                        || '=' || a.privilege_type
                                 from aclexplode(p.proacl) a
                                 order by 1), ',') end
       || '|dono=' || pg_get_userbyid(p.proowner)
       || '|def=' || case when p.prokind in ('f', 'p') then md5(pg_get_functiondef(p.oid)) else '-' end
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'

  union all

  -- 9. Constraints de `public`, de todo tipo, pela definição: colunas, `check`, a tabela
  --    referenciada e o `on delete`. `profiles.id -> auth.users` com cascade é o que faz
  --    apagar conta levar perfil e histórico junto. `validada=false` é FK criada `not
  --    valid`, que não garante nada sobre as linhas que já estavam lá.
  select '9-constraint|' || c.conrelid::regclass::text
       || '|' || c.conname
       || '|tipo=' || c.contype::text
       || '|validada=' || c.convalidated::text
       || '|' || pg_get_constraintdef(c.oid)
  from pg_constraint c
  where c.connamespace = 'public'::regnamespace and c.conrelid <> 0

  union all

  -- A e B. As contagens declaradas lá em cima. `coalesce` não avalia o segundo argumento
  --    quando o primeiro não é nulo, então tabela bloqueada não chega a ser consultada.
  select b.linha || '|'
       || coalesce(b.motivo, (xpath('/row/n/text()', query_to_xml(b.consulta, false, true, '')))[1]::text)
  from bloqueio b

  union all

  -- Z. Marcador de fim. Se a última linha do arquivo não for esta, o retrato veio
  --    truncado — e um retrato truncado comparado com outro truncado dá diff limpo.
  select 'Z-fim|retrato completo'
)
-- `collate "C"`: ordem por byte, igual em qualquer banco. A ordem da collation do banco
-- ignora pontuação, e dois bancos com collations diferentes imprimiriam em ordem diferente.
select linha from retrato order by linha collate "C";
