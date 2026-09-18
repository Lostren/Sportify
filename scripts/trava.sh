#!/usr/bin/env bash
# As travas do docs/rollback.md, como portões e não como notas.
#
#   scripts/trava.sh cofre                                     # §3.1, antes do primeiro dump
#   scripts/trava.sh origem    <url-sem-senha> <ref|local>     # §3.3, antes de ler a origem
#   scripts/trava.sh manifesto <retrato-antes>                 # §3.3, depois do cmp dos dois retratos
#   scripts/trava.sh alvo      <url-sem-senha> <retrato-antes> # §5.3, avulsa, antes de preparar a carga
#   scripts/trava.sh alvo --carga <url> <retrato-antes>        # §5.4, encadeada na corrente da carga
#   scripts/trava.sh carga     <retrato-antes> <arquivo>...    # §5.4, logo antes de cada psql da carga
#   scripts/trava.sh recarga   <url-sem-senha> <retrato-antes> # sem chamador desde a Fase F (§7.2)
#   scripts/trava.sh descartavel <ref>                         # §7.2, antes de apagar um projeto de ensaio
#   scripts/trava.sh apagado     <ref>                         # §7.2, depois de apagar
#
# O `recarga` é órfão, e fica de propósito. Era o portão do passo 5 antigo da §7.2, que
# esvaziava o alvo do ensaio e recarregava; a Fase F trocou esse passo por alvo novo, e
# nenhum procedimento do docs/rollback.md o chama mais. Ele continua aqui porque recarga é o
# atalho que alguém vai querer de novo, e um portão que já recusa a origem do retrato e os
# refs proibidos é melhor ponto de partida que nenhum. Não é aval para recarregar: a §7.4
# mediu que a recarga não completa (`23505` em `auth`), e o que a tornaria possível — esvaziar
# `auth` — o contrato da §1 não admite.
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

pare() {
  printf 'PARE: %s\n' "$*" >&2
  exit 1
}

