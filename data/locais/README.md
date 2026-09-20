# Locais de esporte — formato dos arquivos

Aqui ficam os locais de esporte pesquisados para popular `sport_locations` e
`city_sport_coverage` (migration `007`, [data-model.md](../../docs/data-model.md) §4). Cada
arquivo é revisado em pull request antes de ser carregado no banco, como o catálogo.

Origem da ideia: [issue #37](https://github.com/Lostren/Sportify/issues/37).

## Um arquivo por cidade e esporte

```
data/locais/<cidade>/<esporte>.json
```

- `<cidade>`: o nome da cidade em minúsculas, sem acento, com hífen no lugar de espaço —
  `vitoria`, `vila-velha`, `cariacica`, `serra`.
- `<esporte>`: o slug do catálogo (`src/features/sports/catalog/`) — `surf`, `beach-tennis`,
  `jiu-jitsu`...

Exemplo: `data/locais/vitoria/surf.json`.

## O arquivo

```json
{
  "cidade": "Vitória",
  "esporte": "surf",
  "cobertura": "parcial",
  "pesquisado_em": "2026-09-18",
  "notas": "Escolas de surf achadas; picos públicos ficaram de fora.",
  "locais": [
    {
      "id": "vitoria-surf-escola-exemplo",
      "nome": "Escola de Surf Exemplo",
      "ramo": "estabelecimento",
      "latitude": -20.2896,
      "longitude": -40.2923,
      "coordenada_origem": "cnefe",
      "cnpj": "12345678000190",
      "endereco": "Av. Exemplo, 100 — Camburi",
      "telefone": "+55 27 99999-0000",
      "site": "https://exemplo.com.br",
      "horario": "Seg–Sáb 6h–18h",
      "fontes": [{ "url": "https://exemplo.com.br/contato", "consultado_em": "2026-09-18" }]
    }
  ]
}
```

O exemplo é inventado. Não copie os dados dele.

### Campos do arquivo

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `cidade` | sim | Nome exato de `cities`: `Vitória`, `Vila Velha`, `Cariacica` ou `Serra` |
| `esporte` | sim | Slug do catálogo, igual ao nome do arquivo |
| `cobertura` | sim | `importado`, `parcial` ou `ausente` — ver abaixo |
| `pesquisado_em` | sim | Data da pesquisa, `AAAA-MM-DD` |
| `notas` | não | O que ficou de fora e por quê |
| `locais` | sim | Lista de locais. Vazia quando `cobertura` é `ausente` |

### Campos de cada local

| Campo | Obrigatório | Vai para |
| --- | --- | --- |
| `id` | sim | `source_external_id` |
| `nome` | sim | `name` |
| `ramo` | sim | `kind` — `estabelecimento` ou `publico`, ver abaixo |
| `latitude`, `longitude` | sim | `location` |
| `coordenada_origem` | sim | Fica só no arquivo — de onde veio a coordenada, ver abaixo |
| `cnpj` | não | Fica só no arquivo — os 14 dígitos, quando o local é empresa |
| `percurso` | não | Fica só no arquivo — `true` quando o local é ciclovia, orla ou outro trajeto; ver abaixo |
| `endereco` | não | `address` |
| `telefone` | não | `phone` |
| `site` | não | `website` |
| `horario` | não | `opening_hours` |
| `fontes` | sim, pelo menos uma | Fica só no arquivo, para revisão |

Na carga, todo local entra com `source = 'manual'`.

### Como carregar

`scripts/locais/carregar.ts` valida todos os arquivos e escreve o SQL da carga na saída padrão;
`scripts/locais/carga.ts` monta esse SQL. Quem executa é o `psql`, **como `postgres`**: as duas
tabelas revogam escrita de todo papel da API (migration 007), então a service role não serve.

```sh
npm run db:locais                                  # no Supabase local
npx vite-node -c vitest.config.ts scripts/locais/carregar.ts > carga.sql   # só gera o SQL
```

### Em produção

O `npm run db:locais` é **só do ambiente local**: ele canaliza a saída para o `psql` de dentro
do container `supabase_db`. Em produção muda o executor, não o SQL.

As credenciais ficam fora do repositório, em `~/.sportify-prod.env` com permissão `600`, que
define `URL_PRODUCAO` (a URI de conexão direta do painel) e `SENHA_PRODUCAO`. Exige o `psql`
instalado na máquina — `postgresql-client-16` — porque aqui não há container.

**Gere o SQL num arquivo antes de aplicar.** Canalizar `carregar.ts` direto no `psql` esconde
uma falha do gerador: o `psql` recebe um SQL truncado e aplica o pedaço que chegou. Com o
arquivo no meio, o gerador falha antes de o `psql` abrir conexão, e dá para conferir o que vai
ser aplicado.

```sh
# 1. gerar e conferir
npx vite-node -c vitest.config.ts scripts/locais/carregar.ts > /tmp/carga-locais.sql
grep -oE '^(insert into|delete from|update|truncate) [a-z_.]+' /tmp/carga-locais.sql | sort | uniq -c

# 2. aplicar, com a trava conferindo que o alvo é mesmo produção
set -a && . ~/.sportify-prod.env && set +a && \
PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx && \
PGPASSWORD="$SENHA_PRODUCAO" psql "$URL_PRODUCAO" -v ON_ERROR_STOP=1 -q -f /tmp/carga-locais.sql
```

O SQL é um `begin`/`commit` só, com dois `insert ... on conflict` — um em `sport_locations` e
um em `city_sport_coverage`. Nenhum `delete`, nenhum `truncate`: a poda é o `--podar`, à parte.

Conferência depois:

```sh
set -a && . ~/.sportify-prod.env && set +a && \
PGPASSWORD="$SENHA_PRODUCAO" psql "$URL_PRODUCAO" -X -At \
  -c "select kind, count(*) from public.sport_locations group by kind" \
  -c "select count(*)||' locais em 5 km' from public.nearby_locations('musculacao', -20.29995, -40.294295, 5000)"
```

**Feita em 19 de setembro de 2026**, por este caminho: 961 locais (839 públicos, 122 de
estabelecimento), 47 linhas de `city_sport_coverage` todas em `parcial`, e a RPC devolvendo 50
locais em 5 km da Praia do Canto.

A carga é idempotente, porque o `id` do arquivo é o `source_external_id`: rodar de novo
atualiza e acrescenta, nunca duplica. Local apagado de um arquivo continua no banco até alguém
rodar com `--podar`, que apaga o que não está mais em arquivo nenhum (só `source = 'manual'`).

## Regras

**O `id` nunca muda.** Ele é obrigatório, único entre todos os arquivos, e segue
`<cidade>-<esporte>-<nome>` em kebab-case, sem acento. Depois de criado não se altera, nem
se o local mudar de nome. É ele que faz a carga atualizar o local em vez de duplicá-lo: a
tabela é única por `(source, source_external_id)`, e sem id os nulos não contam como
repetidos.

**Nada se deduz.** Campo opcional que a fonte não traz fica de fora. Coordenada nunca é
palpite: ela vem de uma das origens abaixo, e o arquivo diz qual.

| `coordenada_origem` | De onde |
| --- | --- |
| `cnefe` | Endereço casado no CNEFE do Censo 2022 (`scripts/locais/`). Citar "Fonte: IBGE, Censo Demográfico 2022 – CNEFE" |
| `cnefe-aproximada` | Número vizinho no CNEFE, ou coordenada que o próprio IBGE estimou. Revisão confere no mapa |
| `fonte-oficial` | Base pública com coordenada própria, como o GeoWeb de Vitória |
| `manual` | Marcada à mão sobre o ortofotomosaico IEMA 2012/2015, ou GPS no local. Revisão confere |

**Mapa para marcar coordenada:** só o ortofotomosaico IEMA (WMS do GeoBases), com "Fonte: IEMA
– Ortofotomosaico 2012/2015". OpenStreetMap, Google, Bing, Esri e MapTiler não servem para
posicionar ponto — os termos proíbem guardar o que se tira deles (issue #37).

**Todo local tem fonte.** Pelo menos uma URL que mostre que o local existe, com a data em
que foi consultada. Local sem fonte não entra: o produto nunca promete local que não existe.

**Um local em vários esportes aparece em vários arquivos.** Um ginásio de vôlei e basquete
está em `volei.json` e em `basquete.json`, com um `id` diferente em cada um. O schema tem
uma linha por esporte.

**O local fica no arquivo da cidade onde ele está**, não da cidade mais perto de quem
pesquisou.

### Ramo

A base tem dois ramos, pesquisados com fontes diferentes, e o app mostra a diferença:
para quem vai começar um esporte, importa se é de graça.

| Valor | O que é |
| --- | --- |
| `estabelecimento` | Empresa: academia, estúdio, dojo, escola, arena, clube |
| `publico` | Equipamento ou programa público: quadra de praça, pista de skate, orla, academia popular, núcleo de programa municipal |

### Percurso

Ciclovia, calçadão de orla e outros trajetos entram como **um ponto de referência** — o
início do percurso ou o acesso principal — com `percurso: true`. O banco guarda só ponto; a
linha do trajeto é outra issue. O `nome` diz o trecho ("Ciclovia da Av. Dante Michelini").

### Cobertura

Vai para `city_sport_coverage.status`, e é o que a tela usa para não mostrar lista vazia
como se fosse bug.

| Valor | Quando usar |
| --- | --- |
| `importado` | A busca foi completa: o que existe está no arquivo |
| `parcial` | Achou locais, mas sabe que falta. Diga o que falta em `notas` |
| `ausente` | Procurou e não existe. `locais` fica vazio |

## Dados da pesquisa, fora do repositório

A pesquisa ([skill `pesquisa-locais`](../../.claude/skills/pesquisa-locais/SKILL.md)) guarda o
que coletou em `~/.cache/sportify-locais/`, fora do git:

- `serper/`: a resposta de cada busca no Serper. A cota grátis é de 2.500 buscas **no total**,
  e o que está aqui não é buscado de novo;
- `brasilapi/`: a razão social dos CNPJs sem nome fantasia. Traz o quadro de sócios (nomes de
  pessoas físicas): **nunca vai para o repositório**;
- `candidatos-<cidade>.json`, `verificacao-<cidade>.json` e `publico-<cidade>-<esporte>.json`:
  os candidatos e o resultado da checagem, de onde saem os arquivos desta pasta.

Os CSVs do CNPJ e do CNEFE também ficam lá, mas o `scripts/locais/baixar.sh` baixa de novo.

Ao fim de cada cidade, copie o resto para `~/backups/sportify-locais/<data>/`. Fica fora do
repositório de propósito: `git clean -fdx` apaga pasta ignorada, e um `git add -f` basta para os
dados da BrasilAPI irem parar no GitHub. A primeira cópia, de 19/09/2026, tem Vitória.
