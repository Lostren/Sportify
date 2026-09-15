# T0 — Tese guarda-chuva · ataque, rodada 1

`proposal-attack` · rubrica v1 · 15 de setembro de 2026

Alvo: a tese que as três versões compartilham (inventário §3, linha T0). Texto em
[`01`](../../source/01-documento-estrategico.md) §1–3, §7, §9 ·
[`02`](../../source/02-especificacao-consolidada.md) §1, §3, §7 ·
[`03`](../../source/03-big-view-v2.md) §1–2.

---

## Tese

> Acreditamos que **adultos da Grande Vitória que não praticam esporte, ou praticam
> sozinhos,** vão **começar e manter uma prática** porque **o que os impede são três
> atritos de informação antes do treino — qual esporte, onde, com quem — que nenhum app
> resolve**, e isso vai mover **[nenhum número declarado]**.

A tese cabe em uma frase, mas a frase termina sem número. Nas três versões não há um
indicador que diga se deu certo. O mais perto disso é "K-factor positivo" (01 §4.1), que
mede viralidade de um recurso, não a tese.

## Premissas de sustentação

**Declaradas**
1. O abandono e o não-começo vêm dos três atritos em sequência (01 §1, 03 §1).
2. Apps convencionais ignoram a fase pré-treino (03 §1).
3. O quiz funciona como motor de aquisição (01 §1).
4. A camada hiperlocal é o produto real, e é ela que retém (01 §1).
5. Mapear a cauda longa e as comunidades informais é uma barreira "intransponível", porque
   as grandes plataformas só indexam CNPJ (01 §3).
6. Existem "centenas de grupos autônomos" treinando semanalmente na Grande Vitória (01 §3).
7. Chat interno vira deserto; a aliança com o WhatsApp não (01 §3).
8. Parceiros B2B sustentam o produto com o praticante de graça (02 §5).

**Silenciosas**
- **S-a · Saber faz ir.** Quem descobre qual esporte, onde e com quem passa a ir. Tempo,
  dinheiro, cansaço e clima não entram como causa de abandono em lugar nenhum.
- **S-b · Há motivo para voltar.** Depois de achar o grupo, a pessoa precisa do Sportify
  de novo. A premissa 4 depende disso e ninguém a escreveu.
- **S-c · Os grupos querem novatos.** Grupos informais querem receber iniciantes, e
  líderes aceitam o trabalho de aprovar entradas e manter horários.
- **S-d · Os dados ficam certos.** Uma base curada à mão continua correta sem um dono
  pago para mantê-la.
- **S-e · Há densidade fora da orla.** Existe grupo ou local perto do bairro para o
  esporte que o quiz recomenda, inclusive em Serra e Cariacica.
- **S-f · O quiz atrai sem login.** O "zero login" da Big View é a condição de o quiz ser
  aquisição, e hoje `/quiz` exige conta (inventário §4).
- **S-g · O time dá conta.** A mesma equipe constrói e opera as dezesseis frentes, e a
  v1 da Big View cabe em "1-2 semanas".

## Steelman

O vão pré-treino existe e está vazio justamente porque não rende em escala nacional. Uma
base curada de treinos informais numa única região metropolitana custa trabalho braçal,
não tecnologia, e isso a torna desinteressante para Wellhub e Google e defensável para um
projeto local. O quiz é distribuição barata: cabe num QR Code, é compartilhável e já está
construído e testado. A aliança com o WhatsApp evita um fracasso que o próprio projeto já
viveu — o protótipo gastou ~2.100 linhas num chat para grupos fictícios (brief §9), e os
documentos nem citam essa evidência a seu favor. E há um argumento que a proposta não
percebeu que tinha: **ela não precisa de retenção para funcionar.** O maior medo declarado
é virar "matchmaking descartável de uso único" (01 §1), mas a receita proposta — CPA por
aluno encaminhado, afiliados, selo de local — paga por conversão, não por visita
recorrente. Um guia que é usado uma vez por pessoa e entrega essa pessoa a um treino real
é um negócio completo. Visto assim, metade das features de retenção não protege a tese:
é escopo contra um risco mal diagnosticado.

