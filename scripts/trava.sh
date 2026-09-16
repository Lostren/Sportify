#!/usr/bin/env bash
# As travas do docs/rollback.md, como portões e não como notas.
#
#   scripts/trava.sh cofre                                     # §3.1, antes do primeiro dump
#   scripts/trava.sh origem  <url-sem-senha> <ref|local>       # §3.3, antes de ler a origem
#   scripts/trava.sh alvo    <url-sem-senha> <retrato-antes>   # §5.3, antes de carregar o alvo
#   scripts/trava.sh recarga <url-sem-senha> <retrato-antes>   # §7.2, antes de esvaziar o alvo do ensaio
#
# Sai com 0 quando o portão abre e com 1 quando fecha, e diz por quê. Existe porque a
# trava anterior era um `echo PARE` que não interrompia nada, e uma consulta a
# `current_database()` que responde `postgres` em todo projeto Supabase — produção
# inclusive. Encadeie com `&&`: a trava só protege o comando que depende do código dela.
#
# A senha nunca vem na URL, onde ficaria na lista de processos: vai em PGPASSWORD, que o
# psql e o `supabase db dump --db-url` leem (medido em 12 de setembro de 2026: com URL sem
# senha e PGPASSWORD errada, o dump falha em `password authentication failed`).

set -euo pipefail

# O libpq completa a conexão com estas variáveis quando a URL não diz, e um serviço pode
# trocar o host inteiro. A trava confere a URL; nada de fora dela entra na conexão.
unset PGHOST PGHOSTADDR PGPORT PGDATABASE PGUSER PGSERVICE PGSERVICEFILE PGOPTIONS

# Nunca alvo. Produção é origem numa restauração de verdade, e nunca destino de carga.
readonly REF_PRODUCAO='fwveqgtatklrgfaeamfx'
# Nunca nada. O protótipo pausado segue com dados de gente real, e ref colável é acidente
# esperando (backlog P0 #2): pausado não é apagado.
readonly REFS_PROIBIDOS=('incxtmuqqdrsfdpqygoo')

pare() {
  printf 'PARE: %s\n' "$*" >&2
  exit 1
}