# Nunca alvo. Produção é origem numa restauração de verdade, e nunca destino de carga.
#
# Todo ref que já foi produção, o de hoje e os de antes de cada restauração. Nenhum deles é
# alvo nem descartável: o projeto velho de uma restauração guarda o PII e os backups diários,
# e só sai desta lista por decisão escrita da §1 (§5.6). Uma lista que só cresce, porque trocar
# o ref de produção não pode desproteger o anterior.
readonly REFS_DE_PRODUCAO=('fwveqgtatklrgfaeamfx')
#
# O ref de HOJE vem do `project_id` de `[remotes.producao]` no supabase/config.toml (Fase I.1),
# que tem de mudar depois de uma restauração de qualquer jeito: sem ele, a CLI não aplica o
# bloco de produção do config. Ele tem de estar na lista acima: um config trocado por engano,
# ou apontando para um projeto de ensaio, para a trava em vez de mudar o que ela protege.
config_toml="$(dirname -- "${BASH_SOURCE[0]}")/../supabase/config.toml"
[[ -f "$config_toml" ]] || pare "não achei '$config_toml', de onde sai o ref de produção."
REF_PRODUCAO=$(awk '
  /^[[:space:]]*\[/ { secao = ($0 ~ /^[[:space:]]*\[remotes\.producao\][[:space:]]*$/) }
  secao && /^[[:space:]]*project_id[[:space:]]*=/ {
    sub(/^[^=]*=[[:space:]]*"/, ""); sub(/".*$/, ""); print; n++
  }
  END { if (n != 1) exit 1 }
' "$config_toml" | tr -d '\r') || pare "o [remotes.producao] do config.toml não tem exatamente um project_id."
[[ "$REF_PRODUCAO" =~ ^[a-z0-9]{20}$ ]] || pare "o project_id de produção no config.toml não é ref de projeto: '$REF_PRODUCAO'."
ref_conhecido=0
for ref_da_lista in "${REFS_DE_PRODUCAO[@]}"; do [[ "$REF_PRODUCAO" != "$ref_da_lista" ]] || ref_conhecido=1; done
((ref_conhecido)) || pare "o project_id de produção no config.toml ($REF_PRODUCAO) não está em REFS_DE_PRODUCAO. Depois de uma restauração, os dois mudam no mesmo commit (§5.6)."
readonly REF_PRODUCAO
unset config_toml ref_conhecido ref_da_lista
# Nunca nada. O protótipo pausado segue com dados de gente real, e ref colável é acidente
# esperando (backlog P0 #2): pausado não é apagado.
readonly REFS_PROIBIDOS=('incxtmuqqdrsfdpqygoo')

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

# Identidade de cluster, oid do banco e endereço do servidor, pela mesma expressão do
# verifica-banco.sql. O endereço entrou na Fase I.1: produção tem o `system_identifier` de
# outros projetos da mesma leva (§7.8), e cluster e oid sozinhos recusavam alvo novo dela.
readonly SQL_IDENTIDADE="coalesce(case when has_function_privilege('pg_catalog.pg_control_system()', 'execute') then (select s.system_identifier::text from pg_control_system() s) end, '?') || '|' || coalesce((select d.oid::text from pg_database d where d.datname = current_database()), '?') || '|' || coalesce(host(inet_server_addr()), 'socket')"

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

# O retrato de antes, e o carimbo que a trava do alvo deixa ao lado dele. O nome é o da §3.3,
# e a pasta é o $COFRE: as cargas leem `${COFRE}/dump-...`, e uma conferência feita noutra
# pasta — uma cópia do retrato, um caminho relativo — valeria para arquivos que não são os
# que carregam.
le_retrato_antes() {
  local retrato=$1
  [[ "$(basename -- "$retrato")" =~ ^retrato-(.+)-antes\.txt$ ]] ||
    pare "o retrato de antes tem de se chamar retrato-<DATA>-antes.txt (§3.3), e é '$retrato'."
  DATA_DO_SNAPSHOT=${BASH_REMATCH[1]}
  [[ -f "$retrato" && -s "$retrato" ]] || pare "o retrato de antes '$retrato' não existe ou está vazio."
  [[ -n "${COFRE:-}" ]] || pare 'COFRE vazia. As cargas leem do cofre, e a trava confere o mesmo lugar (§3.1).'
  local pasta cofre
  pasta=$(cd -P -- "$(dirname -- "$retrato")" && pwd -P)
  cofre=$(cd -P -- "$COFRE" 2>/dev/null && pwd -P) || pare "COFRE '$COFRE' não existe."
  [[ "$pasta" == "$cofre" ]] || pare "o retrato de antes está em '$pasta', e o cofre é '$cofre'. Confira o que vai ser carregado, não uma cópia."
  COFRE_DO_RETRATO=$pasta
  CARIMBO="$COFRE_DO_RETRATO/carimbo-$DATA_DO_SNAPSHOT-alvo.txt"
  MANIFESTO="$COFRE_DO_RETRATO/manifesto-$DATA_DO_SNAPSHOT.sha256"
  local primeira ultima
  primeira=$(head -n 1 -- "$retrato" | tr -d '\r')
  ultima=$(tail -n 1 -- "$retrato" | tr -d '\r')
  [[ "$ultima" == 'Z-fim|retrato completo' ]] || pare "o retrato de antes '$retrato' está truncado."
  [[ "$primeira" =~ ^0-identidade\|cluster=([0-9]+)\|banco=[^|]*\|oid=([0-9]+)\|servidor=([0-9A-Fa-f:.]+|socket)$ ]] ||
    pare "o retrato de antes não traz identidade legível (cluster, oid e servidor): '$primeira'. Retrato de antes da Fase I.1 não serve: tire o snapshot de novo (§3.3)."
  CLUSTER_ORIGEM=${BASH_REMATCH[1]}
  OID_ORIGEM=${BASH_REMATCH[2]}
  SERVIDOR_ORIGEM=${BASH_REMATCH[3],,}
}

readonly PARTES_DO_SNAPSHOT=(papeis schema dados historico-schema historico-dados)
# Quanto a conferência da §3.3 pode ter de idade quando o manifesto é escrito. O manifesto é o
# passo seguinte ao `cmp`; meia hora é folga para ler a saída, não para voltar a um snapshot
# de ontem.
readonly MANIFESTO_IDADE_MAXIMA=1800

sha256() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$@"; else shasum -a 256 "$@"; fi
}

mtime() {
  stat -c %Y -- "$1" 2>/dev/null || stat -f %m -- "$1"
}

# Os sete arquivos que o manifesto amarra: os cinco dumps e os dois retratos que os cercam. O
# retrato de antes é a base do comparador, e fora do hash ele podia ser trocado sem aviso.
nomes_do_manifesto() {
  local parte
  for parte in "${PARTES_DO_SNAPSHOT[@]}"; do printf 'dump-%s-%s.sql\n' "$DATA_DO_SNAPSHOT" "$parte"; done
  printf 'retrato-%s-antes.txt\nretrato-%s-conferencia.txt\n' "$DATA_DO_SNAPSHOT" "$DATA_DO_SNAPSHOT"
}

# Os cinco dumps que a carga vai ler têm de ser deste snapshot, e estar todos no cofre.
#
# É o `S4`. Com a checagem de FK desligada (§5.4), uma carga que misture `public` de um
# instante com `auth` de outro entra limpa: cada perfil casa com uma conta, então não sobra
# órfão para o retrato contar, e o `diff` estrutural fecha. O único elo entre os arquivos era
# o `$DATA` do nome — e o próprio documento admite que ele é fácil de perder (§3.3).
confere_snapshot_completo() {
  local parte faltando=()
  for parte in "${PARTES_DO_SNAPSHOT[@]}"; do
    [[ -f "$COFRE_DO_RETRATO/dump-$DATA_DO_SNAPSHOT-$parte.sql" && -s "$COFRE_DO_RETRATO/dump-$DATA_DO_SNAPSHOT-$parte.sql" ]] ||
      faltando+=("dump-$DATA_DO_SNAPSHOT-$parte.sql")
  done
  ((${#faltando[@]} == 0)) ||
    pare "faltam arquivos do snapshot $DATA_DO_SNAPSHOT no cofre: ${faltando[*]}. Este snapshot não é restaurável por este procedimento (§5.3): não complete com arquivo de outro."
}

# O manifesto amarra o conteúdo, não só o nome. Ele sai na §3.3, logo depois de os dois
# retratos que cercam os dumps saírem idênticos, e a trava do alvo confere cada hash contra
# ele. Um dump de outro snapshot copiado com o nome certo passa pelo nome e não passa aqui.
#
# O que o manifesto prova é que os arquivos não mudaram desde que ele foi escrito — não que
# vieram do mesmo instante. Por isso ele só se escreve na hora: com o `cmp` dos retratos
# limpo, com todo dump modificado entre o retrato de antes e o de conferência, com a
# conferência recente, e nunca por cima de um que já existe. Gerado tarde para um snapshot
# antigo, ele congelaria o que estiver no cofre naquela hora — e é esse o engano que as
# conferências de tempo pegam. Elas não pegam quem ajusta as datas dos arquivos.
trava_manifesto() {
  (($# == 1)) || pare 'uso: scripts/trava.sh manifesto <retrato-de-antes>'
  local retrato=$1
  le_retrato_antes "$retrato"
  [[ ! -e "$MANIFESTO" ]] ||
    pare "o manifesto '$MANIFESTO' já existe. Ele não se regrava: um manifesto novo congelaria o que estiver no cofre agora, não o snapshot."
  local conferencia="$COFRE_DO_RETRATO/retrato-$DATA_DO_SNAPSHOT-conferencia.txt"
  [[ -f "$conferencia" && -s "$conferencia" ]] || pare "falta o retrato de conferência '$conferencia'."
  cmp -s -- "$retrato" "$conferencia" ||
    pare 'os retratos de antes e de conferência diferem: entrou escrita ou DDL durante os dumps. Apague este $DATA e tire outro snapshot.'
  confere_snapshot_completo

  local inicio fim agora parte arquivo quando
  inicio=$(mtime "$retrato")
  fim=$(mtime "$conferencia")
  agora=$(date +%s)
  ((agora - fim <= MANIFESTO_IDADE_MAXIMA)) ||
    pare "o retrato de conferência tem $(((agora - fim) / 60)) minutos. O manifesto se escreve logo depois dele, e não para um snapshot antigo: gerado agora, ele congelaria o que está no cofre hoje."
  for parte in "${PARTES_DO_SNAPSHOT[@]}"; do
    arquivo="$COFRE_DO_RETRATO/dump-$DATA_DO_SNAPSHOT-$parte.sql"
    quando=$(mtime "$arquivo")
    ((quando >= inicio && quando <= fim)) ||
      pare "'$(basename -- "$arquivo")' não foi escrito entre o retrato de antes e o de conferência: não é dump deste snapshot, ou foi mexido depois."
  done

  # Num temporário primeiro: um hash que falhe no meio não pode deixar um manifesto parcial,
  # que esta trava depois se recusaria a regravar.
  local temporario="$COFRE_DO_RETRATO/.manifesto-$DATA_DO_SNAPSHOT.$$"
  local nomes=()
  mapfile -t nomes < <(nomes_do_manifesto)
  if ! (cd -- "$COFRE_DO_RETRATO" && sha256 "${nomes[@]}") >"$temporario"; then
    rm -f -- "$temporario"
    pare 'não consegui calcular os hashes do snapshot.'
  fi
  mv -n -- "$temporario" "$MANIFESTO"
  if [[ -e "$temporario" ]]; then
    rm -f -- "$temporario"
    pare "o manifesto '$MANIFESTO' apareceu enquanto este era calculado. Não regravo."
  fi
  printf 'manifesto ok: %s\n' "$MANIFESTO"
}

confere_manifesto() {
  [[ -f "$MANIFESTO" && -s "$MANIFESTO" ]] ||
    pare "falta o manifesto '$MANIFESTO'. Sem ele, nada liga o conteúdo destes arquivos ao snapshot, e este snapshot não é restaurável por este procedimento (§5.3). Não gere um agora."
  local esperado listado
  esperado=$(nomes_do_manifesto | sort)
  # Toda linha com hash e nome: uma linha só com o nome passaria na lista e ficaria sem
  # conferência, porque o `-c` sem `--strict` só avisa de linha malformada.
  if tr -d '\r' <"$MANIFESTO" | grep -qvE '^[0-9a-f]{64} [ *][^/]+$'; then
    pare "o manifesto '$MANIFESTO' tem linha fora do formato <hash> <nome>."
  fi
  listado=$(tr -d '\r' <"$MANIFESTO" | sed -E 's/^[0-9a-f]{64} [ *]//' | sort)
  [[ "$listado" == "$esperado" ]] ||
    pare "o manifesto '$MANIFESTO' não lista exatamente os cinco dumps e os dois retratos deste snapshot."
  (cd -- "$COFRE_DO_RETRATO" && tr -d '\r' <"$MANIFESTO" | sha256 -c --quiet --strict -) >&2 ||
    pare "um arquivo do snapshot $DATA_DO_SNAPSHOT não bate com o manifesto (acima): ele mudou, ou é de outro snapshot com o mesmo nome."
}

# Linhas que a §5.4 admite tirar de uma cópia de carga. Cada uma é um caso escrito lá; nada
# mais pode faltar na cópia.
linha_admitida() {
  local parte=$1 linha=$2
  case "$parte" in
    papeis)
      [[ "$linha" == 'GRANT SET ON PARAMETER "log_min_messages" TO "supabase_realtime_admin";' ]] ||
        [[ "$linha" =~ ^GRANT\ \"postgres\"\ TO\ \"cli_login_postgres\"( .*)?\;$ ]]
      ;;
    schema)
      [[ "$linha" =~ ^ALTER\ [A-Z\ ]+\ .+\ OWNER\ TO\ \"supabase_admin\"\;$ ]]
      ;;
    *) return 1 ;;
  esac
}

# Logo antes de cada `psql` da carga: o arquivo que ele vai ler é do snapshot, agora — e não
# no instante em que a trava do alvo abriu, minutos antes. Aceita um dos cinco dumps, que tem
# de bater com o manifesto, ou a cópia de carga da §5.4, que tem de ser o original menos só as
# linhas admitidas.
trava_carga() {
  (($# >= 2)) || pare 'uso: scripts/trava.sh carga <retrato-de-antes> <arquivo>...'
  local retrato=$1
  shift
  le_retrato_antes "$retrato"
  confere_manifesto
  local arquivo nome pasta parte original saida linha removidas
  for arquivo in "$@"; do
    nome=$(basename -- "$arquivo")
    [[ -f "$arquivo" && -s "$arquivo" ]] || pare "'$arquivo' não existe ou está vazio."
    pasta=$(cd -P -- "$(dirname -- "$arquivo")" && pwd -P)
    [[ "$pasta" == "$COFRE_DO_RETRATO" ]] || pare "'$arquivo' não está no cofre '$COFRE_DO_RETRATO'."
    if [[ "$nome" =~ ^dump-${DATA_DO_SNAPSHOT}-(papeis|schema|dados|historico-schema|historico-dados)\.sql$ ]]; then
      printf 'carga ok: %s (no manifesto)\n' "$nome"
      continue
    fi
    [[ "$nome" =~ ^dump-${DATA_DO_SNAPSHOT}-(papeis|schema)-carga\.sql$ ]] ||
      pare "'$nome' não é dump do snapshot $DATA_DO_SNAPSHOT nem cópia de carga da §5.4."
    parte=${BASH_REMATCH[1]}
    original="$COFRE_DO_RETRATO/dump-$DATA_DO_SNAPSHOT-$parte.sql"
    # A cópia é o original com linhas a menos, e só isso: no `diff`, só cabeçalho de remoção
    # (`12d11`, `3,4d2`) e linha removida (`< ...`).
    saida=$(diff -- <(tr -d '\r' <"$original") <(tr -d '\r' <"$arquivo")) &&
      pare "'$nome' é igual ao original. Carregue o original, que está no manifesto."
    removidas=0
    while IFS= read -r linha; do
      if [[ "$linha" =~ ^[0-9]+(,[0-9]+)?d[0-9]+$ ]]; then
        continue
      elif [[ "$linha" == '< '* ]]; then
        linha_admitida "$parte" "${linha#< }" ||
          pare "'$nome' tira do original uma linha que a §5.4 não admite: '${linha#< }'."
        removidas=$((removidas + 1))
      else
        pare "'$nome' não é só o original com linhas a menos: '$linha'."
      fi
    done <<<"$saida"
    ((removidas > 0)) || pare "'$nome' não difere do original por linha removida."
    printf 'carga ok: %s (original menos %d linha(s) admitida(s))\n' "$nome" "$removidas"
  done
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
  local cluster oid servidor
  IFS='|' read -r cluster oid servidor <<<"$identidade"
  printf 'origem ok: %s, cluster=%s, oid=%s, servidor=%s\n' "$(host_de "$url")" "$cluster" "$oid" "$servidor"
  printf 'A trava confere a URL, não o projeto: nenhuma consulta diz o ref de dentro do banco.\n'
}

# `alvo` e `recarga` compartilham tudo, menos a exigência de alvo vazio e o carimbo.
trava_alvo() {
  local modo=$1 marca=
  shift
  if [[ "$modo" == alvo && "${1:-}" == --carga ]]; then
    marca='|carga'
    shift
  fi
  (($# == 2)) || pare "uso: scripts/trava.sh $modo [--carga] <url-sem-senha> <retrato-de-antes>"
  local url=$1 retrato=$2
  valida_url "$url"
  recusa_proibidos "$url" "${REFS_DE_PRODUCAO[@]}" "${REFS_PROIBIDOS[@]}"

  # O alvo se prova diferente contra a origem registrada no retrato de antes, e não contra
  # uma URL que pode apontar para o mesmo banco com outra grafia.
  le_retrato_antes "$retrato"

  local estado cluster oid servidor relacoes usuarios historico
  estado=$(consulta "$url" "$SQL_ALVO")
  IFS='|' read -r cluster oid servidor relacoes usuarios historico <<<"$estado"
  [[ "$cluster" =~ ^[0-9]+$ && "$oid" =~ ^[0-9]+$ && "$servidor" =~ ^([0-9A-Fa-f:.]+|socket)$ ]] ||
    pare "não deu para ler a identidade do alvo ('$estado')."
  servidor=${servidor,,}
  # Loopback ou socket não distinguem instância: medido só pelo session pooler, o endereço é o
  # da instância, mas por outro caminho (um pooler na máquina do banco) todo projeto poderia
  # responder 127.0.0.1, e a identidade voltaria a ser só o cluster da leva. Num alvo remoto,
  # isso para a trava — e, como o carimbo nunca o recebe, um retrato de depois assim não casa.
  local host_alvo
  host_alvo=$(host_de "${url,,}")
  if [[ "$host_alvo" != 127.0.0.1 && "$host_alvo" != localhost ]]; then
    [[ "$servidor" != socket && ! "$servidor" =~ ^(127\.|::1$|::ffff:127\.) ]] ||
      pare "o alvo remoto respondeu servidor=$servidor, que não distingue instância. Conecte pelo session pooler (§3.2)."
  fi
  # O mesmo banco só quando os três coincidem. Se o endereço da origem mudou desde o retrato,
  # ela passa aqui por outro banco; o que a segura é o resto da trava — a lista de refs e o
  # alvo vazio, que produção nunca é.
  [[ "$cluster" != "$CLUSTER_ORIGEM" || "$oid" != "$OID_ORIGEM" || "$servidor" != "$SERVIDOR_ORIGEM" ]] ||
    pare "o alvo é o mesmo banco da origem do retrato (cluster=$cluster, oid=$oid, servidor=$servidor)."
  [[ "$usuarios" != ausente ]] || pare 'o alvo não tem auth.users: não é projeto Supabase, e a carga de auth abortaria (§2.4).'
  [[ "$usuarios" =~ ^[0-9]+$ ]] || pare "a role não enxerga auth.users ($usuarios): uma contagem assim diria zero sem ser."

  if [[ "$modo" == recarga ]]; then
    # A recarga não exige alvo vazio, então o servidor não pode ser a única diferença: se o
    # endereço da origem mudou, só o cluster e o oid a reconhecem. Recusa alvo da mesma leva.
    [[ "$cluster" != "$CLUSTER_ORIGEM" || "$oid" != "$OID_ORIGEM" ]] ||
      pare "a recarga exige cluster ou oid diferente da origem do retrato (cluster=$cluster, oid=$oid)."
    printf 'recarga ok: %s, cluster=%s, oid=%s, servidor=%s — não é a origem do retrato nem ref proibido\n' "$(host_de "$url")" "$cluster" "$oid" "$servidor"
    return
  fi

  # O snapshot inteiro, antes do carimbo: a carga que vem a seguir lê os cinco (§5.4, S4).
  confere_snapshot_completo
  confere_manifesto

  # Alvo limpo: é o que um projeto novo é, e é o que produção nunca é.
  [[ "$relacoes" == 0 ]] || pare "o alvo tem $relacoes relações em public. Alvo de restauração é projeto novo, vazio (§5.2)."
  [[ "$usuarios" == 0 ]] || pare "o alvo tem $usuarios contas em auth.users. Projeto novo não tem nenhuma."
  [[ "$historico" == ausente || "$historico" == 0 ]] ||
    pare "o histórico de migrations do alvo não está vazio ($historico): alguém já rodou db push ou db reset nele."

  # O carimbo: de qual banco a carga vai partir, quando, e o hash das exceções naquele
  # instante. É um registro, e a trava só acrescenta: o comparador exige o retrato de depois
  # do banco da última linha, e as exceções com o hash da última linha de carga do PRIMEIRO
  # alvo carregado deste snapshot. Regravar o arquivo apagaria essa referência, e um alvo novo
  # depois de uma recusa reabriria as exceções (§6.2). A marca `carga` é da trava encadeada na
  # corrente da §5.4: a avulsa da §5.3 não a leva, e por isso um alvo abandonado antes de
  # carregar não fixa nada.
  #
  # O hash entrou na Fase I.1, no lugar da data de modificação: um `touch` no carimbo ou nas
  # exceções mudava a data, e o conteúdo não. `-` quando o arquivo ainda não existe.
  local em excecoes="$COFRE_DO_RETRATO/excecoes-$DATA_DO_SNAPSHOT.txt" hash_excecoes=-
  em=$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)
  [[ "$em" =~ \.[0-9]{3}Z$ ]] || em=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  if [[ -e "$excecoes" ]]; then
    [[ -f "$excecoes" ]] || pare "'$excecoes' existe e não é arquivo."
    hash_excecoes=$(sha256 "$excecoes")
    hash_excecoes=${hash_excecoes%% *}
    [[ "$hash_excecoes" =~ ^[0-9a-f]{64}$ ]] || pare "não deu para calcular o hash de '$excecoes'."
  fi
  printf '0-identidade|cluster=%s|oid=%s|servidor=%s|excecoes=%s|em=%s%s\n' "$cluster" "$oid" "$servidor" "$hash_excecoes" "$em" "$marca" >>"$CARIMBO"
  printf 'alvo ok: %s, cluster=%s, oid=%s, servidor=%s — vazio, e diferente da origem do retrato\n' "$(host_de "$url")" "$cluster" "$oid" "$servidor"
  printf 'carimbo: %s\n' "$CARIMBO"
}

# A lista de projetos da conta, um ref por linha, e quantas vezes cada ref aparece nela. A
# conferência só vale se a lista funcionou: com a CLI deslogada ou sem rede, a saída vem vazia,
# e "o ref não está na lista" viraria "apagado" sem ter conferido nada. Por isso o código 0 é
# exigido, e o ref de produção tem de aparecer — uma vez.
#
# A lista é lida campo a campo, do JSON, e não como texto. Medido na Fase H, com a CLI 2.111.0
# de verdade: fora de um terminal ela imprime JSON sem pedir, e o ref de produção sai três
# vezes (`id`, `ref` e o host do banco); na tabela, o protótipo tem o ref também como nome. A
# contagem por texto recusava toda conferência. Os dois formatos listam projeto pausado.
conta_na_lista() {
  local ref=$1 lista=$2
  { grep -xF -- "$ref" <<<"$lista" || true; } | wc -l | tr -d ' '
}

lista_de_projetos() {
  local json lista
  command -v node >/dev/null 2>&1 || pare 'não há node no PATH, e é ele que lê a lista de projetos. Sem a lista, nada se confere.'
  json=$(npx supabase projects list -o json 2>/dev/null) ||
    pare 'a CLI não listou os projetos da conta (rode "npx supabase projects list" e leia o erro). Sem a lista, nada se confere.'
  # Cada ref tem de ter a forma de um ref. Um ref com espaço ou caractere invisível não casaria
  # com o pedido, contaria zero, e a `apagado` diria "apagado" com o projeto de pé.
  lista=$(node -e '
    let dados; try { dados = JSON.parse(require("fs").readFileSync(0, "utf8")); } catch { process.exit(2); }
    const projetos = Array.isArray(dados) ? dados : dados && dados.projects;
    if (!Array.isArray(projetos)) process.exit(2);
    for (const p of projetos) {
      if (!p || typeof p.ref !== "string" || !/^[a-z0-9]{20}$/i.test(p.ref)) process.exit(2);
      console.log(p.ref.toLowerCase());
    }
  ' <<<"$json") || pare 'a lista de projetos da CLI não veio como JSON com um "ref" válido por projeto. Sem a lista, nada se confere.'
  [[ "$(conta_na_lista "$REF_PRODUCAO" "$lista")" == 1 ]] ||
    pare "o ref de produção ($REF_PRODUCAO) não aparece uma vez na lista: ela não é desta conta, ou não veio inteira."
  printf '%s' "$lista"
}

ref_de_ensaio() {
  local ref=${1,,}
  [[ "$ref" =~ ^[a-z0-9]{20}$ ]] || pare "'$1' não é ref de projeto Supabase."
  local proibido
  for proibido in "${REFS_DE_PRODUCAO[@]}"; do
    [[ "$ref" != "$proibido" ]] || pare "o ref $ref é, ou já foi, o de produção. Ele nunca é descartável."
  done
  for proibido in "${REFS_PROIBIDOS[@]}"; do
    [[ "$ref" != "$proibido" ]] || pare "o ref $ref está na lista de proibidos desta trava."
  done
  printf '%s' "$ref"
}

# Antes de apagar um projeto de ensaio (§7.2, passo 6). Apagar um projeto leva os backups
# diários junto, sem volta — e o ref de produção está na mesma lista, a um copiar-e-colar.
trava_descartavel() {
  (($# == 1)) || pare 'uso: scripts/trava.sh descartavel <ref>'
  local ref lista
  ref=$(ref_de_ensaio "$1")
  lista=$(lista_de_projetos)
  [[ "$(conta_na_lista "$ref" "$lista")" == 1 ]] ||
    pare "o ref $ref não aparece uma vez na lista de projetos. Confira o ref no painel."
  printf 'descartável ok: %s — não é produção nem ref proibido, e está na lista\n' "$ref"
}

# Depois de apagar (§7.2, passo 6): o ref some da lista, com a lista comprovadamente inteira.
trava_apagado() {
  (($# == 1)) || pare 'uso: scripts/trava.sh apagado <ref>'
  local ref lista
  ref=$(ref_de_ensaio "$1")
  lista=$(lista_de_projetos)
  [[ "$(conta_na_lista "$ref" "$lista")" == 0 ]] ||
    pare "o ref $ref continua na lista de projetos — pausado não é apagado."
  printf 'apagado ok: %s não está na lista, e produção está\n' "$ref"
}

case "${1:-}" in
  cofre) shift && trava_cofre "$@" ;;
  origem) shift && trava_origem "$@" ;;
  manifesto) shift && trava_manifesto "$@" ;;
  alvo) shift && trava_alvo alvo "$@" ;;
  carga) shift && trava_carga "$@" ;;
  recarga) shift && trava_alvo recarga "$@" ;;
  descartavel) shift && trava_descartavel "$@" ;;
  apagado) shift && trava_apagado "$@" ;;
  *) pare 'uso: scripts/trava.sh {cofre | origem <url> <ref|local> | manifesto <retrato-antes> | alvo [--carga] <url> <retrato-antes> | carga <retrato-antes> <arquivo>... | recarga <url> <retrato-antes> | descartavel <ref> | apagado <ref>}' ;;
esac