## Os três ataques que importam

1. **Achar o grupo encerra o trabalho, e a "retenção contínua" fica sem motivo** — Quando
   a pessoa entra no grupo de WhatsApp, o problema que a trouxe está resolvido. Daí em
   diante, horário, aviso de chuva e resenha moram no grupo. Se isso for verdade, a camada
   hiperlocal também é aquisição, não retenção, e a frase central da tese ("o produto real",
   01 §1) está errada. Streak, diário, sala de troféus, pisos e microclima passam a ser
   escopo contra um risco que não mata. · **Letalidade: alta** — encolhe a tese pela
   metade e corta boa parte do roadmap das fases v3 e v4. · **Verificação: uma semana.**
   Entrevistar 6 a 8 pessoas que entraram num grupo esportivo da Grande Vitória nos
   últimos 12 meses, sobre comportamento passado, não intenção: como acharam o grupo, o
   que procuraram depois, e se voltaram a procurar algo (outra modalidade, outro horário,
   outro bairro). **O que desarmaria:** a maioria ter voltado a procurar grupo, local ou
   horário mais de uma vez no período, por um motivo recorrente que o grupo de WhatsApp
   não resolve.

2. **Ninguém mostrou que o atrito é de informação** — A tese inteira supõe que saber qual
   esporte, onde e com quem faz a pessoa ir (S-a). O único dado a favor é "80% das pessoas
   falham no início por falta de identificação, falta de informação local e solidão"
   (01 §9), sem fonte. Se o que trava é tempo, dinheiro ou disposição, o Sportify entrega
   informação correta a quem não vai usá-la, e nenhum mapa muda isso. · **Letalidade:
   alta** — a proposta morre como está escrita. · **Verificação: uma tarde e depois duas
   semanas.** (a) Uma tarde: achar a origem do "80%" e ver o que ela mede de fato. Se não
   houver origem, o número sai do pitch. (b) Duas semanas, teste concierge: entregar à
   mão, a umas 20 pessoas que concluíram o quiz, um grupo ou local real com horário na
   semana seguinte, e contar quantas foram em 14 dias. O critério de aprovação precisa ser
   fixado antes de rodar. É evidência de degrau 4 com o que já existe e sem construir o
   radar. **O que desarmaria:** a taxa de comparecimento passar do critério, e quem não
   foi citar outro motivo que o produto resolveria (e não tempo, dinheiro ou vontade).

3. **O fosso é operação, não dado, e não tem dono** — "Barreira de entrada
   intransponível" (01 §3) trata o mapeamento como difícil de copiar. Mas o custo real é
   manter a base correta, e o documento o delega ao "envolvimento dos próprios líderes de
   comunidades" (01 §7), voluntários sem incentivo declarado (S-c e S-d). Horário
   desatualizado manda o novato para um treino que não acontece, no momento exato em que
   ele venceu a timidez de ir sozinho. É a promessa central quebrando na primeira ida. ·
   **Letalidade: alta** — sem dados certos o fosso vira passivo. · **Verificação: cinco
   semanas, quase todas de espera.** Cadastrar à mão os ~12 picos e grupos que a v1 da Big
   View já pede, contatar cada líder e registrar três números: quantos responderam,
   quantos confirmaram horário e regra, e quantos desses dados ainda estão certos 30 dias
   depois sem o time cobrar. **O que desarmaria:** a maioria dos líderes responder, e os
   dados continuarem válidos em 30 dias sem esforço do time.

## Assumido, não atacado

Riscos letais, mas que só se verificam construindo ou gastando caro. Pedem decisão
explícita, não teste.

- **Densidade fora da orla (S-e).** Só se sabe mapeando as quatro cidades. Decisão
  sugerida: declarar a orla de Vitória e Vila Velha como área da v1 e deixar escrito que
  Serra e Cariacica vão aparecer vazias, em vez de prometer as quatro.
- **Segurança em treino informal e esporte aquático.** Se um novato encaminhado se
  machuca num treino de Va'a ou numa sessão com monitor, a pergunta de responsabilidade
  não tem resposta barata. Precisa de posição escrita (termo, aviso, limite do que o
  Sportify indica) antes de encaminhar gente para a água. Detalhado no ataque à S5.