# A URL é conferida como texto, e o libpq a reinterpreta: decodifica percent-encoding no
# host e nas chaves, e deixa `?host=`, `?user=` e `?password=` sobrescreverem a autoridade
# (medido na revisão). Então o que não é necessário é recusado, em vez de interpretado:
# nada de `%`, nada de query string além de `sslmode`, um host só, explícito, e sem senha.
valida_url() {
  local url=$1
  [[ -n "$url" ]] || pare 'URL vazia. Com a variável vazia, o psql conecta no banco local sem avisar.'
  [[ "$url" =~ ^postgres(ql)?:// ]] || pare 'a URL não começa com postgresql:// (em minúsculas).'
  [[ "$url" != *%* ]] || pare 'a URL tem percent-encoding. Sem senha nela, nada precisa ser codificado (§3.2).'
  local resto=${url#*://}
  local autoridade=${resto%%[/?]*}
  if [[ "$resto" == *\?* ]]; then
    local query=${resto#*\?}
    [[ "$query" =~ ^sslmode=[a-z-]+$ ]] || pare "a URL tem parâmetros além de sslmode ('?$query'). Eles podem trocar host, usuário ou senha."
  fi
  if [[ "$autoridade" == *@* && "${autoridade%@*}" == *:* ]]; then
    pare 'a URL traz senha. Tire a senha dela e passe em PGPASSWORD (§3.2).'
  fi
  local host=${autoridade##*@}
  [[ "$host" != *,* ]] || pare 'a URL tem mais de um host. Cada conexão poderia cair num servidor diferente.'
  host=${host%%:*}
  [[ -n "$host" ]] || pare 'a URL não tem host. Sem ele, o libpq escolhe um sozinho.'
}

host_de() {
  local resto=${1#*://}
  local autoridade=${resto%%[/?]*}
  autoridade=${autoridade##*@}
  printf '%s' "${autoridade%%:*}"
}

# O ref do projeto, pelas duas formas de URI do painel: a direta (db.<ref>.supabase.co) e a
# do pooler, em que o ref vem no usuário (postgres.<ref>@...).
ref_de() {
  if [[ "$1" =~ ://postgres\.([a-z0-9]{20})@ ]] || [[ "$1" =~ @db\.([a-z0-9]{20})\.supabase\.co ]]; then
    printf '%s' "${BASH_REMATCH[1]}"
  fi
}

recusa_proibidos() {
  local url=${1,,} ref
  shift
  for ref in "$@"; do
    [[ "$url" != *"$ref"* ]] || pare "a URL contém o ref $ref, que está na lista de proibidos desta trava."
  done
}

consulta() {
  local url=$1 sql=$2
  psql "$url" -X -q -At -v ON_ERROR_STOP=1 -c "$sql" ||
    pare "a consulta ao banco de $(host_de "$url") falhou (acima). Sem resposta, nada se confirma."
}

# Identidade de cluster e oid do banco, pela mesma expressão do verifica-banco.sql.
readonly SQL_IDENTIDADE="coalesce(case when has_function_privilege('pg_catalog.pg_control_system()', 'execute') then (select s.system_identifier::text from pg_control_system() s) end, '?') || '|' || coalesce((select d.oid::text from pg_database d where d.datname = current_database()), '?')"

# Tudo que a trava do alvo precisa saber, numa conexão só: identidade, relações em public,
# e as contagens de auth.users e do histórico — com a mesma conferência de acesso e RLS
# do retrato, porque `auth.users` tem RLS e role que não a contorna conta zero sem erro.
readonly SQL_ALVO="
with papel as (select rolsuper or rolbypassrls as contorna from pg_roles where rolname = current_user),
tabela (chave, nome, consulta) as (
  values ('usuarios', 'auth.users', 'select count(*) as n from auth.users'),
         ('historico', 'supabase_migrations.schema_migrations', 'select count(*) as n from supabase_migrations.schema_migrations')
),
avaliada as (
  select t.chave, t.consulta,
         case
           when ns.oid is null or cl.oid is null then 'ausente'
           when not has_schema_privilege(ns.oid, 'USAGE') or not has_table_privilege(cl.oid, 'SELECT') then 'sem-acesso'
           when cl.relrowsecurity and not (p.contorna or (pg_has_role(cl.relowner, 'USAGE') and not cl.relforcerowsecurity)) then 'rls'
         end as bloqueio
  from tabela t
  cross join papel p
  left join pg_namespace ns on ns.nspname = split_part(t.nome, '.', 1)
  left join pg_class cl on cl.relnamespace = ns.oid and cl.relname = split_part(t.nome, '.', 2)
)
select $SQL_IDENTIDADE
    || '|' || (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S'))
    || '|' || (select coalesce(bloqueio, (xpath('/row/n/text()', query_to_xml(consulta, false, true, '')))[1]::text)
               from avaliada where chave = 'usuarios')
    || '|' || (select coalesce(bloqueio, (xpath('/row/n/text()', query_to_xml(consulta, false, true, '')))[1]::text)
               from avaliada where chave = 'historico')"

# O retrato de antes, e o carimbo que a trava do alvo deixa ao lado dele. O nome é o da §3.3.
le_retrato_antes() {
  local retrato=$1
  [[ "$(basename -- "$retrato")" =~ ^retrato-(.+)-antes\.txt$ ]] ||
    pare "o retrato de antes tem de se chamar retrato-<DATA>-antes.txt (§3.3), e é '$retrato'."
  DATA_DO_SNAPSHOT=${BASH_REMATCH[1]}
  COFRE_DO_RETRATO=$(dirname -- "$retrato")
  CARIMBO="$COFRE_DO_RETRATO/carimbo-$DATA_DO_SNAPSHOT-alvo.txt"
  [[ -s "$retrato" ]] || pare "o retrato de antes '$retrato' não existe ou está vazio."
  local primeira ultima
  primeira=$(head -n 1 -- "$retrato" | tr -d '\r')
  ultima=$(tail -n 1 -- "$retrato" | tr -d '\r')
  [[ "$ultima" == 'Z-fim|retrato completo' ]] || pare "o retrato de antes '$retrato' está truncado."
  [[ "$primeira" =~ ^0-identidade\|cluster=([0-9]+)\|banco=[^|]*\|oid=([0-9]+)$ ]] ||
    pare "o retrato de antes não traz identidade de cluster legível: '$primeira'."
  CLUSTER_ORIGEM=${BASH_REMATCH[1]}
  OID_ORIGEM=${BASH_REMATCH[2]}
}

# Os cinco dumps que a carga vai ler têm de ser deste snapshot, e estar todos no cofre.
#
# É o `S4`. Com a checagem de FK desligada (§5.4), uma carga que misture `public` de um
# instante com `auth` de outro entra limpa: cada perfil casa com uma conta, então não sobra
# órfão para o retrato contar, e o `diff` estrutural fecha. O único elo entre os arquivos é
# o `$DATA` do nome — e o próprio documento admite que ele é fácil de perder (§3.3). Um
# arquivo que falta é a forma mais provável de alguém completar a carga com o de outro
# snapshot, à mão. Aqui isso vira recusa, antes do carimbo.
#
# Confere presença e nome, não conteúdo: dois arquivos do mesmo `$DATA` podem ter saído de
# `db dump` diferentes, e quem cerca isso são os dois retratos da §3.3.
confere_snapshot_completo() {
  local parte faltando=()
  for parte in papeis schema dados historico-schema historico-dados; do
    [[ -s "$COFRE_DO_RETRATO/dump-$DATA_DO_SNAPSHOT-$parte.sql" ]] ||
      faltando+=("dump-$DATA_DO_SNAPSHOT-$parte.sql")
  done
  ((${#faltando[@]} == 0)) ||
    pare "faltam arquivos do snapshot $DATA_DO_SNAPSHOT no cofre: ${faltando[*]}. Carregar o que sobrou, completando com arquivo de outro snapshot, entra sem órfão e passa no retrato (§6.4, item 3)."
}

sincronizada_por_nome() {
  case "${1,,}" in
    *onedrive* | *dropbox* | *google\ drive* | *googledrive* | *meu\ drive* | *my\ drive* | *icloud* | *nextcloud* | *megasync* | *mega\ sync* | *pcloud*)
      pare "COFRE está numa pasta sincronizada ('$1'). Dump com hash de senha não vai para nuvem de terceiros."
      ;;
  esac
}

trava_cofre() {
  local cofre=${COFRE:-}
  [[ -n "$cofre" ]] || pare 'COFRE vazia. Exporte o caminho do cofre antes (§3.1).'
  [[ "$cofre" == /* || "$cofre" =~ ^[A-Za-z]:[/\\] ]] || pare "COFRE tem de ser caminho absoluto, e é '$cofre'."

  local mascara
  mascara=$(umask)
  ((((8#$mascara) & 8#077) == 8#077)) ||
    pare "umask é $mascara. Rode 'umask 077' neste shell antes: o 'db dump -f' cria o arquivo com 0644."

  # Por nome, e portanto heurística: pega os nomes de pasta dos clientes mais comuns e o
  # OneDrive que o Windows declara no ambiente. Montagem com outro nome passa. Confere o
  # caminho digitado antes de criar a pasta, e o resolvido depois: um link para dentro de
  # pasta sincronizada passaria pelo primeiro.
  sincronizada_por_nome "$cofre"
  mkdir -p -- "$cofre"
  local real
  real=$(cd -P -- "$cofre" && pwd -P)
  sincronizada_por_nome "$real"
  if command -v cygpath >/dev/null 2>&1; then
    # Na forma do Windows dos dois lados: o `cygpath -u` passa pelos pontos de montagem do
    # MSYS (`/tmp`) e o `pwd -P` não, e o mesmo diretório sairia com dois nomes.
    local sincronizada real_janela
    real_janela=$(cygpath -w "$real")
    for sincronizada in "${OneDrive:-}" "${OneDriveConsumer:-}" "${OneDriveCommercial:-}"; do
      [[ -n "$sincronizada" ]] || continue
      sincronizada=${sincronizada%\\}
      [[ "${real_janela,,}\\" != "${sincronizada,,}\\"* ]] || pare "COFRE está dentro do OneDrive ('$sincronizada')."
    done
  fi

  if command -v git >/dev/null 2>&1 && git -C "$real" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    pare "COFRE está dentro de um repositório git ('$(git -C "$real" rev-parse --show-toplevel)'), a um 'git add -A' de um commit."
  fi

  case "$(uname -s)" in
    MINGW* | MSYS* | CYGWIN*)
      # No Windows, umask e chmod não chegam ao NTFS: quem decide é a ACL. Tira a herança da
      # pasta e deixa só o usuário atual; depois devolve os arquivos que já estavam lá à
      # ACL herdada, o que apaga entrada explícita que alguém tenha posto neles.
      local janela
      janela=$(cygpath -w "$real")
      MSYS2_ARG_CONV_EXCL='*' icacls "$janela" /inheritance:r /grant:r "${USERNAME}:(OI)(CI)F" >/dev/null ||
        pare 'o icacls não conseguiu restringir a ACL do cofre.'
      if [[ -n "$(find "$real" -mindepth 1 -print -quit)" ]]; then
        MSYS2_ARG_CONV_EXCL='*' icacls "$janela\\*" /reset /T /Q >/dev/null ||
          pare 'o icacls não conseguiu refazer a ACL dos arquivos do cofre.'
      fi
      local item
      while IFS= read -r -d '' item; do
        confere_acl "$(cygpath -w "$item")"
      done < <(find "$real" -print0)
      ;;
    *)
      chmod 700 -- "$real"
      local modo
      modo=$(stat -c %a -- "$real" 2>/dev/null || stat -f %Lp -- "$real")
      [[ "$modo" == 700 ]] || pare "o cofre ficou com permissão $modo, e tem de ser 700."
      local expostos
      expostos=$(find "$real" -mindepth 1 \( -perm -004 -o -perm -040 -o -perm -002 -o -perm -020 \) -print)
      [[ -z "$expostos" ]] || pare "há arquivo no cofre legível por outros usuários: $expostos"
      ;;
  esac

  printf 'cofre ok: %s\n' "$real"
}

# Toda entrada da ACL de um arquivo tem de ser do usuário atual. As linhas de entrada são as
# que têm `:(`; o resumo do icacls sai no idioma do sistema e fica de fora por não ter.
confere_acl() {
  local janela=$1 saida linha principal
  saida=$(icacls "$janela" | tr -d '\r')
  saida=${saida#"$janela"}
  while IFS= read -r linha; do
    [[ "$linha" == *':('* ]] || continue
    principal=${linha#"${linha%%[![:space:]]*}"}
    principal=${principal%%:(*}
    [[ "$principal" == "${USERDOMAIN:-}\\$USERNAME" || "$principal" == "$USERNAME" ]] ||
      pare "a ACL de '$janela' ainda dá acesso a '$principal'."
  done <<<"$saida"
}

trava_origem() {
  (($# == 2)) || pare 'uso: scripts/trava.sh origem <url-sem-senha> <ref|local>'
  local url=$1 esperado=$2
  valida_url "$url"
  recusa_proibidos "$url" "${REFS_PROIBIDOS[@]}"
  local minuscula=${url,,}

  if [[ "$esperado" == local ]]; then
    local host
    host=$(host_de "$minuscula")
    [[ "$host" == 127.0.0.1 || "$host" == localhost ]] || pare "a origem esperada é o banco local, e o host é '$host'."
  else
    [[ "$esperado" =~ ^[a-z0-9]{20}$ ]] || pare "'$esperado' não é ref de projeto Supabase."
    local ref
    ref=$(ref_de "$minuscula")
    [[ -n "$ref" ]] || pare 'não achei ref de projeto na URL (nem db.<ref>.supabase.co, nem postgres.<ref>@).'
    [[ "$ref" == "$esperado" ]] || pare "a URL é do projeto $ref, e a origem esperada é $esperado."
  fi

  local identidade
  identidade=$(consulta "$url" "select $SQL_IDENTIDADE")
  printf 'origem ok: %s, cluster=%s, oid=%s\n' "$(host_de "$url")" "${identidade%%|*}" "${identidade#*|}"
  printf 'A trava confere a URL, não o projeto: nenhuma consulta diz o ref de dentro do banco.\n'
}

# `alvo` e `recarga` compartilham tudo, menos a exigência de alvo vazio e o carimbo.
trava_alvo() {
  local modo=$1
  shift
  (($# == 2)) || pare "uso: scripts/trava.sh $modo <url-sem-senha> <retrato-de-antes>"
  local url=$1 retrato=$2
  valida_url "$url"
  recusa_proibidos "$url" "$REF_PRODUCAO" "${REFS_PROIBIDOS[@]}"

  # O alvo se prova diferente contra a origem registrada no retrato de antes, e não contra
  # uma URL que pode apontar para o mesmo banco com outra grafia.
  le_retrato_antes "$retrato"

  local estado cluster oid relacoes usuarios historico
  estado=$(consulta "$url" "$SQL_ALVO")
  IFS='|' read -r cluster oid relacoes usuarios historico <<<"$estado"
  [[ "$cluster" =~ ^[0-9]+$ && "$oid" =~ ^[0-9]+$ ]] || pare "não deu para ler a identidade do alvo ('$estado')."
  [[ "$cluster" != "$CLUSTER_ORIGEM" || "$oid" != "$OID_ORIGEM" ]] ||
    pare "o alvo é o mesmo banco da origem do retrato (cluster=$cluster, oid=$oid)."
  [[ "$usuarios" != ausente ]] || pare 'o alvo não tem auth.users: não é projeto Supabase, e a carga de auth abortaria (§2.4).'
  [[ "$usuarios" =~ ^[0-9]+$ ]] || pare "a role não enxerga auth.users ($usuarios): uma contagem assim diria zero sem ser."

  if [[ "$modo" == recarga ]]; then
    printf 'recarga ok: %s, cluster=%s, oid=%s — não é a origem do retrato nem ref proibido\n' "$(host_de "$url")" "$cluster" "$oid"
    return
  fi

  # O snapshot inteiro, antes do carimbo: a carga que vem a seguir lê os cinco (§5.4, S4).
  confere_snapshot_completo

  # Alvo limpo: é o que um projeto novo é, e é o que produção nunca é.
  [[ "$relacoes" == 0 ]] || pare "o alvo tem $relacoes relações em public. Alvo de restauração é projeto novo, vazio (§5.2)."
  [[ "$usuarios" == 0 ]] || pare "o alvo tem $usuarios contas em auth.users. Projeto novo não tem nenhuma."
  [[ "$historico" == ausente || "$historico" == 0 ]] ||
    pare "o histórico de migrations do alvo não está vazio ($historico): alguém já rodou db push ou db reset nele."

  # O carimbo: de qual banco a carga vai partir, e quando. O comparador exige que o retrato
  # de depois venha deste banco, e que as exceções sejam mais antigas que este arquivo.
  # Como esta trava recusa alvo carregado, ele não se refaz depois da carga.
  printf '0-identidade|cluster=%s|oid=%s\nconfirmado-em|%s\n' "$cluster" "$oid" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >"$CARIMBO"
  printf 'alvo ok: %s, cluster=%s, oid=%s — vazio, e diferente da origem do retrato\n' "$(host_de "$url")" "$cluster" "$oid"
  printf 'carimbo: %s\n' "$CARIMBO"
}

case "${1:-}" in
  cofre) shift && trava_cofre "$@" ;;
  origem) shift && trava_origem "$@" ;;
  alvo) shift && trava_alvo alvo "$@" ;;
  recarga) shift && trava_alvo recarga "$@" ;;
  *) pare 'uso: scripts/trava.sh {cofre | origem <url> <ref|local> | alvo <url> <retrato-antes> | recarga <url> <retrato-antes>}' ;;
esac
