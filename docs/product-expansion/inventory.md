# Expansão do Sportify — inventário das propostas

Os três PDFs desta pasta não são três propostas. São três versões da mesma estratégia,
com pelo menos dezesseis apostas dentro. Este documento as separa, mostra onde as versões
discordam entre si e com o que já existe no repositório, e dá a cada aposta uma nota de
partida na rubrica do `proposal-validator`.

**Régua.** Rubrica v1 do plugin `proposal-validator` 0.1.0 (`shared/rubric.md`). Placares
feitos com outra versão da rubrica não se comparam com estes.

**Regra de pontuação adotada.** A nota é dada ao texto dos documentos, como a rubrica
manda: se não está escrito, não conta. O que o repositório sabe e os documentos não citam
fica listado à parte, no §4 — é o material mais barato para subir as notas, mas não sobe
nada enquanto não estiver no documento.

Atualizado em 15 de setembro de 2026.

---

## 1. As três versões

| # | Documento | Transcrição | O que traz de próprio |
| --- | --- | --- | --- |
| 1 | Documento Estratégico Master (9 p.) | [`source/01-documento-estrategico.md`](./source/01-documento-estrategico.md) | O mais amplo. Roadmap em quatro fases, matriz de riscos com impacto, roteiro do evento com captação de parceiros e o número "80%" |
| 2 | Especificação Consolidada (5 p.) | [`source/02-especificacao-consolidada.md`](./source/02-especificacao-consolidada.md) | O **Loop Pós-Quiz** como "Decisão de Produto", o combo de gamificação "aprovado", o piso de 5 membros com locais nomeados |
| 3 | Big View v2 (2 p.) | [`source/03-big-view-v2.md`](./source/03-big-view-v2.md) | Os **Monitores Universitários**, a escada de equipamentos, um roadmap que puxa quase tudo para a v1 e uma demo "daqui a 1-2 semanas" |

**A ordem é inferência, não fato.** A 3 se chama "v2" e acrescenta o que as outras não
têm. A 2 se chama "consolidada" e fala em decisão tomada e combo aprovado, o que sugere
que veio depois de uma discussão da 1. Nenhum dos três tem data. O "(2)" no nome do
arquivo da 1 parece sufixo de download duplicado, não número de versão.

**A Big View v2 é a canônica** nesta validação: é a mais recente e a única com roadmap
fechado por fase. Quando uma aposta só existe nas versões anteriores, a nota usa o texto
de onde ela existe.

## 2. Onde as versões discordam

Não é detalhe de redação: em cinco linhas desta tabela, a mesma aposta muda de fase ou
de propósito. Um leitor não consegue aprovar um escopo sem antes escolher uma versão.

| Aposta | 1 · Estratégico | 2 · Especificação | 3 · Big View v2 |
| --- | --- | --- | --- |
| Radar de locais | v2 ("Mapa Explore") | sem fase | **v1**, ~12 picos reais |
| Grupos anfitriões | v3 ("Hub") | sem fase | **v1** |
| Buddy System | v3 | "recurso demonstrativo no protótipo para evidenciar à banca" | **v1**, e listado como moat |
| Selo de local verificado | v2, cobrado | cobrado, sem fase | **v1** como demo, v2 cobrado |
| Monitores universitários | — | — | v1 piloto, v2 estágio formal |
| Loop Pós-Quiz | — | "Decisão de Produto" | **— (sumiu)** |
| Microclima | lente, sem fase | "gatilho diário" e mitigação do quiz descartável | v4 |
| Atléticas universitárias | camada de monetização | item 5 da monetização | v4 |
| Sala de Troféus | "70 novatos acolhidos" | "50 novatos acolhidos" | — |
| Chave de vantagens comerciais | sim | sim | — (só os pisos, na v3) |
| Tags de estilo de vida, editais | lentes | lentes | — |
| API B2B de dados | postergada, reativa na v4 | postergada para a v4 | — |
| Esportes de cauda longa citados | 11 (com Ultimate Frisbee) | 10 | 6 |
| Duração do quiz | 3 min (fluxo), 2 min (estande) | — | 2 min |

## 3. As apostas

Cada linha é uma aposta que se sustenta sozinha — pode ser aprovada, adiada ou cortada
sem derrubar as outras. A tese guarda-chuva é a exceção: se ela cair, as outras caem
junto, e por isso é atacada primeiro.

