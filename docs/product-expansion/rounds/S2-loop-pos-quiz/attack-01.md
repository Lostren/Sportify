# S2 — Loop Pós-Quiz · ataque, rodada 1

`proposal-attack` · rubrica v1 · 15 de setembro de 2026

Alvo: a "Decisão de Produto" da tela de resultado (inventário §3, linha S2). Texto em
[`02`](../../source/02-especificacao-consolidada.md) §1, e a mitigação que ela assume em
02 §7. Ancorado no que a tela faz hoje: `src/features/quiz/components/resultado.tsx`,
`src/features/quiz/components/avaliacao.tsx` e `src/app/(publico)/esporte/[slug]/page.tsx`.

---

## Tese

> Acreditamos que **quem conclui o quiz** vai **marcar e cumprir um primeiro treino nos
> sete dias seguintes** porque **a tela de resultado entrega, no momento de maior
> intenção, dois lugares e grupos com horário real na semana e um compromisso leve**, e
> isso vai mover **[nenhum número declarado]**.

Dois achados antes dos ataques.

**A proposta mira uma percepção, não um comportamento.** O risco que ela diz mitigar é
"o Sportify ser percebido como um quiz descartável de internet" (02 §1). Nenhuma das três
versões diz como essa percepção seria medida, nem qual número o painel deveria mover. A
T0 mostrou que o risco letal é a pessoa não ir, não a pessoa não voltar (T0, ataques 1 e
2). Se for isso, metade desta aposta — a "Jornada de Hábitos" — protege contra o risco
errado.

**A aposta sumiu da versão canônica, e só pela metade.** Na Big View v2 não existe "Loop
Pós-Quiz" nem microcompromisso. Mas o roteiro da demo mantém a primeira metade: "o
visitante conclui o quiz, vê picos reais da orla e pode clicar em 'Chamar Dupla'" (03 §4).
Sem registro de decisão, não dá para saber se a Jornada de Hábitos foi cortada ou só
esquecida. O streak foi para a v3, e o compromisso de sete dias não aparece em fase
nenhuma.

## Premissas de sustentação

**Declaradas**
1. O risco a combater é o quiz ser percebido como descartável (02 §1).
2. Mostrar os dois picos públicos e os grupos anfitriões "mais próximos, com horários
   reais para a semana" transforma o resultado em ação (02 §1).
3. Um microcompromisso leve ("Topa experimentar 1 treino nos próximos 7 dias?") dá início
   a um ciclo de consistência pessoal (02 §1).
4. O painel, junto com o radar de microclima, mitiga o quiz descartável (02 §7).

**Silenciosas**
- **S2-a · O dado existe.** Há picos e grupos com horário confirmado nesta semana para o
  esporte recomendado, na região da pessoa. Quem produz esse dado é a S3. O modelo de
  dados previsto guarda `opening_hours` como texto vindo do OSM em `sport_locations`, e
  `groups` não tem horário nenhum (`data-model.md` §4–5).
- **S2-b · O produto sabe onde a pessoa está.** "Mais próximos" pede um ponto de
  referência. Hoje o cadastro guarda cidade. `profiles.neighborhood` existe e nada a
  escreve (`backlog.md` item 12). Com o "zero login" da Big View, nem a cidade.
- **S2-c · Existe um dia 7.** Alguém ou algo pergunta à pessoa, uma semana depois, se ela
  foi. O produto é web e não tem push. O único e-mail passa pelo limite de 2 por hora, e
  foi decidido não comprar domínio (`backlog.md`, "Decidido, não pendente"). O check-in
  que fecharia o ciclo, o Diário de Sensações, está na v3.
- **S2-d · O match merece virar ação.** O esporte do painel é bom o bastante para a pessoa
  sair de casa por ele. Os vetores são julgamento editorial ainda não calibrado
  (`product-brief.md` §7), e o 👍/🤔/👎 grava desde a Fase 3 sem que ninguém tenha lido o
  resultado.
- **S2-e · Existe "o" esporte.** O painel é de um esporte só. A tela atual mostra três
  destaques e mais cinco (`resultado.tsx`, `DESTAQUES = 3`), porque o princípio 2 do brief
  diz que "nunca há um único resultado 'correto' trancado".
- **S2-f · Dizer "topo" prediz ir.** Aceitar um compromisso que não custa nada é
  declaração, não comportamento, e a própria rubrica (D2) diz que um não vale o outro.

