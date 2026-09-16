# X1 — Atrito 1 para quem acha que não gosta de exercício · expansão, rodada 1

`proposal-expand` · rubrica v1 · 15 de setembro de 2026

**De onde vem.** A X1 não está nos documentos de expansão. Ela nasce do que a rodada de
evidência achou: o único motivo grande para não praticar esporte que conversa com a tese
é "não gostarem ou não quererem" — 35% no Brasil, 42,7% entre 18 e 24 anos (PNAD 2015,
[`origem-80.md`](../E1-evento/origem-80.md) §2–3). E é exatamente assim que o brief
descreve o atrito 1: a pessoa "testa o que os outros fazem, não se identifica e conclui
que 'não gosta de exercício'" (`product-brief.md` §1).

**O ponto de partida é o produto atual, não uma proposta escrita.** Quiz de dez perguntas
em seis eixos, resultado com três destaques mais cinco (`resultado.tsx`, `DESTAQUES = 3`)
e ficha do esporte com "Como é na prática" e "Como começar". Esta rodada pergunta se esse
é o melhor jeito de resolver o problema, e o que mais existe.

---

## 1. O problema, sem a solução

> Adultos de 18 a 35 anos da Grande Vitória que experimentaram o que os outros fazem —
> academia, corrida —, não se identificaram e **concluíram que não gostam de exercício**.
> Por isso **não tentam uma segunda atividade**, e o "não gosto" vira identidade.

**O que precisa acontecer para o problema estar resolvido:** a pessoa **experimenta uma
atividade diferente** e **quer repetir**. Descobrir o nome de um esporte não basta.

Dois fatos restringem qualquer solução:
- **Gostar só se verifica experimentando.** Nenhuma previsão, por melhor que seja,
  confirma que a pessoa gosta. Uma solução que só melhora o palpite resolve metade do
  problema.
- **O quiz atual pressupõe exercício.** As perguntas tratam de "treino", "esforço" e
  "se exercitar", e quem se declara não-praticante recebe esse vocabulário logo na
  primeira tela. Nenhuma pergunta usa o que a pessoa já tentou. O tempo aparece só como
  duração da sessão, e o tempo é o motivo número um (51,6% entre 25 e 39 anos).

**Como poderíamos...**
1. ...usar o que a pessoa já odiou como informação, e não como veredito?
2. ...baixar o custo de testar a segunda e a terceira atividade — em tempo, vergonha e dinheiro?
3. ...falar com quem não se vê como "alguém que faz exercício"?
4. ...saber depois se a recomendação funcionou, para a próxima ser melhor?

## 2. Alternativas, sem julgar

Cada uma resolve o mesmo problema. As letras SCAMPER indicam de onde veio a ideia: S
substituir, C combinar, A adaptar, M modificar, P usar para outro fim, E eliminar, R
reverter.

