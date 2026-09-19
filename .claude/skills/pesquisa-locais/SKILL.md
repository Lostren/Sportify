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
| Wellhub, TotalPass | **Só como sinal de ativo.** Nunca em `fontes`, nunca copiar dado |
| OpenStreetMap, Nominatim, Google Maps, Bing, Esri, MapTiler | **Não usar**, nem para coordenada |

## Ramo `estabelecimento`

1. **Dados.** `scripts/locais/baixar.sh` (uma vez por mês; CNPJ são ~5 GB e o servidor da
   Receita às vezes fica lento — rode em segundo plano; ele retoma se cair).
2. **Candidatos.**
   `npx vite-node -c vitest.config.ts scripts/locais/cli.ts -- <cidade> > <scratchpad>/candidatos-<cidade>.json`.
   Só CNAE esportivo **principal**. Ignore os que têm `descarte` (endereço de contador ou
   residencial), mas conte-os no PR.
3. **Checagem na web: `scripts/locais/verificar.ts`.** Você (a sessão principal) **não
   pesquisa**: filtre os candidatos do par ou da cidade num JSON e rode
   `npx vite-node -c vitest.config.ts scripts/locais/verificar.ts -- <cidade> <candidatos.json>`
   em segundo plano. O script roda em duas fases:
   1. **Só código, sem token:**
      - uma busca no Serper (`<nome> <cidade> ES instagram`) dá o site, o Instagram, o
        Facebook, os posts do próprio local (a data do post do Instagram sai do código dele;
        a de outras páginas, da data que o Google mostra) e às vezes o endereço;
      - o site, lido por código;
      - sem endereço, e se a 1ª achou alguma página do local, uma 2ª busca
        (`<nome> <cidade> ES endereço`): o Google mostra o trecho da bio perto dessas palavras;
      - sem endereço em página do próprio local, fica `endereco-nao-confirmado` (quase
        sempre o endereço só está em agregador, ou não há sede);
      - com endereço, o que ainda faltar (data ou modalidade) com Instagram ou Facebook vira
        **`pendente-manual`**, com o link, para o mantenedor conferir à mão. Endereço que só
        veio de rede social tem de ser o do CNPJ; se não for, também vira `pendente-manual`.
        Endereço de post só vale se o post for do próprio local;
      - local só com esporte fora dos 20 (pilates, boxe, golfe...) não vai à conferência nem
        ao juiz: não entra em arquivo nenhum.
      - quem ainda iria para a conferência manual e tem Instagram passa pela **Apify**
        (`apify/instagram-profile-scraper`, ~US$ 0,0026 por perfil, token em
        `~/.apify-token`): bio, categoria e legendas dos posts do dono viram trechos, com a
        data dos posts. O endereço do perfil só substitui o achado se for o do CNPJ.
      - **regras de 19/09/2026:** (1) CNAE 9313100 + "academia" escrito, sem palavra ambígua
        (pilates, funcional, cross, luta, dança...), é musculação (`musculacaoPorAcademia`);
        (2) endereço do perfil outro que o do CNPJ vale se tiver ponto no CNEFE da cidade
        (`coordenadaDoTexto`), e a coordenada fica no registro (`coordenada`).
   2. **Juiz:** os `aberto` vão ao Sonnet em lotes de 5, **sem ferramentas**. O esporte só
      vale escrito (nunca deduzido de "academia" ou "treino"); sem nenhum, o local volta para
      `pendente-manual`. Ele julga só os
      trechos que o código juntou (salvos no campo `evidencia` de cada registro), e o código
      rebaixa o que ele não aceitar.

   A chave do Serper fica em `~/.serper-chave` (fora do repo; nunca a mostre). A cota grátis
   é de 2.500 buscas **no total**: são 1 a 2 buscas por candidato, e a skill roda uma vez só.
   As respostas do Serper ficam em `~/.cache/sportify-locais/serper/` e não são refeitas.
   Candidatos no mesmo CEP e endereço são checados uma vez. O resultado vai para
   `~/.cache/sportify-locais/verificacao-<cidade>.json` (ou `--saida`), e o que já está lá é
   pulado (`--refazer <classificação>` checa de novo só essa classe). Medido em 19/09/2026 em 5 candidatos de dança: ~1,3 mil tokens e ~US$ 0,006 por
   candidato. Para mudar o critério, mude `scripts/locais/prompts/julgar.md` e o
   `verificacao.ts` (com teste), não esta skill. Os `pendente-manual` vão numa lista no PR.