| ID | Aposta | Fase na v2 | Onde está |
| --- | --- | --- | --- |
| **T0** | **Tese guarda-chuva** — três atritos pré-treino; o quiz é aquisição, a camada hiperlocal é o produto e o fosso | — | 1 §1 · 2 §1 · 3 §1–2 |
| S0 | Escopo da v1 como protótipo de evento | v1 | 3 §3 v1 e §4 · 1 §9 |
| S1 | Web-first e dupla entrada (zero login, Porta 2 por busca) | v1 | 1 §2 · 2 §2 · 3 §3 v1 |
| **S2** | **Loop Pós-Quiz** — painel de ação imediata e microcompromisso de 7 dias | — | 2 §1 |
| **S3** | **Radar de comunidades invisíveis e aliança com o WhatsApp** — vitrine, solicitar entrada, sala de troféus | v1 → v2 | 1 §3 · 2 §3 · 3 §2 e §3 |
| S4 | Buddy System ("Chamar Dupla") | v1 | 1 §4.1 · 2 §4.1 · 3 §2 |
| **S5** | **Monitores universitários de Educação Física** | v1 → v2 | 3 §1–4 |
| S6 | Gamificação individual — diário de sensações, streak sem culpa, mural | v3 | 1 §4.2 · 2 §4.2 · 3 §3 v3 |
| S7 | Gamificação coletiva — pisos inclusivos, selo anfitrião, chave de vantagens | v3 | 1 §4.3 · 2 §4.3 · 3 §3 v3 |
| **S8** | **Micro-SaaS B2B para arenas e CPA em aulas experimentais** | v1 demo → v2 | 1 §5 · 2 §5 · 3 §3 v2 |
| S9 | Escada de equipamentos — aluguel por hora, kit do iniciante, afiliados | v2 | 1 §5 · 2 §5 · 3 §2 |
| S10 | Parcerias de saúde — nutricionistas, fisioterapeutas, totens | v3 | 1 §5 · 2 §5 · 3 §3 v3 |
| S11 | Atléticas universitárias como polos a CAC zero | v4 | 1 §5 · 2 §5 · 3 §3 v4 |
| S12 | Microclima urbano | v4 | 1 §6 · 2 §6.1 · 3 §3 v4 |
| S13 | Tags de estilo de vida (anti-solidão) | — | 1 §6 · 2 §6.2 |
| S14 | Editais e financiamento público | — | 1 §6 · 2 §6.3 |
| S15 | Escala regional — expansão estadual, calendário de eventos, API de dados | v4 | 1 §6, §8 · 2 §6.4 · 3 §3 v4 |

Em negrito, as cinco que passam por `proposal-attack` nesta rodada (§6).

## 4. O que o repositório sabe e os documentos não citam

Nada aqui entra nas notas do §5. Está listado porque cada item é, ao mesmo tempo, uma
contradição a resolver e evidência pronta para ser posta no documento.

**O produto já existe, e não é o que a v1 da Big View descreve.** A v1 fechou em 9 de
setembro de 2026 ([`status.md`](../status.md) §1): auth, quiz em seis eixos, resultado,
detalhe do esporte, perfil e o feedback 👍/🤔/👎. Não há locais, grupos, WhatsApp,
monitores nem selo. A "v1" da Big View cobre o que o [`product-brief.md`](../product-brief.md)
§9 chama de v1, v2 e v3.

**O quiz exige login.** `/quiz` e `/resultado` são rotas privadas ([`status.md`](../status.md)
§2). A Big View promete "Zero login para o Quiz" e a demo do evento depende disso. A troca
já é pergunta aberta no brief §11 e a primeira do [`backlog.md`](../backlog.md).

**O escopo negativo do brief é declarado vinculante, e quatro apostas o tensionam.** O
brief §5 diz que o Sportify "não é rede social" (sem perfil público), "não é marketplace"
(não vende aulas, não agenda horário) e "não dá conselho médico", e o §10 trata o escopo
negativo como mitigação de risco alto.
- S8 cobra por aluno encaminhado a aula experimental; S4 oferece "1ª aula experimental em
  dupla".