- **Receita B2B.** Só se verifica com audiência. Vai para o ataque à S8, não para esta tese.

## Descartado

- *"O chat interno é que devia ficar"* — o protótipo já testou isso e virou deserto (brief §9). A aliança com o WhatsApp é a parte mais bem apoiada da tese.
- *"Qualquer um copia o quiz"* — correto, e irrelevante: nem o brief nem a expansão põem o fosso no quiz.
- *"O risco técnico é alto"* — a reconstrução tem base testada e o que falta é operação e dado, não código.
- *"Wellhub ou Strava entram na Grande Vitória"* — cauda longa informal numa só região não paga o esforço deles no horizonte de 12 meses.
- *"B2C gratuito não se sustenta"* — é pergunta da S8, não desta tese.

## Placar

| Dimensão | Nota | Evidência / lacuna |
|---|---|---|
| D1 Clareza do problema | 2 | Três atritos bem nomeados como categoria; sem frequência nem custo, e o "80%" (01 §9) não tem fonte |
| D2 Força da evidência | 1 | Degrau 1 — só analogia (Wellhub, Strava, Duolingo); a evidência de degrau 2 do chat do protótipo existe e não é citada |
| D3 Resultado e métrica | 0 | A tese não tem número; "K-factor positivo" mede um recurso, não a tese |
| D4 Cobertura de risco | 2 | A matriz nomeia cinco riscos (01 §7), mas nenhum é o de valor (S-a, S-b) e nenhum tem teste |
| D5 Espaço de solução | 1 | Só o chat interno foi considerado e descartado; "não reter" nunca aparece como opção |
| D6 Escopo e decidibilidade | 2 | Fases com escopo positivo, sem não-escopo, e três roadmaps em conflito (inventário §2) |
| D7 Custo e apetite | 1 | Só o prazo do evento; a única referência histórica (37 dias para a v1 atual, 3/ago → 9/set) não é considerada |
| **Total** | **9/35** | **Rascunho** |

O placar é o mesmo da linha de base, como devia ser: um ataque não muda o texto. O que
muda é saber **por que** D2, D3 e D4 estão baixos — as premissas mais letais (S-a e S-b)
são justamente as que ninguém escreveu.

## O menor movimento

Reescrever a tese terminando num número — de quem recebe grupo e horário reais, quantos
vão ao primeiro treino em 14 dias — e rodar o concierge com 20 pessoas antes de construir
o radar.

---

## Anexo — o trabalho por trás dos ataques

### Premortem

**A cena.** Setembro de 2027. O Sportify tem o quiz no ar e catorze picos cadastrados.
Nenhum grupo registrou atividade no último mês e nenhuma arena paga. O projeto foi
apresentado à banca e desligado em seguida.

**Causas, sem filtro**
1. *Cliente* — quem fez o quiz achou divertido e não foi a treino nenhum; faltava tempo e disposição, não informação.
2. *Adoção* — quem entrou num grupo pelo Sportify nunca mais abriu o Sportify.
3. *Oferta* — metade dos líderes contatados não respondeu; os que responderam não atualizaram horário quando o treino mudou.
4. *Densidade* — o quiz recomendou esportes sem grupo perto do bairro, e Serra e Cariacica apareciam vazias.
5. *Execução* — a v1 da Big View tinha seis frentes para "1-2 semanas"; saiu metade de cada uma.
6. *Organização* — a curadoria era trabalho braçal semanal, e ninguém ficou com ela depois do semestre.
7. *Ambiente* — os grupos já eram achados pelo Instagram e por indicação; o "invisível" só era invisível para quem não procurava.
8. *Negócio* — nenhuma arena pagou por um produto sem audiência, e o CPA não tinha como atribuir um aluno que chegou pelo WhatsApp.
9. *Segunda ordem* — novatos chegaram sem filtro, um líder se irritou com o trabalho de acolher e tirou o grupo, e outros seguiram.
10. *Segunda ordem* — um novato encaminhado se machucou num treino aquático, e ninguém sabia dizer de quem era a responsabilidade.
11. *Organização* — sem funil medido, ninguém soube em qual atrito o usuário caía; toda decisão foi opinião.
12. *Organização* — a expansão contrariava o escopo negativo do brief, e o time oscilou entre as duas visões sem decidir.

