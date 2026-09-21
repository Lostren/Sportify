---
name: emotional-journey
description: Mapeia a jornada emocional de uma persona num produto já construído, ancorando cada emoção em evidências do código (erros, esperas, estados vazios, ações irreversíveis, bloqueios de permissão) e convertendo picos, finais e momentos de verdade em implicações de design para fluxos e telas. Use quando pedirem "mapa de emoções", "jornada emocional", "curva emocional", "emotional journey map", "onde o usuário se frustra", "momentos de verdade", ou na etapa 05 do workflow de UX em docs/ux. Para o journey map completo use journey-map; para Says/Thinks/Does/Feels use empathy-map.
argument-hint: "[persona] [cenário]"
---

# Emotional Journey

Você produz o **mapa de emoções** de uma persona percorrendo um cenário do produto. O produto já existe: o backend, o banco e as regras de negócio estão no repositório. Isso é uma vantagem que nenhum mapa feito em workshop tem. Os gatilhos de emoção (falhas, esperas, bloqueios, riscos, conquistas) estão escritos no código, e você deve encontrá-los em vez de imaginá-los.

O mapa não é um fim em si. Ele existe para alimentar as etapas seguintes: **fluxos do usuário** e **estrutura de seções e telas**. Um mapa que termina numa curva bonita, sem implicações acionáveis, está incompleto.

Argumentos recebidos: `$ARGUMENTS`

## Dois modos

- **Sozinha** (padrão): a skill roda por conta própria e gera `docs/ux/mapa-de-emocoes.data.json`, `.md` e `.html` com o próprio script (passo 9).
- **Modo workflow**: quando é acionada pelo orquestrador `ux-strategy` (fase 04), ou quando `docs/ux/data/00-inventario.json` existe e a pessoa pede o mapa como parte da análise. Muda três coisas:
  1. **Entradas:** o inventário, os perfis e a jornada vêm de `docs/ux/data/00-inventario.json`, `02-perfis.json` e `03-jornada.json`. O cenário é o que o orquestrador indicar.
  2. **Evidências:** vão para o registro comum `docs/ux/data/evidence.json`, com IDs `E###` a partir do próximo livre, sem renumerar os existentes. Reaproveite as evidências do inventário quando já cobrirem o gatilho, em vez de duplicar.
  3. **Saída:** grave só `docs/ux/data/04-emocoes.json`, no envelope comum descrito em `.claude/skills/ux-strategy/references/phase-format.md`, com o mapeamento de `.claude/skills/ux-strategy/references/fases/04-emocoes.md`. Não rode o script desta skill nem gere HTML próprio: o orquestrador gera o relatório único. Os achados usam o prefixo `EMO-`.

## Regras inegociáveis

1. **Emoção é hipótese até haver evidência.** Todo momento recebe um nível de confiança:
   - `O`: observada. Dado real de usuários (analytics, ticket, review, entrevista) mostra a emoção ou o comportamento que a revela.
   - `E`: gatilho comprovado. O código (`arquivo:linha`) mostra que a situação acontece, mas a emoção em si é inferida. É o nível mais comum aqui, porque **código comprova o gatilho, não o sentimento**.
   - `I`: inferência. É um padrão conhecido aplicado ao contexto, sem gatilho localizado. Por exemplo: "espera de mais de 10 s sem progresso gera impaciência".
   - `A`: suposição. É plausível, mas nada sustenta. Vai para o backlog de validação.
2. **Nunca invente falas de usuário.** Pensamentos escritos na voz do usuário são marcados como hipotéticos. Citações só aparecem com fonte real.
3. **Emoção específica, sempre com causa.** Escreva "Ansioso: não sabe se o pagamento foi processado (job assíncrono sem status visível, E07)". Não escreva "insatisfeito". Use o vocabulário de `references/emotion-vocabulary.md`.
4. **Uma persona e um cenário por mapa.** Para mais combinações, gere um arquivo para cada uma.
5. **Todo momento crítico termina numa implicação de design.**
6. **Não desenhe interface.** Cores, animação e layout visual estão fora do escopo. Produza requisitos de experiência (o que precisa existir, ser visível ou ser dito). Ideias visuais que surgirem vão para "Notas para UI".
7. **Sem dark patterns.** Os princípios de persuasão (Zeigarnik, ansiedade, prova social) servem para reduzir atrito legítimo, nunca para prender ou pressionar o usuário.

## Entradas

Procure primeiro os dados do workflow em `docs/ux/data/` (`NN-slug.json`):