| # | Alternativa | O que é | Origem |
| --- | --- | --- | --- |
| **0** | **Não fazer nada** *(obrigatória)* | Mantém o quiz e a ficha como estão. O esforço vai para o que o backlog já tem: medir o funil (item 5), acessibilidade, rascunho do quiz | Âncora |
| **A** | **Mapa de trocas** *(10x mais barata, obrigatória)* | Uma página editorial, sem personalização: "largou a academia porque é repetitivo? Experimente X. Porque é sozinho? Y. Porque é caro? Z." Vinte esportes descritos a partir do motivo de abandono. Cabe num cartaz do estande | E — elimina o quiz |
| **B** | **O quiz responde ao tempo** | Novas perguntas sobre **quando** a pessoa tem tempo na semana e **quanto se desloca**, como filtro rígido, ao lado do mar e do orçamento | M — modifica os filtros |
| **C** | **Anti-match** | O quiz começa pelo passado: "o que você já tentou e por que largou?". O abandono vira contribuição negativa nos eixos, e o resultado explica por que a sugestão é diferente do que não deu certo. Motivo de saúde fica de fora (brief §5) | R — reverte o ponto de partida |
| **D** | **Trilha de experimentação** | O resultado deixa de ser um veredito e vira **até três primeiras experiências diferentes**, cada uma no formato mais barato disponível para aquele esporte (espaço público, aula experimental, aluguel por hora), com "foi? gostou? repetiria?" depois de cada uma. O produto **indica**; a pessoa vai sozinha. Nada é agendado | C — combina resultado, ficha e o "onde" |
| **E** | **Ficha que simula a primeira aula** | A ficha vira o relato da primeira vez: o que acontece nos primeiros vinte minutos, o que levar, como é ser o pior da turma, quanto custa o primeiro mês de verdade. Depoimento de iniciante real quando houver | M — magnifica a ficha |
| **F** | **Recomendação que aprende com o resultado** | Depois do match, a pergunta "foi? voltou?" alimenta a calibração dos vetores por perfil. O fosso passa a ser o dado de **qual atividade faz qual perfil continuar** | P — usa o feedback para outro fim |
| **G** | **Conversa de dez minutos com um humano** | Em vez do algoritmo, uma conversa online com um estudante de Educação Física, que ouve o histórico e indica duas atividades. Sem sessão presencial | S — substitui o algoritmo |
| **H** | **Perguntar sobre a vida, não sobre exercício** | O quiz não fala em treino: pergunta o que a pessoa gosta de fazer no tempo livre (jogos, música, natureza, competir, conversar) e mapeia isso nos mesmos seis eixos. O resultado fala em "atividade", não em "exercício" | A — adapta a linguagem ao público |
| **I** | **Primeiro mês orquestrado** *(10x mais ambiciosa, obrigatória)* | O Sportify conduz o primeiro mês: match, três aulas experimentais reservadas com parceiros, companhia (amigo ou monitor), check-in semanal e re-match automático se a pessoa não gostar, com a promessa "em trinta dias a gente descobre o seu" | Âncora |

**Onde a proposta original se situa.** O produto atual fica entre a **0** e a **E**: prevê
bem, com testes que garantem que todo esporte é alcançável, mas para no palpite. A **I**
mostra o outro extremo — resolve o problema inteiro e exige agenda, parceiros e operação.
A distância entre as duas é o "experimentar", e é aí que as alternativas do meio se
diferenciam.

## 3. O critério, fixado antes de comparar

Dois critérios eliminam. Os outros três ordenam, **nesta ordem**: só se passa ao seguinte
em caso de empate.

| # | Critério | Tipo | Por que este e nesta posição |
| --- | --- | --- | --- |
| **K1** | **Resolve o problema do §1?** *Sim* = ajuda a descobrir **e** a experimentar · *parcial* = só uma das duas · *não* = nenhuma | Elimina *não*; ordena *sim* acima de *parcial* | É a definição de resolvido do §1 |
| **K2** | **Cabe no escopo negativo do brief** (§5: não é marketplace, não agenda, não é rede social, não dá conselho médico), ou depende de uma pergunta ainda sem resposta? | Elimina | O brief declara esse escopo vinculante, e desfazê-lo pede decisão própria, não carona |
| **K3** | **Gera dado de comportamento** (foi, voltou) que valida a própria aposta? | Ordena | D2 está em 0 ou 1 em todas as apostas. A escolhida tem de produzir evidência, não só consumi-la |
| **K4** | **Custo até o primeiro sinal** com o time atual | Ordena | A referência é 37 dias para a v1. Importa, mas vem depois de aprender |
| **K5** | **Reversibilidade** — o que fica preso: dado, promessa a terceiro, modelo | Ordena | Desempata entre opções equivalentes |

## 4. A comparação

