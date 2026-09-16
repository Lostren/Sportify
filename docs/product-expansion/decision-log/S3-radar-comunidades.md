# Decision Log — S3 · Radar de comunidades invisíveis e aliança com o WhatsApp

Uma entrada por rodada, a mais recente no topo. O log existe para responder a pergunta
que sempre volta três meses depois: *por que decidimos assim, e o que a gente sabia na
hora?*

Não edite entradas antigas. Uma decisão revertida vira entrada nova que aponta para a
anterior — o valor do log está justamente em mostrar as viradas.

---

## 2026-09-15 — rodada 2 · `proposal-evidence` (parcial, antes do evento)

**Placar**: 9/35 → 9/35 · Rascunho → Rascunho
(material em [`rounds/E1-evento/`](../rounds/E1-evento/); a rodada fecha depois do
evento, issue #33)

**O que mudou**
- Nada no texto da proposta.

**O que aprendemos**
- **"Invisível" depende da modalidade.** Com quatro consultas por modalidade, va'a,
  futevôlei e beach tennis renderam 27 achados, zero informais gratuitos: escolas,
  arenas e seis parceiros do Wellhub. Informal só apareceu em calistenia e skate. Nas
  modalidades de praia mais citadas pela proposta, o Sportify listaria negócio que o
  Google e o Wellhub já listam. Fonte: [`busca-grupos.md`](../rounds/E1-evento/busca-grupos.md) §3–4.
- **O grupo informal detalhado não tem líder.** O Calistenia Beach, estudado num TCC do
  CEFD/UFES, é "sem relação institucionalizada", usa um grupo de mensagens de 95 pessoas
  para combinar o treino e recebe novatos que passam na praia. É evidência contra a S3-e
  (todo grupo tem um responsável que aprova entradas). Fonte: `busca-grupos.md` §4.
- **Dois de três grupos informais mapeados morreram antes de 2023.** Fonte: mesma.
- **Fora da orla de Vitória e Vila Velha, o que se acha é equipamento público e programa
  de prefeitura, não grupo.** Serra e Cariacica somam 11 dos 46 achados. Fonte:
  `busca-grupos.md` §3.

**Premissas ainda abertas**
- S3-a · ser invisível é falta, não escolha · letalidade: alta · próximo teste: contato
  com os quatro grupos priorizados antes do evento e conversa com líderes no estande
- S3-e · todo grupo tem um líder identificável · letalidade: média-alta · próximo teste:
  registrar "sem responsável" no contato, separado de "não respondeu"
- S3-d · o filtro de entrada agrega algo ao WhatsApp · letalidade: média · próximo teste:
  conferir as configurações de grupo do WhatsApp (uma tarde; ainda não feito)

**Decisão desta rodada**
- [ ] Seguir  [x] Corrigir  [ ] Parar
- Motivo, em uma frase: a busca sugere que o fosso real, se existir, está nas modalidades
  de rua (calistenia, skate), não nas de praia que a proposta põe na vitrine — e ainda
  falta ouvir um único responsável por grupo.

**O que mudaria esta decisão**
- O contato pré-evento achar grupos informais de praia com responsável que responde e
  quer novatos: "invisível" volta a valer para as modalidades de praia.
- Nenhum dos grupos contatados ter responsável: o "Solicitar Entrada" com aprovação do
  líder perde o objeto, e a S3 encolhe para vitrine de local e horário.

---

## 2026-09-15 — rodada 1 · `proposal-attack`

**Placar**: 9/35 → 9/35 · Rascunho → Rascunho
(linha de base em [`inventory.md`](../inventory.md) §5; ataque em
[`rounds/S3-radar-comunidades/attack-01.md`](../rounds/S3-radar-comunidades/attack-01.md))

**O que mudou**
- Nada no texto da proposta. A rodada foi de diagnóstico.

**O que aprendemos**
- A S3 tem dois lados, e só o do novato é descrito com uma dor. O grupo aparece pela falta
  da solução ("sem site próprio e sem verba de marketing") e nenhum líder é citado.
  Fonte: 02 §3; 01 §3.
- Os exemplos de "comunidades invisíveis" são os pontos mais movimentados da orla
  (Camburi, Curva da Jurema, Praia da Costa, Parque Moscoso). Fonte: 01 §3.
- "Solicitar Entrada" não tem fluxo em nenhuma das três versões: não se sabe onde fica o
  link, como o líder é avisado nem como o novato entra. Fonte: 01 §3, 02 §3, 03 §2.
- Sala de Troféus e chave de vantagens prometem marcadores ("2 anos ininterruptos",
  "atividade no app") sem fonte de dado, e a Big View v2 os retira sem registro. Fonte:
  01 §3, 02 §3, 03 §2.
- Três dúvidas de mecânica ficaram como perguntas verificáveis, não premissas: se o
  WhatsApp já permite ao admin aprovar entradas por link, e se existe interface para
  intermediar entrada em grupos comuns. Fonte: ataque, ataque 2.

**Premissas ainda abertas**
- S3-a · líderes querem novatos, e "invisível" não é escolha · letalidade: alta ·
  próximo teste: busca por Instagram e Google em cinco modalidades (uma tarde) e 6 a 8
  conversas com líderes (uma semana)
- S3-c e S3-d · existe um fluxo de entrada que agrega ao WhatsApp · letalidade: média ·
  próximo teste: conferir a aprovação nativa do WhatsApp e escrever o fluxo em três
  variantes (uma tarde)
- S3-b · os marcadores de reputação e atividade têm fonte · letalidade: média-alta ·
  próximo teste: mapear o evento de origem de cada marcador (uma tarde)
- S3-e, S3-g e S3-h · propriedade da página, exposição e LGPD, partida a frio ·
  letalidade: média a alta · assumidas; pedem regra escrita antes do primeiro grupo

**Decisão desta rodada**
- [ ] Seguir  [x] Corrigir  [ ] Parar
- Motivo, em uma frase: a aliança com o WhatsApp é a parte mais bem posicionada da
  expansão, mas o lado da oferta nunca foi ouvido e o recurso central não tem mecânica,
  então vai para `proposal-evidence` antes de qualquer página de grupo existir.

**O que mudaria esta decisão**
- As conversas mostrarem que a maioria dos líderes não quer novatos, ou já os recebe
  bem por indicação e Instagram (S3-a falsa): a decisão vira reduzir a S3 a um radar de
  locais públicos e tirar grupos da v1.
- O WhatsApp oferecer aprovação nativa e não houver fluxo sem telefone de terceiro nem
  hábito novo do líder: a decisão vira trocar "Solicitar Entrada" por vitrine com regras
  e link direto, e cortar a promessa de blindagem contra spam.
- Nenhum marcador da Sala de Troféus ter fonte que não seja autodeclaração: a decisão vira
  cortar Sala de Troféus e chave de vantagens, e com elas os pisos e o selo da S7.

---