- S3 e S6 criam reputação pública de grupo e depoimentos públicos de usuário.
- S10, na versão 1 §9, apresenta o Sportify "como ferramenta de triagem para indicação em
  consultórios".

Nenhum documento de expansão menciona o brief, então não dá para saber se a mudança é
intencional.

**A cauda longa não está no catálogo.** São 20 esportes em `src/features/sports/catalog/`.
Dos citados como cauda longa, existem beach tennis, skate e escalada. Não existem Va'a,
futevôlei, calistenia, patinação, slackline, remo, vela nem Ultimate Frisbee — e o
critério para entrar no catálogo é pergunta aberta (brief §11).

**O funil não é medido.** O 👍/🤔/👎 grava desde a Fase 3, mas conclusão, reconhecimento,
rejeição e exploração não são coletados ([`backlog.md`](../backlog.md) item 5). É o que
bloqueia evidência de degrau 2 para qualquer aposta que dependa do quiz.

**O chat do protótipo é evidência a favor da aliança com o WhatsApp.** O brief §9 registra
~2.100 linhas de chat servindo a "grupos majoritariamente fictícios". É degrau 2 para
"chat interno vira deserto" — e só para isso: não diz nada sobre grupos reais aceitarem o
Sportify como vitrine.

**A data do evento colide com uma pergunta aberta.** A Big View marca a demo para "daqui a
1-2 semanas", sem data. O backlog, de 12 de setembro, ainda pergunta se existe prazo de
banca e diz que, com prazo curto, a ordem das tarefas muda.

## 5. Placar de linha de base

Nota por dimensão, 0 a 5. D1 problema · D2 evidência · D3 métrica · D4 risco · D5 espaço
de solução · D6 escopo · D7 custo e apetite. Faixas: até 20 Rascunho, 21–27 Revisável, a
partir de 28 Pronta.

| ID | D1 | D2 | D3 | D4 | D5 | D6 | D7 | Total | Lacuna que mais pesa |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T0 | 2 | 1 | 0 | 2 | 1 | 2 | 1 | **9** | Nenhum número diz se a tese deu certo |
| S0 | 1 | 0 | 0 | 0 | 1 | 2 | 1 | **5** | "Validação da tese" sem dizer o que a validaria |
| S1 | 3 | 0 | 0 | 1 | 1 | 2 | 0 | **7** | A troca de zero login não é discutida |
| S2 | 2 | 0 | 0 | 1 | 1 | 3 | 0 | **7** | Some da versão canônica sem registro |
| S3 | 2 | 1 | 0 | 2 | 2 | 2 | 0 | **9** | "Centenas de grupos" sem fonte, e o grupo nunca é ouvido |
| S4 | 3 | 0 | 1 | 0 | 0 | 2 | 0 | **6** | "Maior gargalo de conversão" afirmado |
| S5 | 2 | 0 | 0 | 1 | 0 | 1 | 0 | **4** | Ninguém define o que é uma sessão de acolhimento |
| S6 | 1 | 1 | 0 | 1 | 1 | 3 | 0 | **7** | Problema do usuário não nomeado |
| S7 | 1 | 0 | 0 | 1 | 2 | 2 | 0 | **6** | Resolve um problema de ranking que não existe |
| S8 | 1 | 0 | 0 | 0 | 1 | 2 | 0 | **4** | O problema da arena nunca é enunciado |
| S9 | 2 | 0 | 0 | 1 | 2 | 2 | 0 | **7** | Sem dado de custo de entrada por esporte |
| S10 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | **1** | Não há problema, só canal |
| S11 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | **2** | "CAC zero" afirmado |
| S12 | 1 | 0 | 0 | 0 | 0 | 2 | 0 | **3** | O problema é da empresa (abrir o app), não do usuário |
| S13 | 2 | 0 | 0 | 0 | 0 | 1 | 0 | **3** | — |
| S14 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | **1** | É forma de financiamento, não aposta de produto |
| S15 | 0 | 0 | 0 | 0 | 2 | 1 | 0 | **3** | — |

**Tudo é Rascunho, e isso é esperado.** Documentos de visão não costumam trazer linha de
base nem apetite. O padrão importa mais que as notas: **D2, D3 e D7 ficam em 0 ou 1 em
todas as dezessete linhas.** Nenhuma aposta cita evidência de comportamento, nenhuma tem
métrica com ponto de partida e nenhuma diz quanto se aceita gastar antes de desistir.