**Convertidas em premissa:** 1 → S-a · 2 → S-b · 3 e 9 → S-c · 3 e 6 → S-d · 4 → S-e ·
5 → S-g · 8 → premissa 8.

**A mais provável não é a mais grave.** A mais provável é a 6, ou a 5: curadoria sem
dono e escopo acima da capacidade. É mundana, e é a que mata projetos acadêmicos depois
da banca. As mais graves para a tese são a 1 e a 2.

### Os quatro riscos

- **Valor — o mais letal.** Nenhum comportamento custoso comprova a dor. Um exemplo do
  tipo de sinal que falta: gente perguntando em grupos e redes locais onde se joga
  futevôlei em Vila Velha. Ninguém perde nada se o Sportify for adotado, e a matriz de
  riscos (01 §7) não trata esse risco. É o de maior peso porque S-a e S-b são as duas
  únicas premissas que, sozinhas, derrubam a tese.
- **Usabilidade.** Não há gatilho natural de volta: o quiz se faz uma vez, e o radar
  resolve uma necessidade que surge uma vez por esporte. O único gatilho diário proposto,
  o microclima, está na v4. O estado vazio fora da orla não é tratado.
- **Viabilidade técnica.** É baixa. A parte que ninguém do time já fez é operar dado de
  terceiros, não programar. A decisão cara de reverter é o modelo de dado de grupo e de
  quem pode editá-lo.
- **Viabilidade de negócio.** Quem vende para arenas num projeto de estudantes? Quem
  responde o líder de grupo que reclama? Pela LGPD, telefone de líder e link de grupo são
  dados de terceiro. Pela marca, mandar alguém a um treino que não existe quebra a
  promessa no pior momento.

### Inversão

Como garantir o fracasso, e o que os documentos já fazem:

| Caminho para o fracasso | Já está nos documentos? |
|---|---|
| Construir muitas frentes antes de um único grupo real aceitar | Sim — dezesseis apostas, nenhuma validação com grupo |
| Escolher uma métrica que sobe sem ninguém treinar | Parcialmente — sem métrica escrita, o evento vai medir QR lido e quiz concluído |
| Começar pela parte irreversível: promessa a terceiros | Sim — "captação ativa de parceiros", "inclusão gratuita inicial", "Monitor de Acolhimento pioneiro" no evento (01 §9, 03 §4) |
| Depender de voluntário para manter o dado central | Sim — 01 §7 |
| Desenhar para quem avalia, não para quem usa | Sim — o Buddy é "recurso demonstrativo… para evidenciar à banca" (02 §4.1) |

### Vieses

- **Falácia do planejamento — com uma taxa histórica disponível.** A v1 atual (quiz,
  auth, detalhe, perfil) levou 37 dias, de 3 de agosto a 9 de setembro de 2026. A v1 da
  Big View soma radar, grupos, WhatsApp, monitores e selo em "1-2 semanas". O número que
  vale é o histórico, não o raciocínio sobre o caso.
- **Viés de sobrevivência.** Duolingo (streak) e Wellhub (catálogo) cresceram; os
  documentos não perguntam quantos apps de hábito com streak não cresceram, nem se o
  streak causou o crescimento do Duolingo.
- **Viés de confirmação.** Nenhuma das três versões cita uma conversa com usuário, grupo
  ou arena, a favor ou contra.
- **Ancoragem no construído.** Pouco presente, e a favor da proposta: ela mantém o quiz,
  que já existe, e descarta o chat legado apesar do esforço investido nele.
- **Ancoragem no avaliador.** A banca aparece como destinatário explícito de recursos
  (02 §4.1, 03 §4). Não é ilegítimo num projeto acadêmico, mas precisa ser dito como
  objetivo, não disfarçado de necessidade do usuário.
