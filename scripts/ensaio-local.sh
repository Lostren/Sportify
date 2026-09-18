#!/usr/bin/env bash
# O ensaio local da restauração (docs/rollback.md §7.4): o alvo, a forma da origem e o psql.
#
#   scripts/ensaio-local.sh alvo sobe  <diretorio> [origem|cli]
#                                                    # um segundo Supabase local, sem migrations,
#                                                    # com as imagens da origem (padrão) ou da CLI
#   scripts/ensaio-local.sh alvo desce <diretorio>   # derruba o alvo, apaga o volume e o diretório
#   scripts/ensaio-local.sh origem semeia            # contas, sessões e submissões sintéticas
#   scripts/ensaio-local.sh origem limpa             # apaga só o que o semeia criou
#   scripts/ensaio-local.sh shim <diretorio>         # grava ali um `psql` que repassa aos containers
#   scripts/ensaio-local.sh psql <argumentos do psql>
#
# Existe porque o alvo de uma restauração tem de ser outro cluster (§7.3, fim): um segundo
# banco no mesmo cluster nasce sem `auth` e sem `storage`, e o arquivo de papéis altera
# roles, que são do cluster. O alvo é um `supabase start` noutro diretório, fora do
# repositório, com `project_id` e portas próprias e sem `supabase/migrations` — o que um
# projeto novo da nuvem é: `auth` e `storage` do Supabase, e nada deste repositório.
#
# Só toca o local. A origem é o Supabase deste repositório (porta 54322) e o alvo, o de
# `project_id = sportify-ensaio-alvo` (porta 55322). O único subcomando que aceita URL é o
# `psql`, e só as duas, em 127.0.0.1.

set -euo pipefail

RAIZ=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
readonly RAIZ
readonly PROJETO_ALVO='sportify-ensaio-alvo'
# O arquivo que o `alvo sobe` grava no diretório que ele cria. Sem ele o `alvo desce` não
# apaga nada: um diretório que o operador já tinha não vira alvo por ter um config dentro.
readonly MARCADOR='.ensaio-alvo'
readonly CONTAINER_ORIGEM='supabase_db_Sportify'
readonly CONTAINER_ALVO="supabase_db_$PROJETO_ALVO"
readonly API_ORIGEM='http://127.0.0.1:54321'
# O domínio `.invalid` é reservado (RFC 2606): nenhum e-mail do semeia chega a ninguém, e
# o `limpa` apaga por ele sem risco de levar conta de verdade junto.
readonly DOMINIO_FIXTURE='ensaio.invalid'
# Serviços que o alvo não precisa: o que importa é o banco com o bookkeeping de `auth` e
# `storage`, que o GoTrue e o Storage criam ao subir, e o GoTrue para o login da §7.4.
readonly EXCLUIDOS='studio,logflare,vector,edge-runtime,imgproxy,mailpit,postgres-meta,supavisor'

pare() {
  printf 'PARE: %s\n' "$*" >&2
  exit 1
}

# A CLI deixa o ambiente trocar o diretório e o projeto que ela opera. Com
# SUPABASE_PROJECT_ID=Sportify exportado, o `stop --no-backup` do alvo apagaria os volumes
# da origem. Por isso toda chamada leva `--workdir` explícito, e as duas variáveis são recusadas.
confere_ambiente_cli() {
  local var
  for var in SUPABASE_WORKDIR SUPABASE_PROJECT_ID; do
    [[ -z "${!var+definida}" ]] || pare "$var está definida no ambiente, e a CLI a usaria no lugar do diretório e do projeto do ensaio."
  done
}

supabase_cli() {
  confere_ambiente_cli
  npx --prefix "$RAIZ" supabase "$@"
}