## Steelman

A tela de resultado é o momento de maior intenção do produto inteiro, e hoje ela termina
num beco. O último botão é "Refazer o quiz" (`resultado.tsx`). A página do esporte
responde "onde se pratica" com categorias genéricas — "Arenas de areia", "Clubes
esportivos" — e com a frase "Locais com endereço e mapa entram numa próxima versão"
(`esporte/[slug]/page.tsx`). A S2 é a menor mudança que liga o J1 ao J2 e ao J3 no único
instante em que isso importa, e metade dela já existe: a "Ficha de Desmistificação" é a
página do esporte, com "Como é na prática" e "Como começar". O argumento que a proposta
não percebeu que tinha: **o microcompromisso não é infraestrutura de hábito, é um
instrumento de medida.** Um "topo" no dia 0 e um "fui?" no dia 7 são exatamente o dado de
comparecimento que a T0 pede para validar a tese inteira (T0, "O menor movimento"). E a
ação imediata não depende de retenção para valer — serve ao guia de uso único do steelman
da T0. Visto assim, a S2 não é mais uma feature de engajamento. É o ponto de medição da
tese.

## Os três ataques que importam

1. **O painel promete um dado que ninguém produz** — "Os 2 picos públicos e grupos
   anfitriões mais próximos com horários reais para a semana" (02 §1) pede três coisas
   que não existem: locais curados, grupos com agenda semanal e um ponto de referência
   para "mais próximos" (S2-a, S2-b). As três vêm da S3 ou de dado que o produto hoje não
   coleta. Sem elas, o painel mostra vazio, mostra horário velho, ou volta ao que a página
   do esporte já recusa fazer por escrito: "Prometer aqui o que ainda não existe seria
   repetir os botões mortos do protótipo" (`esporte/[slug]/page.tsx`). · **Letalidade:
   alta** — a S2 deixa de ser uma aposta própria e vira a tela da S3; construída antes, é
   uma promessa vazia na tela de maior intenção. · **Verificação: uma tarde e depois dois
   dias.** (a) Uma tarde: contar em produção, só em agregado, quais esportes saem em
   primeiro nas `quiz_submissions` e de quais cidades são os perfis. É dado de degrau 2 que
   já existe. (b) Dois dias: para os esportes e cidades que concentram os resultados,
   tentar achar à mão dois locais e um grupo com horário confirmável na semana seguinte.
   **O que desarmaria:** para os pares que somam a maior parte dos resultados reais,
   existirem dois locais e ao menos um grupo com horário confirmado por contato direto.

2. **O compromisso do dia 0 não tem dia 7** — O "Topa experimentar 1 treino nos próximos 7
   dias?" começa um ciclo que nada fecha (S2-c). Não há push. O e-mail tem teto de 2 por
   hora e a decisão de não comprar domínio. Com o "zero login" da Big View não há sequer
   para quem perguntar. O check-in que diria se a pessoa foi está três fases à frente.
   Sobra um botão cujo único número possível é quantos clicaram "topo", que é declaração
   (S2-f). A "Jornada de Hábitos" vira decoração — e o que o steelman tinha de melhor, o
   instrumento de medida, se perde junto. · **Letalidade: alta** para a metade "Jornada";
   a "Ação Imediata" sobrevive sem ela. · **Verificação: uma tarde, de decisão, não de
   pesquisa.** Escrever qual canal leva a pergunta "foi?" até a pessoa no sétimo dia,
   dentro das decisões já tomadas (sem domínio, limite de e-mail, web sem push), e o que
   acontece com quem fez o quiz sem conta. **O que desarmaria:** existir um canal que
   alcance a pessoa no dia 7 sem desfazer nenhuma dessas decisões, e o S1 manter uma
   identidade para quem aceita o compromisso.

3. **Transformar o match em compromisso amplifica o erro de calibração** — Hoje, um
   resultado ruim custa a leitura de uma página e um 👎. Com o painel, custa uma ida: a
   pessoa recebe grupo, horário e um "topa?" para o esporte do topo (S2-d, S2-e). Se a
   calibração editorial dos vetores estiver errada para um perfil comum, o produto passa a
   mandar gente, com hora marcada, ao esporte errado. É o pior desfecho possível para o
   princípio "honestidade acima de encantamento" (brief §6). O dado que responde isso já
   está gravado e nunca foi lido. · **Letalidade: média** — não mata a aposta, mas decide
   se o painel pode ancorar num esporte só ou precisa oferecer os três destaques. ·
   **Verificação: uma tarde.** Ler em produção, em agregado, a distribuição do 👍/🤔/👎
   nas `quiz_submissions`, cruzada com o esporte em primeiro. Fixar o critério antes de
   olhar. **O que desarmaria:** 👎 raro e sem concentração num esporte ou perfil, com
   volume de respostas suficiente para a leitura valer alguma coisa.

