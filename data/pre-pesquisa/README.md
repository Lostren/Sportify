# Pré-pesquisa — fontes e tipos de local

A pesquisa dos locais ([issue #37](https://github.com/Lostren/Sportify/issues/37), formato em
[data/locais/README.md](../locais/README.md)) precisa de três respostas antes de começar, e
esta pasta existe para dá-las com prova:

1. **Que fontes podem ser usadas**, e com que condição — o ponto 4 da #37.
2. **O que conta como local em cada esporte** — surf é escola ou pico? corrida é assessoria
   ou parque? Sem isso, cada agente decide sozinho e os arquivos saem incomparáveis.
3. **Quando a busca de um par cidade × esporte terminou** — o critério que separa
   `importado` de `parcial`.

Nada daqui vai para o banco. É insumo da pesquisa, revisado em pull request como ela.

## Os arquivos

```
data/pre-pesquisa/fontes.json             # o catálogo de fontes, para todos os esportes
data/pre-pesquisa/esportes/<slug>.json    # um por esporte, com o slug do catálogo
```

Os esportes são os 20 do [alvos.json](../locais/alvos.json).

**Limite de esforço:** uma passada por esporte. O objetivo é saber _o que_ procurar e
_onde_, não achar os locais — os `exemplos` são prova de que o tipo existe, não a lista.

## `fontes.json`

```json
{
  "fontes": [
    {
      "id": "osm",
      "nome": "OpenStreetMap",
      "url": "https://www.openstreetmap.org",
      "tipo": "mapa-colaborativo",
      "uso": "com-condicao",
      "condicao": "Atribuição ODbL visível no app",
      "termos_url": "https://www.openstreetmap.org/copyright",
      "termos_consultados_em": "2026-09-18",
      "dados": ["nome", "coordenadas", "endereco", "site"],
      "confiabilidade": "media",
      "confiabilidade_motivo": "Colaborativo; na amostra de 18/09, só 282 de 4.822 itens tinham nome",
      "acesso": "API Overpass"
    }
  ]
}
```

| Campo | Obrigatório | Valores |
| --- | --- | --- |
| `id` | sim | kebab-case, único. É como os arquivos de esporte citam a fonte |
| `nome`, `url` | sim | |
| `tipo` | sim | `mapa-colaborativo`, `diretorio`, `rede-social`, `oficial`, `federacao`, `site-proprio`, `agregador` |
| `uso` | sim | `sim`, `com-condicao`, `nao`, `nao-verificado` |
| `condicao` | se `uso` é `com-condicao` | O que o app precisa fazer para usar — atribuição, link, limite |
| `termos_url`, `termos_consultados_em` | sim, menos em `nao-verificado` | Onde está escrito, e quando foi lido |
| `dados` | sim | Subconjunto de `nome`, `coordenadas`, `endereco`, `telefone`, `site`, `horario` |
| `confiabilidade`, `confiabilidade_motivo` | sim | `alta`, `media`, `baixa`, e por quê |
| `acesso` | sim | Como se consulta: site, API, busca |

Além de `fontes`, o arquivo aceita `duvidas` (lista de textos) no topo.

**`uso` só se afirma lendo os termos.** Sem conseguir ler, é `nao-verificado`, e a pesquisa da
#37 não usa. Ela usa só `sim` e `com-condicao`.

**Coordenada é o dado crítico.** O formato de `data/locais/` exige coordenada vinda de fonte, e
o banco não aceita local sem ela. Por isso o catálogo precisa de **pelo menos uma fonte
utilizável que dê `coordenadas`**. Se a pré-pesquisa não achar, o `fontes.json` diz isso num
campo `duvidas` (lista de textos, opcional nos outros casos) — e a pesquisa da #37 não começa
antes de essa dúvida ser resolvida.

## `esportes/<slug>.json`

```json
{
  "esporte": "surf",
  "pesquisado_em": "2026-09-18",
  "tipos_de_local": [
    {
      "tipo": "escola",
      "descricao": "Escola ou clube que dá aula ou aluga prancha",
      "conta_como_local": true,
      "motivo": "Tem endereço fixo e é o primeiro passo de quem começa",
      "geometria": "ponto",
      "termos_de_busca": ["escola de surf", "aula de surf", "surf school"],
      "fontes": ["osm"],
      "sinais_de_ativo": ["post nos últimos 6 meses"],
      "exemplos": [
        { "nome": "Escola de Surf Exemplo", "cidade": "Vitória", "fonte_url": "https://exemplo.com.br" }
      ]
    }
  ],
  "por_cidade": [
    { "cidade": "Vitória", "expectativa": "ha", "nota": "Praia de Camburi" },
    { "cidade": "Vila Velha", "expectativa": "ha" },
    { "cidade": "Cariacica", "expectativa": "nao-ha", "nota": "Sem litoral" },
    { "cidade": "Serra", "expectativa": "desconhecido" }
  ],
  "criterio_de_completo": "Consultou osm com todos os termos, nas quatro cidades",
  "duvidas": []
}
```

O exemplo é inventado. Não copie os dados dele.

### O arquivo

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `esporte` | sim | Slug do catálogo, igual ao nome do arquivo |
| `pesquisado_em` | sim | `AAAA-MM-DD` |
| `tipos_de_local` | sim, pelo menos um | Ver abaixo |
| `por_cidade` | sim | As quatro cidades, uma vez cada |
| `criterio_de_completo` | sim | Quando um par deste esporte vira `importado` |
| `duvidas` | sim, pode ser vazio | O que só o mantenedor decide, antes da pesquisa |

### Cada tipo de local

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `tipo` | sim | kebab-case, único no arquivo |
| `descricao` | sim | O que é, em uma frase |
| `conta_como_local` | sim | Se a pesquisa da #37 deve listar este tipo |
| `motivo` | sim | Por que conta, ou por que não |
| `geometria` | sim | `ponto`, `linha` ou `area` |
| `termos_de_busca` | se conta | Como procurar: variações, sinônimos, termos locais |
| `fontes` | se conta | `id`s do `fontes.json` onde este tipo aparece |
| `sinais_de_ativo` | sim, pode ser vazio | O que mostra que o local ainda funciona |
| `exemplos` | se conta, pelo menos um | Um local real, com a cidade e o link que prova |

### Por cidade

| `expectativa` | Quando |
| --- | --- |
| `ha` | Há sinal claro de que existe |
| `pouco` | Existe, mas é raro |
| `nao-ha` | Não existe, por um motivo — escrito na `nota`, que passa a ser obrigatória |
| `desconhecido` | A passada não descobriu |

`nao-ha` é o que embasa uma cobertura `ausente` depois: "não achei" e "não existe" são coisas
diferentes, e só a segunda tem motivo.

## Regras

**Tudo tem prova.** Afirmação sobre fonte tem `termos_url` e data. Tipo que conta tem exemplo
real com link. Tipo sem exemplo não conta: `conta_como_local: false`, com o motivo.

**Fonte citada existe.** Toda fonte citada num esporte está no `fontes.json`, e todo tipo que
conta tem pelo menos uma fonte que a pesquisa pode usar (`sim` ou `com-condicao`).

**Linha não cabe no banco.** A `sport_locations` guarda um ponto por local. Ciclovia ou percurso
de corrida é `linha`; se um tipo `linha` contar como local, a pesquisa não tem como carregá-lo,
e isso tem de estar em `duvidas` — é decisão de schema, não da pesquisa. `area` (parque,
praia) cabe como ponto, se a fonte der um.

## Como isto alimenta a pesquisa da #37

| Campo | Vira |
| --- | --- |
| `tipos_de_local` + `conta_como_local` | O que todos os agentes procuram, e o que todos descartam |
| `termos_de_busca` + `fontes` | O roteiro de busca de cada agente |
| `fontes.json` → `uso`, `dados` | Onde se pode buscar, e de onde vem a coordenada |
| `sinais_de_ativo` | O filtro de local fechado |
| `exemplos` | O ponto de partida de cada busca |
| `por_cidade.expectativa` | O embasamento de uma cobertura `ausente` |
| `criterio_de_completo` | Quando um par vira `importado` — o critério de parada |
| `duvidas` | O que decidir antes de a pesquisa começar |

A validação roda em `npm run verify` e no CI (`validacao.test.ts`).