### A evidência de cada nota

Só as notas acima de 1, e as de 0 ou 1 que não são óbvias. O resto é ausência pura.

**T0.** D1=2: os três atritos são uma categoria bem nomeada, com segmento geográfico, mas
sem frequência nem custo; o "80% das pessoas falham no início" (1 §9) não tem fonte. D2=1:
só analogia — Wellhub, Strava e Duolingo. D4=2: a matriz de riscos (1 §7) nomeia cinco,
mas cada mitigação é uma feature, não um teste. D5=1: a única alternativa real é o chat
interno, descartada por afirmação ("fadado ao fracasso"). D6=2: fases com escopo positivo,
nenhum não-escopo, e três roadmaps que discordam (§2). D7=1: só existe o prazo do evento.

**S1.** D1=3: as duas portas são cenas — "quero sair do sedentarismo, mas não sei o que
combina comigo" e "já tenho meu esporte, mas treino sozinho e sem grupo". Falta magnitude.

**S2.** D6=3: o escopo é concreto e verificável — dois picos e grupos com horários reais,
microcompromisso de um treino em sete dias. D1=2: o problema é enunciado como risco do
produto ("ser percebido como quiz descartável"), não como situação do usuário.

**S3.** D1=2: dois lados com problema — o novato que não acha o grupo e o grupo "sem site
próprio e sem verba de marketing" —, mas o do grupo é descrito como falta da solução, e
"centenas de grupos autônomos" não tem fonte. D4=2: fuga para o WhatsApp e desatualização
nomeadas; a mitigação da segunda é "envolvimento dos líderes", sem teste. D5=2: chat
interno contra aliança com WhatsApp, com um motivo ("cria um deserto"), mas sem critério
que o leitor possa refazer.

**S4.** D1=3: é a melhor cena dos três documentos — "o medo de ir à primeira aula
desacompanhado". Mas "é o maior gargalo de conversão" é afirmação. D3=1: "K-factor
positivo" é métrica nomeada sem base nem alvo, e mede viralidade, não o problema (ir
acompanhado). A versão 2 descreve o recurso como "demonstrativo… para evidenciar à banca".

**S5.** D1=2: dois problemas — o novato com vergonha e o formando sem "horas de voo" —,
nenhum dimensionado. D6=1: "sessões de acolhimento" não diz onde, quanto dura, quem
responde se algo der errado, nem se o monitor é pago.

**S6.** D6=3: três opções de toque, meta de 2x ou 3x na semana, check-in de 10 segundos.
D2=1: "inspirada no Duolingo".

**S7.** D5=2: ranking contra pisos, com motivo ("jogo de soma zero"). D6=2: piso de cinco
membros ativos e três praias nomeadas, mas "membro ativo" não é definido.

**S8.** D6=2: o que a arena recebe está listado (selo, galeria, horários, botão) e há
faixa de preço; a taxa do CPA não tem valor nem regra de atribuição. D1=1: o documento diz
o que a arena ganha, nunca o que dói nela hoje. D2=0: a faixa de R$ 59 a R$ 149 não tem
origem.

**S9.** D1=2: "barreira financeira para esportes de cauda longa" (1 §7) é problema real
nomeado. D5=2: a escada ordena duas opções por custo de teste para o usuário — há
critério, mas não há alternativa fora da escada.

