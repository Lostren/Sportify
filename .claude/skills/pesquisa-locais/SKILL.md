---
name: pesquisa-locais
description: Pesquisa locais de esporte reais em Vitória, Vila Velha, Cariacica e Serra e escreve os arquivos de data/locais/<cidade>/<esporte>.json para alimentar sport_locations (issue #37). Use quando pedirem para pesquisar, levantar, atualizar ou completar locais de esporte de uma cidade ou de um par cidade × esporte.
---

# Pesquisa de locais de esporte

Encontra locais reais de esporte nas quatro cidades e escreve `data/locais/<cidade>/<esporte>.json`,
que vira `sport_locations` depois de revisado em PR. O produto nunca promete local que não
existe: **cada local entra com prova, ou não entra.**

Unidade de trabalho: **uma cidade**. O ramo `estabelecimento` sai do CNPJ da cidade inteira de
uma vez (uma empresa costuma servir a vários esportes), e o ramo `publico` sai por esporte.
Pode-se pedir só um par (ex.: Vitória + musculação): aí faça os dois ramos só para ele.

## Antes de começar, leia

1. `data/locais/README.md` — o formato. É a regra; esta skill não a repete.
2. `data/pre-pesquisa/esportes/<slug>.json` — o que conta como local em cada esporte
   (`tipos_de_local` com `conta_como_local: true`), os termos de busca, os sinais de ativo e o
   `criterio_de_completo`.
3. As decisões da issue #37 (`gh issue view 37 --comments`), que valem sobre a pré-pesquisa
   onde as duas discordam. As principais estão abaixo.

## Fontes

| Fonte | Uso |
| --- | --- |
| CNPJ aberto da Receita | Descobrir estabelecimentos. **Não é prova** de que o local está aberto |
| CNEFE do Censo 2022 | Coordenada pelo endereço (`scripts/locais/`) |
| GeoWeb Vitória, GeoBases-ES | Equipamentos públicos, com coordenada própria (`fonte-oficial`) |
| Site próprio, Instagram do local, página de prefeitura, notícia | **Prova de existência** — é o que vai em `fontes` |
| BrasilAPI (`https://brasilapi.com.br/api/cnpj/v1/<cnpj>`) | Razão social e CNAEs, para buscar o candidato. 1 requisição por segundo. Não é prova |
| Wellhub, TotalPass | **Só para conferir** que está aberto. Nunca em `fontes`, nunca copiar dado |
| OpenStreetMap, Nominatim, Google Maps, Bing, Esri, MapTiler | **Não usar**, nem para coordenada |

## Ramo `estabelecimento`

1. **Dados.** `scripts/locais/baixar.sh` (uma vez por mês; CNPJ são ~5 GB e o servidor da
   Receita às vezes fica lento — rode em segundo plano; ele retoma se cair).
2. **Candidatos.**
   `npx vite-node -c vitest.config.ts scripts/locais/cli.ts -- <cidade> > <scratchpad>/candidatos-<cidade>.json`.
   Só CNAE esportivo **principal**. Ignore os que têm `descarte` (endereço de contador ou
   residencial), mas conte-os no PR.
3. **Checagem na web, candidato a candidato.** Em lotes de ~25, com subagentes em paralelo, e
   o resultado de cada lote salvo em `~/.cache/sportify-locais/verificacao-<cidade>.json` para
   não refazer. Para cada um:
   - razão social pela BrasilAPI, quando não há nome fantasia;
   - busque o local: site, Instagram, notícia, página de prefeitura ou federação;
   - classifique: `aberto` (local físico de prática, com sinal de ativo datado nos últimos 12
     meses, ou o que o `sinais_de_ativo` do esporte pedir), `sem-evidencia-recente`,
     `sem-local` (personal, time ou assessoria sem sede de prática; escritório com treino em
     praça ou praia), `nao-e-esporte`, `nao-encontrado`;
   - para `aberto`: quais dos 20 esportes ele oferece, **só com prova** (a página diz a
     modalidade). O CNAE nunca diz o esporte.
4. **Só `aberto` entra**, uma vez em cada esporte que oferece, com um `id` diferente em cada
   arquivo. `ramo: "estabelecimento"`, `cnpj`, e a coordenada do candidato com a origem dele.
   O endereço vem da prova ou do CNPJ, o que for do local de prática.

## Ramo `publico`

Por esporte, os tipos de local públicos da pré-pesquisa (praça, quadra, pista, orla, academia
popular, núcleo de programa municipal). Busque no GeoWeb (Vitória), no GeoBases e nas páginas
das prefeituras e dos programas (Cariacica Saudável, Estações Cidadania, Campeões da Vila...).
`ramo: "publico"`, sem `cnpj`. Coordenada: `fonte-oficial` quando a base traz; senão, o
endereço no CNEFE; senão, pendência de coordenada manual.

**Percursos** (tipo `linha`: ciclovia, calçadão de orla): entram como um ponto de referência,
o início ou o acesso principal, com `percurso: true` e o trecho no `nome`. O ponto vem de
`fonte-oficial` quando a base traz; senão, é pendência de coordenada manual.

## O que não entra no arquivo

- **Sem coordenada.** Vai para a lista de pendências de coordenada manual, no PR, com nome,
  endereço e prova. Alguém marca no ortofotomosaico IEMA e o local entra depois.
- **Tipo `area`** sem ponto de acesso definido: fora, com a razão em `notas`.
- **Esporte fora dos 20** (pilates, boxe, kickboxing, futevôlei...): fora, citado em `notas`
  do esporte mais próximo, se houver.
- **Dúvida da pré-pesquisa sem decisão** (ex.: clube só para sócio, piscina de condomínio):
  fica de fora, e a dúvida vai em `notas`.

## Cobertura de cada par

- `importado`: o `criterio_de_completo` da pré-pesquisa foi cumprido (as partes que citam OSM
  não valem mais) e não sobrou pendência de coordenada.
- `parcial`: há locais, mas sobrou pendência ou busca incompleta — diga qual em `notas`.
- `ausente`: busca completa e nada existe, com o motivo em `notas` (de preferência a
  `expectativa: "nao-ha"` da pré-pesquisa).
- Sem locais e sem busca completa: **não escreva o arquivo**. "Não achei" não é "não existe",
  e o par fica para depois.

## Entrega

1. `npx vitest run data/locais` tem de passar.
2. Um PR por cidade, com: quantos candidatos, descartados e checados; quantos por
   classificação; os arquivos escritos com a cobertura de cada um; e a lista de pendências de
   coordenada manual.
3. Nada de dado pessoal: telefone e e-mail de MEI (pessoa física) não vão para o arquivo.