| # | K1 | K2 | K3 | K4 | K5 | Resultado |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | parcial — descobre, não leva a experimentar | ok | não — o funil nem é medido | nenhum | total | Fica como âncora; perde para qualquer *parcial* com dado |
| A | parcial — reenquadra o "não gosto", sem levar a experimentar | ok | não — mede leitura | dias | total | Cai na ordenação. **Serve de sonda barata no estande** (§6) |
| B | parcial — melhora a descoberta para quem tem pouco tempo; não toca no "não gosto" | ok | não | médio — perguntas, filtro, `algo_version` | alta | Cai em K3 |
| C | parcial — descobre melhor; não leva a experimentar | ok, se excluir motivo de saúde | parcial — gera dado declarado sobre abandono passado, em escala | médio | alta | **3º lugar** |
| **D** | **sim** | ok **na variante sem agendamento** | **sim** — foi, gostou e repetiria, por experiência | alto — depende do "onde" mais barato por esporte e de um canal de volta | média | **1º lugar** |
| E | parcial — reduz o medo de experimentar; não melhora a descoberta | ok | não | médio — 20 fichas editoriais | total | Cai em K3 |
| F | parcial — melhora a descoberta dos próximos, não a desta pessoa | ok, com consentimento | sim, máximo | médio | média — dado de comportamento pessoal | **2º lugar** |
| G | sim | **pendente** — orientação por estudante depende da resposta da coordenação de estágio (S5, ataque 1) | parcial | baixo no piloto, não escala | média | Cai em K2 até a S5 ter resposta |
| H | parcial — fala com quem não se vê fazendo exercício; não leva a experimentar | ok | não | alto — refaz as dez perguntas e a calibração | alta | Cai em K3 |
| I | sim | **viola** — agenda aula e intermedeia parceiro (brief §5) | sim | altíssimo | baixa — contratos e promessa de resultado | Cai em K2 |

**Por que cada uma caiu, em uma linha**
- **0** — não produz nenhum dado, e o problema do §1 segue sem ninguém saber se existe.
- **A** — é conteúdo, não mecanismo; vira instrumento de teste, não produto.
- **B** — ataca o motivo número um da PNAD, mas não o problema desta rodada; merece rodada própria.
- **C** — perde para F só em K3, porque dado declarado sobre o passado vale menos que comportamento depois da recomendação.
- **E** — é a melhor opção de custo total, e não gera dado nenhum.
- **F** — gera o melhor dado, mas não ajuda a pessoa que está na tela agora.
- **G** — depende de uma resposta institucional que ainda não existe.
- **H** — a mudança mais cara do grupo, sem gerar dado.
- **I** — exige desfazer o escopo negativo inteiro de uma vez.

## 5. A escolhida: D — trilha de experimentação

**Por que ganha.** É a única que resolve as duas metades do problema dentro do escopo, e
produz, a cada uso, o dado que a F queria ter. **A D contém o núcleo da F**: toda
experiência indicada termina em "foi? gostou? repetiria?". Ela também é a leitura mais
fiel do princípio 2 do brief — "nunca há um único resultado 'correto' trancado" — e o
produto já mostra três destaques.

**Escopo**
- O resultado apresenta os três destaques como **três experiências a fazer**, não como
  um ranking a aceitar.
- Cada destaque traz **uma** primeira experiência concreta, no formato mais barato
  disponível para aquele esporte e cidade, **só se ela estiver confirmada**.
- Depois de cada experiência: "foi? gostou? repetiria?". O canal é decidido à parte (ver
  riscos).

**Não-escopo**
- Não agenda, não reserva e não cobra nada (brief §5).
- Não mostra experiência sem local e horário confirmados; nesse caso, a ficha diz como
  começar, como hoje.
- Não substitui o quiz: o quiz continua ordenando.
- Não inclui streak, diário, pontos nem qualquer gamificação.
- Não pergunta saúde nem lesão.

**Métrica de resultado.** De quem recebe a trilha: quantos fazem **ao menos uma
experiência em 14 dias**, e quantos **repetem alguma em 30 dias**. Linha de base:
nenhuma, porque o funil não é medido (backlog item 5). **Contrabalanço:** a proporção de
👎 no resultado não pode subir. Uma trilha que empurra três esportes ruins sobe a
métrica de ida e destrói a confiança.