4. **O critério de `aberto`** (o que os prompts pedem e o código confere):
   - **endereço na prova**: site próprio, Instagram ou Facebook do local, ou notícia, com rua
     e número. Endereço só no CNPJ não vale;
   - **sinal de ativo** desde 12 meses atrás: post, notícia ou evento datado. Pode estar em
     outra página (`sinal_url`: endereço no site, posts no Instagram). O ano sozinho vale se
     couber inteiro na janela. Wellhub e TotalPass valem como sinal, nunca como fonte;
   - **modalidade escrita**. O CNAE nunca diz o esporte. Musculação é sala com aparelhos de
     peso. Dança inclui Zumba, ritmos e FitDance em aula coletiva de academia.
   - Outras classes: `endereco-nao-confirmado`, `sem-evidencia-recente`, `sem-local`
     (personal, time ou assessoria sem sede de prática), `nao-e-esporte`, `nao-encontrado`.
5. **Os arquivos saem de `scripts/locais/gerar.ts <cidade>`** (sem `--escrever`, só mostra o que
   mudaria; `--pendencias <arquivo.md>` gera a lista da issue #48). Nome e endereço bem escritos,
   e os excluídos à mão, ficam por CNPJ em `scripts/locais/curadoria/<cidade>.json`. Local que
   já está num arquivo nunca sai nem muda de `id`. As regras abaixo são as que ele aplica.
   **Só `aberto` entra**, uma vez em cada esporte que oferece, com um `id` diferente em cada
   arquivo. `fontes` leva a `prova_url` e, se for outra, a `sinal_url`.
   `ramo: "estabelecimento"`, `cnpj`, e a coordenada do candidato com a origem dele;
   se o endereço da prova for outro que o do CNPJ, vale o da prova, e a coordenada sai dele
   (CNEFE pelo endereço da prova, ou pendência manual).
6. **Um local, um registro.** Dois CNPJs no mesmo local de prática entram uma vez: com o
   CNPJ cujo nome bate com a marca da prova; empatando, o de início mais recente. O outro vai
   em `notas`.

## Ramo `publico`

Unidade de trabalho: **cidade × programa**, não esporte (uma página de programa serve a vários
esportes). Como no ramo `estabelecimento`, código primeiro e modelo só onde código não resolve:
subagente com WebSearch/WebFetch não (teste de skate em Vitória, 19/09/2026: ~620 mil tokens
para 3 locais). Esportes com tipo público na pré-pesquisa: musculação, vôlei, basquete, futebol,
skate, ciclismo, corrida, dança, jiu-jitsu, natação, tênis, yoga e beach tennis.

As fontes de cada cidade (`scripts/locais/publico.ts <cidade>`, sem Serper e sem juiz):

| Cidade | Base com ponto (entra por ela mesma) | Programas (lista vigente) |
| --- | --- | --- |
| Vitória | camada Equipamento Público do GeoWeb, ao vivo (`geoweb.ts`; não o shapefile de 2020) | turmas do VIVAcidade (`vivacidade.ts`), com o `codLocal` do ponto |
| Vila Velha | relação de 58 quadras e campos (planilha de 2020, via Scribd; `fontes/vila-velha-quadras-campos-2020.json`), por decisão do mantenedor | notícia oficial de vagas dos núcleos (`vilavelha.ts`) |
| Cariacica | camada "PDUI - Áreas públicas em Cariacica" do GeoBases (2012/2018), centro do polígono | notícia oficial de vagas do Cariacica Saudável (`cariacica.ts`) |
| Serra | camada "Equipamento Público Comunitário - Esporte" do Serra em Mapas, ao vivo | notícia oficial de vagas dos oito espaços (`serra.ts`) |

Núcleo de programa: ponto do CNEFE pelo endereço ou, sem número, pelo nome do lugar no bairro
(escolas e associações estão no CNEFE com nome); senão, o do mesmo lugar na base (pelo nome
próprio do lugar, nunca pela rua; vôlei e basquete só num lugar com quadra); senão, pendência de
coordenada manual. Nome diferente na notícia e na base se liga à mão na curadoria
(`curadoria/<cidade>-publico.json`, `lista`). Um lugar por esporte (a até 100 m), o do programa
primeiro. `ramo: "publico"`, sem `cnpj`. Resultado em `~/.cache/sportify-locais/publico-<cidade>.json`;
os arquivos saem de `gerar.ts <cidade> --publico`.
Cota do Serper para o ramo: **150 buscas** (decisão de 19/09/2026).

**Regras (decisões de 19/09/2026):**
- **Prova:** a lista oficial vigente da prefeitura ou do programa vale mesmo com mais de 12
  meses — equipamento público raramente fecha. Notícia de desativação tira o local.
- **Programa:** entra o local com turma vigente de esporte escrito na modalidade (ginástica,
  hidroginástica, funcional e "lutas" não contam). A prova é a página de inscrição da turma; o
  horário vai resumido ("SEG a SEX 6h–10h e 17h–21h"). Núcleo em escola ou colégio particular
  entra: o programa é público e gratuito.
- **Quadra, pista ou campo da base sem programa entra:** o ponto da base é a fonte, salvo
  notícia de demolição ou desativação. Quadra poliesportiva sem esporte escrito entra em
  futebol, vôlei e basquete; pista de bicicross, em ciclismo; bocha e piscina de recreação
  ficam fora. As unidades do mesmo lugar (quadras 1 a 4, ginásio e quadra do mesmo complexo, a
  até 100 m) entram uma vez por esporte. Local novo que não está na base sai do CNEFE ou é
  pendência de coordenada manual.
- **Aula pública** (yoga, dança, beach tennis em praça ou orla) entra, no ponto da praça, se o
  programa publica o horário. Ritmos, jazz e balé contam como dança.
- **Fica fora da base:** equipamento particular, dentro de escola (é dos alunos), em obra ou
  reforma, clube, área militar, bocha, autódromo e piscina de recreação.
- **Serviço de saúde não é local de prática.** Módulo SOE (avaliação e orientação ao
  exercício, em Vitória) fica de fora, citado em `notas`.

**Percursos** (tipo `linha`: ciclovia, calçadão de orla): entram como um ponto de referência,
o início ou o acesso principal, com `percurso: true` e o trecho no `nome`. O ponto vem de
`fonte-oficial` quando a base traz; senão, é pendência de coordenada manual.

## Busca direta por esporte

Para os pares sem arquivo depois dos dois ramos. O ramo `estabelecimento` só vê CNAE esportivo
principal: escola de surf, kite e SUP, ginásio de escalada e estúdio de yoga costumam ter outro
CNAE (Toca Escalada: 7721700; Brazuka Paddle: 9319101), ou nenhum CNPJ.

1. `scripts/locais/buscar-direta.ts <cidade>` (`--seco` só mostra as consultas): uma busca no
   Serper por termo × esporte sem arquivo (`TERMOS` em `direta.ts`, dois por esporte; os de
   `expectativa: "nao-ha"` ficam fora). Cada página achada (Instagram, Facebook ou site; guia,
   agregador e notícia não) vira um candidato **sem CNPJ**, com a chave `direta:<página>`.
   Ligar ao CNPJ pelo nome não funciona ("SCALA" dentro de "tocaescalada").
2. `verificar.ts <cidade> ~/.cache/sportify-locais/candidatos-direta-<cidade>.json --saida
   ~/.cache/sportify-locais/verificacao-direta-<cidade>.json`: o mesmo critério de `aberto`.
   Sem CNPJ, nada garante a cidade: o endereço da prova tem de ter ponto no CNEFE dela, e o
   juiz recusa endereço de outra cidade. Não há 2ª busca quando há site ou Instagram (o perfil
   vai à Apify).
3. `gerar.ts <cidade>` lê as duas checagens; local sem CNPJ entra sem o campo `cnpj`.
4. `conferencia-direta.ts <arquivo.md>` escreve a lista da issue #48, só do cache.

Medido em 19/09/2026 nas 4 cidades: 59 buscas, 198 candidatos, mais 199 buscas na checagem;
1 `aberto`. O gargalo é o endereço: escola de praia e academia pequena não publicam rua e
número.

**Escola de praia (decisão de 19/09/2026):** surf, kitesurf, SUP e skimboard sem rua e número
valem com a praia ou o posto escrito numa página do próprio local (`PRAIAS` em `direta.ts`), e
o ponto é marcado à mão. Vão para a lista de conferência manual, não direto para o arquivo.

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
