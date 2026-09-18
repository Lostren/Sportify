#!/usr/bin/env bash
# Baixa o que o scripts/locais/cli.ts lê (issue #37), para fora do repositório:
#
#   scripts/locais/baixar.sh [AAAA-MM]          # sem mês, o mais recente publicado
#
#   $CACHE/cnpj-AAAA-MM.csv    Estabelecimentos do CNPJ aberto, só as quatro cidades (UTF-8)
#   $CACHE/cnefe-<ibge>.csv    CNEFE do Censo 2022 de cada cidade
#
# CACHE é ~/.cache/sportify-locais, a menos que venha no ambiente.
#
# O CNPJ são dez arquivos com o Brasil inteiro, uns 5 GB: a Receita divide por número de CNPJ,
# não por região, e as quatro cidades estão em todos. Cada um é baixado, filtrado e apagado;
# fica só a parte filtrada. Em 18/09/2026 o servidor caiu de ~3 MB/s para ~150 KB/s no meio
# e travou uma conexão por 18 minutos: por isso o download retoma de onde parou (-C -), aborta
# conexão parada (--speed-limit) e o script pode ser rodado de novo sem refazer o que terminou.
#
# Fontes: CNPJ, Receita Federal (CC-BY); CNEFE, "Fonte: IBGE, Censo Demográfico 2022 – CNEFE".
set -euo pipefail

CACHE="${CACHE:-$HOME/.cache/sportify-locais}"
mkdir -p "$CACHE"
cd "$CACHE"

# Pasta pública da Receita (Nextcloud), por WebDAV. O token é o do link público da página de
# dados abertos do CNPJ.
RECEITA=https://arquivos.receitafederal.gov.br/public.php/webdav
TOKEN=YggdBLfdninEJX9
CNEFE=https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Municipio/32_ES

MES="${1:-$(curl -sf -X PROPFIND -H 'Depth: 1' -u "$TOKEN:" "$RECEITA/" |
  grep -oE '/webdav/[0-9]{4}-[0-9]{2}/' | grep -oE '[0-9]{4}-[0-9]{2}' | sort | tail -1)}"
[[ "$MES" =~ ^[0-9]{4}-[0-9]{2}$ ]] || { echo "mês inválido: '$MES'" >&2; exit 1; }

# Códigos de município da Receita: Cariacica, Serra, Vila Velha, Vitória.
if [[ ! -f "cnpj-$MES.csv" ]]; then
  for i in 0 1 2 3 4 5 6 7 8 9; do
    [[ -f "parte-$MES-$i.ok" ]] && continue
    if [[ ! -f "e-$MES-$i.zip" ]]; then
      for _ in $(seq 1 40); do
        curl -s --speed-limit 50000 --speed-time 30 -C - -u "$TOKEN:" \
          -o "e-$MES-$i.zip.tmp" "$RECEITA/$MES/Estabelecimentos$i.zip" && break
        sleep 5
      done
      unzip -tq "e-$MES-$i.zip.tmp" >/dev/null || { echo "Estabelecimentos$i.zip não baixou inteiro" >&2; exit 1; }
      mv "e-$MES-$i.zip.tmp" "e-$MES-$i.zip"
    fi
    unzip -p "e-$MES-$i.zip" | iconv -f latin1 -t utf8 -c |
      awk -F'";"' '$20=="ES" && ($21=="5625"||$21=="5699"||$21=="5703"||$21=="5705")' > "parte-$MES-$i.csv"
    touch "parte-$MES-$i.ok"
    rm "e-$MES-$i.zip"
    echo "Estabelecimentos$i: $(wc -l < "parte-$MES-$i.csv") linhas das quatro cidades"
  done
  cat parte-"$MES"-?.csv > "cnpj-$MES.csv"
  rm parte-"$MES"-*
fi

for arquivo in 3205309_VITORIA 3205200_VILA_VELHA 3201308_CARIACICA 3205002_SERRA; do
  ibge=${arquivo%%_*}
  [[ -f "cnefe-$ibge.csv" ]] && continue
  curl -sf -o "cnefe-$ibge.zip" "$CNEFE/$arquivo.zip"
  unzip -p "cnefe-$ibge.zip" > "cnefe-$ibge.csv"
  rm "cnefe-$ibge.zip"
done

echo "Pronto em $CACHE: cnpj-$MES.csv ($(wc -l < "cnpj-$MES.csv") linhas) e o CNEFE das quatro cidades."