**Os quatro riscos, com o mais letal primeiro**
1. **Valor — o mais letal.** Se ir a *uma* experiência já é difícil (T0, S-a), pedir três
   pode piorar. É exatamente o que o concierge do evento mede, e dá para medir a variante
   D com uma mudança de uma linha no formulário (§6).
2. **Viabilidade técnica.** Precisa de "primeira experiência mais barata" por esporte e
   cidade, e a busca achou pouca opção gratuita de adulto com horário publicado
   ([`busca-grupos.md`](../E1-evento/busca-grupos.md) §4). Equipamento público e programa
   de prefeitura perecem menos que grupo informal.
3. **Usabilidade.** O "foi?" não tem canal: a web não tem push, o e-mail tem limite de
   2 por hora sem domínio, e o quiz exige conta (S2, ataque 2). Sem canal, a D perde a
   metade da F que carrega.
4. **Viabilidade de negócio.** Indicar aula experimental paga sem acordo com o local é
   permitido pelo brief, mas encosta na S8. O acompanhamento pede consentimento pela LGPD.

**Apetite — proposta a confirmar, não decisão.** Até **duas semanas de trabalho depois do
evento** para a versão mínima: os três destaques como trilha, uma primeira experiência
confirmada por esporte só em Vitória e Vila Velha, e o "foi?" feito à mão. Se não houver
sinal em 30 dias, volta-se à alternativa **0** sem perda. **Reversibilidade:** alta. Nada
fica preso além de uma lista curada que também serve à ficha atual.

## 6. O teste mais barato, antes de construir

**No evento, sem código.** O concierge da #33 entrega hoje *uma* opção. Uma variante
entrega a metade das pessoas **três primeiras experiências diferentes**, e registra qual
das duas cada uma recebeu. No dia 14, comparar os dois grupos: comparecimento e "repetiria".

É uma mudança de formulário, não de produto, e responde ao risco 1 antes de qualquer
linha de código. Com umas 20 pessoas, dez em cada lado, é sinal, não medida. **O
material do estande não foi alterado**: incluir a variante é decisão do time.

A alternativa **A** (mapa de trocas) pode ir ao estande como cartaz, contando quantas
pessoas param para ler e quantas depois fazem o quiz.

## 7. Placar

| Dimensão | Nota | Evidência / lacuna |
|---|---|---|
| D1 Clareza do problema | 3 | Segmento, gatilho ("testou o que os outros fazem") e magnitude nacional (PNAD); falta magnitude local, e "não gostar = atrito 1" é hipótese |
| D2 Força da evidência | 1 | Degrau 1 — só a PNAD, externa e de 2015; nenhum dado do próprio produto ainda |
| D3 Resultado e métrica | 2 | Métrica de resultado e contrabalanço nomeados, sem linha de base (funil não medido) |
| D4 Cobertura de risco | 3 | Os quatro percorridos para a escolhida, o mais letal nomeado e com teste barato no evento; sem ataque próprio |
| D5 Espaço de solução | 4 | Dez alternativas distintas, as três obrigatórias, critério fixado antes da comparação e motivo de queda para cada uma |
| D6 Escopo e decidibilidade | 3 | Escopo e não-escopo nomeados; faltam critérios de aceitação verificáveis |
| D7 Custo e apetite | 2 | Apetite como teto e reversibilidade estão escritos, mas são proposta, não decisão do time |
| **Total** | **18/35** | **Rascunho** |

É a primeira aposta que passa de 9 pontos, e quase tudo que subiu foi D5. **Ninguém pode
ler o 18 como "melhor ideia que a T0"**: a T0 foi escorada como documento dos outros e a
X1 foi escrita já sabendo o que a rubrica pede.

## O menor movimento

Incluir no concierge do evento a variante de três experiências para metade das pessoas.
Isso testa a escolhida antes de construí-la e mede, de graça, se o problema do §1 existe.