## Assumido, não atacado

- **Horário errado na tela de maior intenção.** Se a pessoa for e o treino não acontecer,
  o dano é pior do que não ter mostrado nada. Só se mede rodando, e o mecanismo é o
  terceiro ataque da T0. Decisão sugerida: o painel mostra apenas horário confirmado
  dentro de uma janela declarada, e diz isso na tela, em vez de mostrar o que houver.
- **O esporte do topo pode não ser praticável nesta semana.** Surf, kitesurf e SUP
  dependem de mar e vento, e sete dias fixos não conversam com isso. Verificar exige dado
  de condição que só a S12 (v4) produziria. Decisão sugerida: o compromisso não fixa o
  esporte, ou não fixa os sete dias.

## Descartado

- *"A Ficha de Desmistificação é trabalho novo"* — já existe: é `/esporte/[slug]`, com "Como é na prática" e "Como começar".
- *"O microcompromisso é um padrão obscuro"* — é opcional, não custa nada e não pune quem recusa; o brief e a proposta concordam no "sem culpa".
- *"A tela de resultado vai ficar sobrecarregada"* — é problema real de desenho, não de aposta; se resolve na tela.
- *"O risco técnico é alto"* — a tela já é Server Component lendo do banco; o difícil é o dado que ela mostraria, não a interface.

## Placar

| Dimensão | Nota | Evidência / lacuna |
|---|---|---|
| D1 Clareza do problema | 2 | O problema é enunciado como risco de percepção do produto ("quiz descartável", 02 §1), não como a situação do usuário ao terminar o quiz |
| D2 Força da evidência | 0 | Nenhuma evidência citada; o 👍/🤔/👎 gravado desde a Fase 3 existe e não é lido nem mencionado |
| D3 Resultado e métrica | 0 | Sem número; "percepção" de descartável não tem como ser medida do jeito que está escrita |
| D4 Cobertura de risco | 1 | Um risco nomeado, o que a aposta mitiga (02 §7); nenhum risco da própria aposta |
| D5 Espaço de solução | 1 | Solução única, apresentada como "Decisão de Produto" já tomada |
| D6 Escopo e decidibilidade | **2** (era 3) | O escopo continua concreto, mas "mais próximos" não tem ponto de referência no texto e "horários reais" não tem fonte. E a aposta some da versão canônica sem registro: o leitor não sabe se ainda está em escopo |
| D7 Custo e apetite | 0 | Sem estimativa; a dependência da S3, que é onde está o custo, não é declarada |
| **Total** | **6/35** | **Rascunho** |

A única nota que mudou foi a D6, de 3 para 2. O ataque mostrou que o escopo que parecia
verificável depende de duas referências que o texto não fornece, e a rubrica manda dar a
nota menor quando fica entre duas faixas.

## O menor movimento

Ler em produção, em agregado, quais esportes saem em primeiro e com que 👍/🤔/👎 — e,
para os que concentram os resultados, tentar achar à mão dois locais e um grupo com
horário confirmado, antes de decidir se a S2 é uma aposta própria ou só a tela da S3.

---

## Anexo — o trabalho por trás dos ataques

### Premortem

**A cena.** Setembro de 2027. A tela de resultado tem o painel. Na maioria das tentativas
ele diz "ainda não há grupo confirmado perto de você". O botão "Topa experimentar?" tem
cliques, e ninguém sabe se alguém foi. O painel acabou recolhido para baixo do perfil.