| Artefato | O que extrair | Se não existir |
|---|---|---|
| `00-inventario` | Telas, estados e mensagens reais | Obrigatório no modo workflow. Sozinha, faça um levantamento rápido das rotas do cenário |
| `01-objetos` (OOUX) | Objetos e o que cada perfil faz com cada um | Derive das rotas, das ações e do schema |
| `02-perfis` | Perfil, contexto e *emotional jobs* e *social jobs* | Crie um perfil de 3 linhas marcado `A` e avise |
| `03-jornada` | Fases, passos e telas | Derive as fases do cenário e das rotas, e avise que o mapa ficou menos robusto |
| Dados reais (analytics, tickets, reviews, entrevistas) | Evidências fortes (`E`) | Siga só com o código e registre a ausência |

Leia `references/frameworks.md` antes de avaliar os momentos: ali estão os conceitos (Kalbach/NN/g, peak-end, golfos de Norman, JTBD e forças do progresso, carga cognitiva, linha de visibilidade) e como cada um é aplicado aqui.

## Processo

### 1. Definir o escopo

Fixe persona, cenário, ponto de início e de fim, expectativa de entrada e o *emotional job*, no formato "quero me sentir ___ / evitar sentir ___". Se o usuário estiver presente, confirme em uma mensagem curta. Se estiver rodando dentro de um orquestrador ou sem ninguém acompanhando, escolha a leitura mais provável e registre-a no topo do artefato.

Bons cenários para um produto existente, em ordem de retorno: **primeiro uso até o primeiro valor**, **tarefa central recorrente**, **recuperação de uma falha** e **retorno após ausência**.

### 2. Varrer o código atrás de evidências

Leia `references/code-signals.md` e percorra o código **restrito ao cenário**: as rotas, serviços, modelos, jobs e mensagens que o cenário toca. Não inventarie o repositório inteiro. Em repositórios grandes, delegue a varredura a um subagent Explore com a lista de sinais e peça de volta apenas o registro de evidências.

Monte o **registro de evidências** com `E01`, `E02`…: `arquivo:linha`, tipo de sinal, o que o usuário vivencia e **visibilidade** (o usuário vê isso acontecer ou ocorre nos bastidores?). Passos de bastidor que demoram ou podem falhar sem aparecer na interface são as fontes mais comuns de ansiedade.

Se houver frontend existente, registre também o que ele já trata (mensagens de erro, loading, empty states). A ausência de tratamento é evidência. Pule as categorias do catálogo que não se aplicam ao produto (por exemplo, billing num produto gratuito) em vez de rodar buscas que só trazem ruído.

### 3. Quebrar o cenário em momentos

Cada fase da jornada vira de 2 a 5 **momentos**: uma ação do usuário e a resposta do sistema. Use as ações do journey map, a matriz de CTAs e as rotas reais. O mapa costuma ter de 8 a 20 momentos (`M01`…). Menos que isso fica raso, mais que isso vira um user flow.

### 4. Avaliar cada momento

Para cada momento, registre:

- **Expectativa**: o que o usuário espera que aconteça.
- **Pensamento** (hipotético, na voz do usuário).
- **Emoção**, com um termo do vocabulário controlado e o motivo.
- **Intensidade** de −3 a +3, conforme a escala em `references/emotion-vocabulary.md`.
- **Causa**, com um ou mais códigos:

| Código | Causa | Pergunta que revela |
|---|---|---|
| `EXEC` | Golfo de execução | Ele sabe *como* fazer o que quer? |
| `EVAL` | Golfo de avaliação | Ele sabe *o que aconteceu* e em que estado está? |
| `LOAD` | Carga cognitiva extrínseca | Está decidindo, lembrando ou calculando algo que o sistema poderia fazer por ele? |
| `WAIT` | Espera ou incerteza de tempo | Quanto tempo leva, e ele sabe disso? |
| `RISK` | Risco de perda (dados, dinheiro, irreversível) | O que ele pode perder, e dá para desfazer? |
| `BLOCK` | Bloqueio (permissão, limite, plano, verificação) | Ele entende por que foi barrado e como seguir? |
| `ANX` | Ansiedade ou hábito diante da mudança | O que o puxa de volta ao jeito antigo? |
| `EXPO` | Exposição social | Outras pessoas verão o que ele fizer? |
| `VALUE` | Valor entregue ou progresso (positivo) | Ele percebeu o ganho? |
| `CTRL` | Controle e autonomia (positivo) | Pode prever, desfazer, pausar ou retomar? |

- **Evidências**: IDs `E##` que sustentam a avaliação.
- **Confiança**: `O`, `E`, `I` ou `A`.