**S15.** D5=2: a API de dados foi adiada com uma condição de retomada ("quando houver
volume suficiente"). É a única decisão de não fazer registrada nos três documentos, e a
condição ainda é vaga demais para alguém verificar.

## 6. O que vai para ataque, e por quê

O critério, nesta ordem: **quanto do resto depende dela · quão perto está de ser
construída · quão caro é voltar atrás.**

| Ordem | ID | Por que agora |
| --- | --- | --- |
| 1 | T0 | Se a tese cair, as outras dezesseis caem junto |
| 2 | S3 | É o fosso declarado, depende de dois lados aparecerem ao mesmo tempo e está na v1 |
| 3 | S8 | É toda a receita da v2, e é onde o escopo negativo do brief mais tensiona |
| 4 | S5 | É a aposta mais nova, envolve três partes (novato, estudante, universidade) e pede formalização de estágio |
| 5 | S2 | É a mais perto do código que já existe — e sumiu da versão canônica sem registro |

**Ficam só com a nota de partida:** S6, S7 e S9 a S15, por estarem na v3 ou na v4 ou por
não serem apostas de produto (S14). S1 e S4 são partes de T0 e S3 e entram nos ataques
delas.

**S0 fica fora da lista, mas com um alerta.** Se o evento de "1-2 semanas" for real, o
escopo da v1 é a decisão mais urgente de todas, e nenhuma das cinco acima a responde
diretamente. A data precisa ser confirmada antes de a Fase 3 começar.

## 7. Rodada 1 — ataque

Cada linha aponta para o ataque e para o log. O placar só muda quando a leitura do
ataque corrige uma nota da linha de base; o texto das propostas não mudou.

| ID | Placar | Os três ataques | Decisão | Próxima skill |
| --- | --- | --- | --- | --- |
| [T0](./rounds/T0-tese/attack-01.md) | 9 → 9 | Achar o grupo encerra o trabalho · ninguém mostrou que o atrito é de informação · o fosso é operação e não tem dono | Corrigir | `proposal-evidence` |
| [S3](./rounds/S3-radar-comunidades/attack-01.md) | 9 → 9 | O líder nunca foi ouvido e "invisível" pode ser escolha · "Solicitar Entrada" não tem mecânica · os troféus dependem de atividade que o Sportify não vê | Corrigir | `proposal-evidence` |
| [S8](./rounds/S8-b2b-arenas/attack-01.md) | 4 → **3** | O problema da arena nunca foi escrito · o CPA cobra por um evento que o Sportify não vê · quem paga está do lado sem fosso | Corrigir | `proposal-evidence` |
| [S5](./rounds/S5-monitores/attack-01.md) | 4 → 4 | Ninguém sabe se o estudante pode atender nem quem responde · o monitor lucra convertendo o novato · três partes precisam aparecer juntas | Corrigir | `proposal-evidence` |
| [S2](./rounds/S2-loop-pos-quiz/attack-01.md) | 7 → **6** | O painel promete um dado que ninguém produz · o compromisso do dia 0 não tem dia 7 · o painel amplifica o erro de calibração | Corrigir | `proposal-evidence` |

**O que a rodada mostrou, somando as cinco.**
- **Nenhuma aposta caiu por ter uma solução só.** Todas caíram por falta de evidência, e
  todas pedem `proposal-evidence`. Pela regra do §6, `proposal-expand` só entra depois
  que o risco de valor tiver sido testado, e ele não foi testado em nenhuma.
- **Os testes se sobrepõem.** O concierge da T0 serve à S2 e à S5. As conversas com
  líderes servem à T0 e à S3. A leitura agregada de `quiz_submissions` serve à S2 e à S8.
  O plano de evidência deve ser um só, não cinco.
- **Três promessas a terceiros no evento aparecem como irreversíveis** e pedem decisão
  antes da data: selo gratuito a arenas (S8), cadastro de monitores pioneiros (S5) e
  página de grupo sem consentimento do líder (S3).
- **Algumas notas caíram, nenhuma subiu.** S8 e S2 desceram em D6 porque o escopo que
  parecia concreto dependia de referências que o texto não dá.

### Depois da rodada 1

- **E1 · evidência para o evento** ([`rounds/E1-evento/`](./rounds/E1-evento/)). Origem do
  "80%", busca de grupos e material do estande. A rodada fecha depois do evento (#32, #33).
- **X1 · atrito 1 para quem acha que não gosta de exercício**
  ([`rounds/X1-atrito-1/expand-01.md`](./rounds/X1-atrito-1/expand-01.md)). É uma aposta
  nova, que não está nos documentos: nasce da PNAD, onde "não gostar" é o único motivo
  grande compatível com a tese. `proposal-expand` gerou dez alternativas, e a escolhida é
  a trilha de experimentação. Placar 18/35, Rascunho.

## 8. Onde fica cada coisa

```
docs/product-expansion/
  *.pdf                 os três originais, intocados
  source/               as transcrições
  inventory.md          este arquivo
  rounds/<id>-<slug>/   a saída de cada skill, uma por rodada
  decision-log/         um log por aposta, entradas imutáveis
```
