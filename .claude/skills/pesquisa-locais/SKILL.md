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
3. **Agrupe antes de buscar.** Candidatos no mesmo CEP, número e complemento são, quase
   sempre, o mesmo local com dois CNPJs (troca de dono, filial nova): busque uma vez só. Rede
   com várias unidades (Smart Fit, Vix, Wellness...): ache o site da rede uma vez e procure
   cada unidade nele.
4. **Checagem na web, candidato a candidato.** Há um **limite de buscas por sessão** (200 em
   18/09/2026, somando todos os subagentes), e cada candidato gasta de 2 a 4. Por isso:
   - no máximo **3 buscas por candidato**; sem achar, é `nao-encontrado`;
   - no máximo **~50 candidatos por sessão**; o resto fica para a próxima;
   - BrasilAPI (razão social, quando não há nome fantasia) salva em
     `~/.cache/sportify-locais/brasilapi/<cnpj>.json`, para não repetir;
   - lotes de ~25 com subagentes em paralelo, cada um salvando em
     `~/.cache/sportify-locais/verificacao-<cidade>-<lote>.json`: `{cnpj, razao_social, nome,
     classificacao, esportes, fora_do_catalogo, prova_url, endereco_prova, sinal_ativo,
     sinal_ativo_data, conferido_em, observacao}`, com `classificacao: null` no que não foi
     checado. Antes de começar, leia os arquivos que já existem e pule o que já foi checado.

   Classifique:
   - `aberto`: exige as **três** coisas —
     1. **prova de existência** gravável (site próprio, Instagram do local, notícia) que
        **mostre o endereço** do local de prática. Página de rede vale se listar esta unidade
        com endereço. Endereço só no CNPJ, ligado pelo nome, não vale;
     2. **sinal de ativo datado** desde 12 meses atrás: post, notícia, evento ou página com
        data explícita. Copyright do rodapé, "o site está no ar" e perfil privado não são
        sinal. Wellhub e TotalPass valem como sinal de ativo (anote em `sinal_ativo`), mas
        nunca vão para `fontes`;
     3. **modalidade na página**: quais dos 20 esportes o local oferece, só com prova. O CNAE
        nunca diz o esporte. Musculação é sala com aparelhos de peso; estúdio só de pilates ou
        funcional não é.
   - `sem-evidencia-recente`: existe, mas falta o sinal datado;
   - `endereco-nao-confirmado`: ativo, mas nenhuma prova mostra o endereço;
   - `sem-local` (personal, time ou assessoria sem sede de prática; escritório com treino em
     praça ou praia), `nao-e-esporte`, `nao-encontrado`.
5. **Só `aberto` entra**, uma vez em cada esporte que oferece, com um `id` diferente em cada
   arquivo. `ramo: "estabelecimento"`, `cnpj`, e a coordenada do candidato com a origem dele;
   se o endereço da prova for outro que o do CNPJ, vale o da prova, e a coordenada sai dele
   (CNEFE pelo endereço da prova, ou pendência manual).
6. **Um local, um registro.** Dois CNPJs no mesmo local de prática entram uma vez: com o
   CNPJ cujo nome bate com a marca da prova; empatando, o de início mais recente. O outro vai
   em `notas`.

## Ramo `publico`

Por esporte, os tipos de local públicos da pré-pesquisa (praça, quadra, pista, orla, academia
popular, núcleo de programa municipal). Busque no GeoWeb (Vitória), no GeoBases e nas páginas
das prefeituras e dos programas (Cariacica Saudável, Estações Cidadania, Campeões da Vila...).
`ramo: "publico"`, sem `cnpj`. Coordenada: `fonte-oficial` quando a base traz; senão, o
endereço no CNEFE; senão, pendência de coordenada manual.

- **Prova:** a lista oficial vigente da prefeitura ou do programa vale mesmo com mais de 12
  meses — equipamento público raramente fecha. Notícia de desativação tira o local.
- **O GeoWeb é de agosto de 2020.** Ponto que está no GeoWeb mas não em nenhuma lista atual
  fica de fora; local novo que não está no GeoWeb é pendência de coordenada manual.
- **Serviço de saúde não é local de prática.** Módulo SOE (avaliação e orientação ao
  exercício, em Vitória) fica de fora, citado em `notas`.
- Resultado salvo em `~/.cache/sportify-locais/publico-<cidade>-<esporte>.json`.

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