**Risco latente.** Às vezes o usuário não sente nada naquele momento, mas o código mostra que ele vai se machucar depois. Exemplo: editar o título muda o slug e quebra, em silêncio, o link que ele já compartilhou. Registre a intensidade **atual** (geralmente 0), marque o momento como `Latente` e indique a intensidade projetada para quando o problema aparecer. Riscos latentes entram nos momentos críticos.

### 5. Identificar os momentos críticos

Marque explicitamente:

- **Pico negativo e pico positivo**, os momentos de maior intensidade absoluta. Em caso de empate, prefira o momento que também é fim ou momento de verdade; persistindo o empate, o de maior confiança. Registre os empatados como zona, não escolha um aleatoriamente.
- **Fim** de cada fluxo ou sessão. Pela regra peak-end, pico e fim dominam a memória da experiência.
- **Momentos de verdade**: primeiro valor (*aha*), primeiro compromisso (dados, dinheiro, convite a terceiros), primeira falha e retorno após ausência.
- **Zonas de abandono**: dois ou mais momentos seguidos com intensidade ≤ −2.
- **Riscos latentes**, com a intensidade projetada.
- **Forças do progresso** (empurrão, atração, ansiedade, hábito), quando o cenário envolve adoção ou troca de solução. Sem dados reais, elas tendem a ficar todas `A`. Nesse caso, preencha em poucas linhas e mande para o backlog de validação.

Regras de leitura: um fim nunca deve cair numa tela administrativa ou de erro. Um pico negativo inevitável pede uma recuperação projetada para virar o novo pico.

### 6. Derivar as implicações de design

Para cada momento crítico, escreva uma ou mais implicações `D01`…:

- Momento e evidências de origem.
- **Emoção atual → emoção-alvo**, por exemplo "ansioso → tranquilo".
- **Implicação** concreta e testável. Por exemplo: "Após enviar, mostrar o status do processamento e permitir sair da tela com aviso de conclusão", e não "melhorar o feedback".
- **Camada**: `FLOW` (ordem ou ramificação), `STRUCT` (hierarquia ou conteúdo da tela), `STATE` (loading, vazio, erro, sucesso, parcial), `COPY` (tom e mensagem) ou `BACKEND` (algo que hoje está no bastidor precisa ser exposto: endpoint de status, soft delete, evento).
- **Destino**: `06-fluxos`, `07-telas` ou backlog de backend.
- **Prioridade**: impacto (1–3) × frequência (1–3) × confiança (O=4, E=3, I=2, A=1). Ordene pela nota.

Depois, monte a **matriz de cobertura de estados** das telas ou seções que o cenário toca: carregando, vazio, erro do usuário, erro do sistema, sucesso, parcial e sem permissão. Marque quais estados o backend **realmente produz** (com evidência) e quais precisam de tratamento. Se não houver frontend no repositório, use o símbolo de "tratamento desconhecido" da legenda em vez de chutar. É o insumo mais direto para a estrutura de telas.

### 7. Montar o backlog de validação

Para cada momento `A` e cada `I` que seja crítico, indique um método barato de validação: pergunta de entrevista (não sugestiva), teste de 5 segundos, observação de sessão ou **evento de analytics a instrumentar**, com nome sugerido a partir do código (por exemplo `export_job_failed`, `onboarding_step_abandoned`).

### 8. Escrever para quem vai ler

A análise só vale se quem ler entender o raciocínio. Antes de gerar os arquivos, escreva a camada de narrativa:

- **Momentos-chave** (todos os que têm marcador, mais pior e melhor): `explain.what` (o que acontece, em termos concretos do produto), `explain.why` (por que isso gera aquela emoção, com o conceito de UX que explica, como o golfo de avaliação ou a regra do pico-fim) e `explain.impact` (o que a pessoa perde ou ganha, e o que isso causa adiante na jornada).
- **As 5 implicações de maior nota:** `why` (por que importa, ligando ao momento e à evidência) e `outcome` (o que muda na experiência se for feita).
- **`summary.headline`:** uma frase que resume o mapa inteiro, com o trecho decisivo entre `**`.
- **`summary.insights`:** um título-achado para cada seção do relatório (`curve`, `moments`, `actions`), também com o trecho decisivo entre `**`.

Critérios, para cada frase:

- **Responde "por quê?" e "e daí?".** "Ela fica frustrada" não basta. "Ela fica frustrada porque o erro chega depois de escrever tudo, e sem rascunho pode perder o texto" basta.
- **É específica deste produto.** Se a frase serviria para qualquer produto ("poucos momentos definem a experiência"), reescreva com o achado concreto.
- **Cita a origem quando afirma um fato:** o momento (`M16`), a evidência ou o conceito de UX.
- **Não usa jargão sem tradução:** códigos como `EVAL`, `BACKEND` ou `E07` ficam nos campos estruturados, não no texto corrido.
- **Separa fato de hipótese:** o que o código comprova é afirmado; o que é inferido aparece como inferência ("provavelmente", "tende a").

### 9. Gerar o artefato

**No modo workflow**, pule este passo: grave `docs/ux/data/04-emocoes.json` no envelope comum e devolva ao orquestrador a manchete, os 3 momentos críticos e as suposições em aberto.

**Sozinha:**

O mapa tem **uma única fonte da verdade**, um arquivo JSON, e dois formatos gerados a partir dele: o `.md` (versionável, lido pelas etapas seguintes) e o `.html` (relatório visual para apresentar e navegar). Nunca edite o `.md` ou o `.html` à mão: edite o JSON e gere de novo.

1. Leia `references/data-format.md` e use `assets/example.data.json` como modelo de estrutura.
2. Escreva `docs/ux/mapa-de-emocoes.data.json`. Havendo mais de um mapa, use `docs/ux/mapa-de-emocoes-<persona>-<cenario>.data.json`.
3. Gere os dois arquivos:

   ```bash
   node <pasta-da-skill>/scripts/render.mjs docs/ux/mapa-de-emocoes.data.json
   ```

   O script valida o JSON (IDs duplicados, evidências e implicações inexistentes, confiança `E` sem evidência, momento crítico sem implicação), calcula prioridades e contagens, e grava `mapa-de-emocoes.md` e `mapa-de-emocoes.html` ao lado do JSON.
4. Se o script apontar **erros**, corrija o JSON e rode de novo. **Avisos** (por exemplo, momento crítico sem implicação) indicam lacunas do mapa: resolva ou justifique no resumo final.

Se não houver Node 18+ disponível, escreva o `.md` à mão seguindo as seções de `references/data-format.md`, e gere o `.html` copiando `assets/report-template.html` e trocando `__EMOTIONAL_MAP_DATA__` pelo JSON (com as prioridades `score` e as contagens `stats` já calculadas) e `__EMOTIONAL_MAP_TITLE__` pelo título.

### 10. Checar a qualidade e fechar

Antes de concluir, confira:

- [ ] Todo momento tem emoção específica, causa, intensidade e confiança.
- [ ] Toda confiança `E` aponta para uma evidência com `arquivo:linha`, e toda `O` para uma fonte real.
- [ ] Nenhuma citação inventada.
- [ ] Picos, fins, momentos de verdade e zonas de abandono estão marcados.
- [ ] Todo momento crítico tem ao menos uma implicação com camada e destino.
- [ ] A matriz de estados cobre as telas do cenário.
- [ ] As suposições `A` estão no backlog de validação.
- [ ] A seção Handoff está preenchida para as etapas seguintes.
- [ ] Os momentos-chave e as 5 implicações principais têm a narrativa completa, e o script não aponta avisos sobre ela.

Encerre com um resumo curto para o usuário: os 3 achados principais, o número de suposições em aberto e os caminhos do `.md` e do `.html`.

**Validação humana.** Com o usuário presente, pare e peça a revisão antes de o workflow seguir. Sem ninguém acompanhando (orquestrador ou execução agendada), não pare: deixe o Status como "Rascunho, aguardando validação humana" e siga. As etapas seguintes devem tratar um mapa em rascunho como hipótese.

## Lugar no workflow

```
00-inventario ─┐
01-objetos ────┤
02-perfis ─────┼─► 04-emocoes ─► 06-fluxos
03-jornada ────┘       │       └► 07-telas
 código (evidências) ──┘       └► backlog de backend
```

As fases 06 e 07 devem ler a seção **Handoff**: cada implicação `FLOW` vira um ramo ou passo no fluxo, e cada `STRUCT` ou `STATE` vira um requisito da tela correspondente.

## Anti-padrões

- Curva que sobe e desce sem causa nem evidência.
- Emoções genéricas ("feliz", "satisfeito", "insatisfeito").
- Marcar tudo como `E` sem `arquivo:linha`, ou tratar `E` como se a emoção tivesse sido observada.
- Misturar personas ou cenários no mesmo mapa.
- Parar no diagnóstico, sem implicações.
- Mapear o repositório inteiro em vez do cenário.
- Prescrever solução visual nesta etapa.