**Causas, sem filtro**
1. *Cliente* — as pessoas aceitaram o compromisso porque não custava nada, e isso não mudou o que fizeram na semana.
2. *Adoção* — o esporte do topo era de mar, a semana foi de mar ruim, e sete dias passaram sem janela.
3. *Dado* — não havia grupo com horário para a maioria dos pares de esporte e cidade, e o painel vivia vazio.
4. *Dado* — os horários mostrados estavam velhos, e quem foi não encontrou ninguém.
5. *Execução* — a S2 esperou a S3, que atrasou, e entrou na demo da banca com dados de exemplo.
6. *Organização* — a S2 não estava na Big View; ninguém sabia se era escopo, e ela saiu pela metade.
7. *Canal* — sem push e com e-mail limitado, o dia 7 não chegou a ninguém.
8. *Identidade* — com o quiz sem login, quem aceitava o compromisso era anônimo.
9. *Confiança* — quem respondeu 👎 também recebeu um compromisso, foi ao esporte errado e não voltou.
10. *Segunda ordem* — "mais próximo" calculado por cidade mandou gente para o outro lado do município.
11. *Segunda ordem* — grupos passaram a receber novatos vindos do painel sem ter concordado com isso, e reclamaram.
12. *Organização* — o funil não era medido, então não houve como dizer se o painel mudou alguma coisa em relação a antes.

**Convertidas em premissa:** 1 → S2-f · 2 → assumido · 3, 5 e 10 → S2-a e S2-b · 4 → T0
S-d · 7 e 8 → S2-c · 9 → S2-d · 6 → achado de decidibilidade · 11 → T0 S-c · 12 →
`backlog.md` item 5.

**A mais provável não é a mais grave.** A mais provável é a 3, que puxa a 5: o painel
pronto e sem dado, esperando outra aposta. A mais grave é a 9, porque transforma um erro
de calibração, que hoje custa um 👎, numa ida perdida.

### Os quatro riscos

- **Valor.** A dor presumida é que, ao terminar o quiz, falta à pessoa um onde e um
  quando concretos para agir. É plausível e não tem prova. O concierge da T0 (ataque 2)
  testa exatamente isto. Quem perde algo com a adoção? Ninguém — o que é um sinal fraco,
  não uma virtude.
- **Usabilidade.** A tela já carrega três destaques, mais cinco, o perfil, os excluídos e
  a avaliação. O painel de um esporte só compete com os três destaques e contraria o
  princípio 2 do brief (S2-e). Não há gatilho natural para o dia 7.
- **Viabilidade técnica — a mais letal, no sentido de dependência, não de código.** A
  aposta só funciona se outra entregar antes: a S3 precisa produzir locais e agenda de
  grupo, e o produto precisa passar a saber o bairro. O modelo previsto não tem onde
  guardar "horário real da semana" (`data-model.md` §4–5), e essa decisão de schema é
  cara de reverter depois que grupos reais estiverem dentro. É a única das quatro que
  derruba a S2 mesmo se a T0 se sustentar.
- **Viabilidade de negócio.** Horário errado quebra a marca na pior hora. O grupo
  recomendado não consentiu em ser recomendado. Os limites de e-mail são uma decisão
  registrada, não um acidente, e não vão ceder por causa desta feature.

### Inversão

| Caminho para o fracasso | Já está na proposta? |
|---|---|
| Pedir um compromisso sem ter como saber se foi cumprido | Sim — nenhum canal para o dia 7 (02 §1) |
| Prometer dado inexistente na tela de maior intenção | Sim, se construída antes da S3 |
| Escolher uma métrica que sobe sem ninguém treinar | Provável — sem métrica escrita, o número à mão é o clique em "topo" |
| Empurrar ação concreta em cima de um match não calibrado | Sim — o 👍/🤔/👎 existe e não foi lido |
| Construir sem saber se ainda está em escopo | Sim — some da versão canônica sem registro |

### Vieses

- **Viés de confirmação no rótulo.** "Decisão de Produto" (02 §1) apresenta a aposta como
  já decidida, sem alternativa descartada e sem evidência. O rótulo fecha a discussão que
  a rubrica pede para abrir.
- **Falácia do planejamento por aparência.** A S2 parece pequena — uma seção numa tela
  que já existe. O custo real é o da S3 e o da coleta de bairro, que não aparecem nela. A
  taxa histórica da T0 (37 dias para a v1 atual) vale aqui também.
- **Declaração por comportamento.** O microcompromisso mede o que a pessoa diz que fará.
  A rubrica (D2) separa exatamente isso: em 2 alguém disse, em 4 alguém fez.
- **Ancoragem no construído — contra a proposta.** O código atual tomou posição por
  escrito contra mostrar local que não existe (`esporte/[slug]/page.tsx`). A S2 contradiz
  essa posição e não a menciona. Se a posição mudou, precisa de motivo novo.