# O diretório do alvo: absoluto, fora de qualquer repositório git, e — para descer — com o
# config.toml do alvo. É a trava que impede `alvo desce` de apagar o volume da origem.
diretorio_alvo() {
  local dir=${1:-}
  [[ -n "$dir" ]] || pare 'informe o diretório do alvo.'
  # Com barra invertida, o `dirname` abaixo não sobe pelo caminho e conferiria o git do
  # diretório atual.
  [[ "$dir" != *\\* ]] || pare "use barras normais no diretório do alvo ('C:/...' ou '/c/...'), e não '$dir'."
  [[ "$dir" == /* || "$dir" =~ ^[A-Za-z]:/ ]] || pare "o diretório do alvo tem de ser absoluto, e é '$dir'."
  # Pelo ancestral mais próximo que existe: o `alvo sobe` cria o diretório, e um caminho novo
  # dentro do repositório passaria por uma conferência feita só no próprio diretório.
  local existente=$dir
  while [[ ! -d "$existente" ]]; do existente=$(dirname -- "$existente"); done
  if git -C "$existente" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    pare "o diretório do alvo está dentro de um repositório git ('$(git -C "$existente" rev-parse --show-toplevel)')."
  fi
  printf '%s' "$dir"
}

confere_config_alvo() {
  local config="$1/supabase/config.toml"
  [[ -f "$config" ]] || pare "não há $config: isto não é o diretório de um alvo do ensaio."
  grep -qx "project_id = \"$PROJETO_ALVO\"" "$config" ||
    pare "o project_id de $config não é $PROJETO_ALVO. Derrubar com --no-backup apagaria outro banco."
  [[ ! -d "$1/supabase/migrations" ]] || pare "o alvo tem supabase/migrations: não é um projeto novo."
}

# As versões do alvo, lidas dos containers da origem que estão no ar. Sem isto o alvo sobe
# com as imagens padrão da CLI, e a origem pode estar em outras: um checkout linkado grava
# em `supabase/.temp` as versões do projeto remoto, e o `supabase start` as usa. Medido em
# 13 de setembro de 2026: origem com storage v1.73.1 e alvo padrão com v1.67.20, e a carga
# de dados recusou `storage.buckets` por uma coluna que o alvo não tinha (§7.4). Só os
# arquivos de versão: `project-ref` e `pooler-url` ligariam o alvo a um projeto remoto.
fixa_versoes_da_origem() {
  local temp="$1/supabase/.temp" servico imagem
  mkdir -p -- "$temp"
  for servico in postgres:db gotrue:auth rest:rest storage:storage; do
    imagem=$(docker inspect -f '{{.Config.Image}}' "supabase_${servico#*:}_Sportify" 2>/dev/null) ||
      pare "o container supabase_${servico#*:}_Sportify não está no ar: suba a origem antes."
    printf '%s' "${imagem##*:}" >"$temp/${servico%%:*}-version"
  done
  docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' supabase_storage_Sportify |
    sed -n 's/^DB_MIGRATIONS_FREEZE_AT=//p' | tr -d '\n' >"$temp/storage-migration"
  [[ -s "$temp/storage-migration" ]] || rm -f -- "$temp/storage-migration"
}

alvo_sobe() {
  local dir versoes=${2:-origem}
  dir=$(diretorio_alvo "${1:-}")
  [[ "$versoes" == origem || "$versoes" == cli ]] || pare "versões do alvo: 'origem' ou 'cli', e veio '$versoes'."
  if [[ -e "$dir" && ! -f "$dir/$MARCADOR" ]]; then
    [[ -d "$dir" && -z "$(ls -A -- "$dir")" ]] ||
      pare "'$dir' já existe e não é um alvo do ensaio. O alvo nasce num diretório novo ou vazio, porque o 'alvo desce' o apaga."
  fi
  mkdir -p -- "$dir"
  : >"$dir/$MARCADOR"
  if [[ ! -f "$dir/supabase/config.toml" ]]; then
    supabase_cli --workdir "$dir" init --force >/dev/null
    # Portas 543xx → 553xx, e o inspector do edge runtime, para não colidir com a origem.
    sed -i -E \
      -e "s/^project_id = .*/project_id = \"$PROJETO_ALVO\"/" \
      -e 's/= 543([0-9]{2})\b/= 553\1/' \
      -e 's/^inspector_port = 8083$/inspector_port = 8093/' \
      "$dir/supabase/config.toml"
  fi
  confere_config_alvo "$dir"
  if [[ "$versoes" == origem ]]; then
    fixa_versoes_da_origem "$dir"
  else
    rm -f -- "$dir"/supabase/.temp/{postgres,gotrue,rest,storage}-version "$dir/supabase/.temp/storage-migration"
  fi
  supabase_cli --workdir "$dir" start -x "$EXCLUIDOS" >/dev/null
  # Um projeto novo não tem ledger: ele nasce no primeiro db push. O `supabase start` sem
  # migrations também não cria o schema — conferido aqui, porque a trava do alvo aceita
  # histórico ausente ou vazio, e o M6 depende de qual dos dois.
  printf 'alvo no ar: 127.0.0.1:55322, cluster=%s, versões=%s\n' \
    "$(psql_container "$CONTAINER_ALVO" -At -c 'select system_identifier from pg_control_system()')" "$versoes"
  local servico
  for servico in db auth rest storage; do
    printf '  %-8s origem=%s alvo=%s\n' "$servico" \
      "$(docker inspect -f '{{.Config.Image}}' "supabase_${servico}_Sportify" 2>/dev/null || echo '?')" \
      "$(docker inspect -f '{{.Config.Image}}' "supabase_${servico}_$PROJETO_ALVO")"
  done
}

alvo_desce() {
  local dir
  dir=$(diretorio_alvo "${1:-}")
  [[ -f "$dir/$MARCADOR" ]] || pare "'$dir' não tem o $MARCADOR que o 'alvo sobe' grava. Não apago diretório que não foi ele que criou."
  local sobra
  sobra=$(ls -A -- "$dir" | grep -vxF -e "$MARCADOR" -e supabase || true)
  [[ -z "$sobra" ]] || pare "'$dir' tem mais do que o alvo ($(tr '\n' ' ' <<<"$sobra")). Não apago."
  confere_config_alvo "$dir"
  supabase_cli --workdir "$dir" stop --project-id "$PROJETO_ALVO" --no-backup >/dev/null
  rm -rf -- "$dir/supabase"
  rm -f -- "$dir/$MARCADOR"
  rmdir -- "$dir"
  if docker ps -a --format '{{.Names}}' | grep -q -- "_$PROJETO_ALVO\$"; then
    pare 'sobrou container do alvo depois do stop.'
  fi
  if docker volume ls --format '{{.Name}}' | grep -q -- "_$PROJETO_ALVO\$"; then
    pare 'sobrou volume do alvo depois do stop.'
  fi
  printf 'alvo derrubado: containers, volumes e %s apagados\n' "$dir"
}

# psql direto no container, como supabase_admin não: como `postgres`, a role que a
# restauração usa (§6.1). Só para o que o próprio script precisa ler ou semear.
psql_container() {
  local container=$1
  shift
  MSYS_NO_PATHCONV=1 docker exec -i -e PGPASSWORD=postgres "$container" \
    psql -h 127.0.0.1 -U postgres -d postgres -X -v ON_ERROR_STOP=1 "$@"
}

chave_origem() {
  local chave
  chave=$(supabase_cli --workdir "$RAIZ" status -o env 2>/dev/null | sed -n "s/^$1=\"\(.*\)\"$/\1/p")
  [[ -n "$chave" ]] || pare "não achei $1 no 'supabase status' da origem. Ela está no ar?"
  printf '%s' "$chave"
}

# Contas criadas pela API de admin do GoTrue, e não por insert: o insert não produziria a
# identidade, e o login produz sessão e refresh token como produção produz. O perfil nasce
# pelo trigger `on_auth_user_created`, e as submissões entram pelo banco.
origem_semeia() {
  local existentes
  existentes=$(psql_container "$CONTAINER_ORIGEM" -At -c "select count(*) from auth.users where email like '%@$DOMINIO_FIXTURE'")
  [[ "$existentes" == 0 ]] || pare "a origem já tem $existentes contas de fixture. Rode 'origem limpa' antes."

  local servico anon
  servico=$(chave_origem SERVICE_ROLE_KEY)
  anon=$(chave_origem ANON_KEY)

  local nome email meta login
  while IFS='|' read -r nome meta login; do
    email="$nome@$DOMINIO_FIXTURE"
    curl -fsS -o /dev/null -X POST "$API_ORIGEM/auth/v1/admin/users" \
      -H "apikey: $servico" -H "Authorization: Bearer $servico" -H 'Content-Type: application/json' \
      -d "{\"email\":\"$email\",\"password\":\"ensaio-$nome-senha\",\"email_confirm\":true,\"user_metadata\":$meta}" ||
      pare "o GoTrue da origem recusou criar $email."
    if [[ "$login" == sim ]]; then
      curl -fsS -o /dev/null -X POST "$API_ORIGEM/auth/v1/token?grant_type=password" \
        -H "apikey: $anon" -H 'Content-Type: application/json' \
        -d "{\"email\":\"$email\",\"password\":\"ensaio-$nome-senha\"}" ||
        pare "o login de $email falhou."
    fi
  done <<EOF
ana|{"display_name":"Ana Ensaio","birth_year":1995,"city_id":"$(cidade 'Vitória')"}|sim
bruno|{"display_name":"Bruno Ensaio","birth_year":1988,"city_id":"$(cidade 'Serra')"}|sim
carla|{}|nao
EOF

  psql_container "$CONTAINER_ORIGEM" -q <<SQL
insert into public.quiz_submissions (user_id, answers, axis_profile, results, algo_version, feedback)
select u.id, '[0, 1, 2]', '{"axes": {}, "available": []}', '{"matches": [], "excluded": []}', 'axes-1.0', f.feedback
from auth.users u
join (values ('ana', 'good'), ('ana', null), ('bruno', null)) as f (nome, feedback)
  on u.email = f.nome || '@$DOMINIO_FIXTURE';
SQL
  origem_resumo
}

cidade() {
  psql_container "$CONTAINER_ORIGEM" -At -c "select id from public.cities where name = '$1'"
}

# O cascade de auth.users leva identidades, sessões, refresh tokens, perfil e submissões.
# O log de auditoria não tem FK, e sai à parte, pelo e-mail que o GoTrue grava nele.
origem_limpa() {
  psql_container "$CONTAINER_ORIGEM" -q <<SQL
delete from auth.audit_log_entries
 where payload ->> 'actor_username' like '%@$DOMINIO_FIXTURE'
    or payload -> 'traits' ->> 'user_email' like '%@$DOMINIO_FIXTURE';
delete from auth.users where email like '%@$DOMINIO_FIXTURE';
SQL
  origem_resumo
}

origem_resumo() {
  psql_container "$CONTAINER_ORIGEM" -At -F '=' <<'SQL'
select 'auth.users', count(*) from auth.users
union all select 'auth.identities', count(*) from auth.identities
union all select 'auth.sessions', count(*) from auth.sessions
union all select 'auth.refresh_tokens', count(*) from auth.refresh_tokens
union all select 'auth.audit_log_entries', count(*) from auth.audit_log_entries
union all select 'public.profiles', count(*) from public.profiles
union all select 'public.quiz_submissions', count(*) from public.quiz_submissions;
SQL
}

# O host Windows não tem psql. Este repassa ao psql do container do cluster que a URL
# aponta, pela porta, e copia para dentro dele os arquivos de -f/--file. A URL continua a
# mesma para a trava e para o comparador; só o endereço muda dentro do container.
#
# O psql de dentro do container tem rede, então o shim é trava também: uma URL inteira,
# ancorada, só com 127.0.0.1 e as duas portas do ensaio, e nenhum argumento que troque o
# destino por fora dela — nem query string, nem -h/-p, nem conninfo. Forma que ele não
# reconhece (--dbname=, --file=, -fARQUIVO) é recusada, e não repassada pela metade. O que
# ele não vê é SQL: um `\connect` dentro de -c ou de um arquivo muda o destino, e isso é de
# quem escreve o comando.
shim_psql() {
  local -A container=([54322]=$CONTAINER_ORIGEM [55322]=$CONTAINER_ALVO)
  local args=("$@") i=0 a url porta alvo
  local indice=-1
  while ((i < ${#args[@]})); do
    a=${args[$i]}
    case "$a" in
      # Opções cujo valor vem no argumento seguinte, e que não mudam o destino: o valor é
      # pulado, para que um SQL de -c não seja lido como opção.
      -c | --command | -v | --variable | --set | -f | --file | -F | --field-separator | -R | --record-separator | -P | --pset | -T | --table-attr)
        ((i + 1 < ${#args[@]})) || pare "'$a' sem valor."
        i=$((i + 2))
        continue
        ;;
      -d | --dbname) ;;
      postgres://* | postgresql://*)
        ((indice < 0)) || pare 'o shim recebeu mais de uma URL.'
        indice=$i
        ;;
      # Opções longas sem valor, que não mudam destino nem arquivo.
      --no-psqlrc | --single-transaction | --quiet | --no-align | --tuples-only | --echo-all | --echo-errors | --echo-queries | --expanded | --html) ;;
      *)
        # Curtas sem valor, sozinhas ou agrupadas (-At), e só letras delas: num grupo como
        # -AXd<url> ou -Aqo<arquivo>, a letra do meio leva o resto como valor.
        [[ "$a" =~ ^-[AaXqtebnsSxHE1]+$ ]] ||
          pare "o shim não repassa '$a': o destino vai só na URL, e os arquivos em '-f ARQUIVO' ou '--file ARQUIVO'."
        ;;
    esac
    i=$((i + 1))
  done
  ((indice >= 0)) || pare 'o shim só repassa psql com URL.'
  url=${args[$indice]}
  [[ "$url" =~ ^postgres(ql)?://[^@/?:]+@127\.0\.0\.1:([0-9]+)/[A-Za-z0-9_]+$ ]] ||
    pare "o shim só repassa URL local sem senha nem parâmetros, e a URL é '$url'."
  porta=${BASH_REMATCH[2]}
  alvo=${container[$porta]:-}
  [[ -n "$alvo" ]] || pare "nenhum container do ensaio escuta a porta $porta."
  args[$indice]=${url/@127.0.0.1:$porta\//@127.0.0.1:5432/}

  local pasta="/tmp/ensaio-shim-$$" n=0 destino
  # Os arquivos copiados podem ser dumps, com hash de senha: saem do container mesmo que a
  # chamada seja interrompida no meio.
  # shellcheck disable=SC2064 # expandido agora: as variáveis locais não existem mais na saída
  trap "MSYS_NO_PATHCONV=1 docker exec $(printf %q "$alvo") rm -rf $(printf %q "$pasta") >/dev/null 2>&1 || true" EXIT
  MSYS_NO_PATHCONV=1 docker exec "$alvo" mkdir -p "$pasta"
  for i in "${!args[@]}"; do
    if [[ "${args[$i]}" == -f || "${args[$i]}" == --file ]]; then
      ((i + 1 < ${#args[@]})) || pare "'${args[$i]}' sem arquivo."
      n=$((n + 1))
      destino="$pasta/$n-$(basename -- "${args[$((i + 1))]}")"
      MSYS_NO_PATHCONV=1 docker cp -q "$(cygpath -w "${args[$((i + 1))]}")" "$alvo:$destino"
      args[$((i + 1))]=$destino
    fi
  done

  # `-e VAR` sem valor: o docker lê o valor do próprio ambiente, e a senha fica fora do argv
  # dele, que é visível na lista de processos (§3.2).
  local ambiente=()
  [[ -z "${PGPASSWORD:-}" ]] || ambiente+=(-e PGPASSWORD)
  [[ -z "${PGOPTIONS:-}" ]] || ambiente+=(-e PGOPTIONS)
  MSYS_NO_PATHCONV=1 docker exec -i "${ambiente[@]}" "$alvo" psql "${args[@]}"
}

grava_shim() {
  local dir=${1:-}
  [[ -n "$dir" ]] || pare 'informe o diretório onde gravar o psql.'
  [[ "$dir" == /* ]] || pare "o diretório do shim tem de ser absoluto na forma do bash ('/c/...'), porque vai para o PATH, e é '$dir'."
  if [[ -e "$dir/psql" ]] && ! grep -q 'ensaio-local.sh.* psql ' "$dir/psql" 2>/dev/null; then
    pare "'$dir/psql' já existe e não é o shim do ensaio. Não sobrescrevo."
  fi
  mkdir -p -- "$dir"
  printf '#!/usr/bin/env bash\nexec %q psql "$@"\n' "$RAIZ/scripts/ensaio-local.sh" >"$dir/psql"
  chmod +x -- "$dir/psql"
  printf 'shim gravado. Numa subshell do ensaio: export PATH="%s:$PATH" — e fora dela, não\n' "$dir"
}

case "${1:-}" in alvo | origem) confere_ambiente_cli ;; esac

case "${1:-} ${2:-}" in
  'alvo sobe') alvo_sobe "${3:-}" "${4:-}" ;;
  'alvo desce') alvo_desce "${3:-}" ;;
  'origem semeia') origem_semeia ;;
  'origem limpa') origem_limpa ;;
  shim\ *) grava_shim "${2:-}" ;;
  psql\ *) shift && shim_psql "$@" ;;
  *) pare 'uso: scripts/ensaio-local.sh {alvo sobe|desce <dir> | origem semeia|limpa | shim <dir> | psql <args>}' ;;
esac
