# Quiz · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

O quiz é o caminho até o melhor momento do produto: a tela seguinte é o resultado, com o esporte que mais combina com a pessoa. A pessoa chega aqui de quatro jeitos:

- logo depois de criar a conta, pela primeira vez (o caso mais comum);
- ao entrar numa conta que ainda não tem resultado (D10);
- pela home, em "Refazer o quiz", quando já tem pelo menos um resultado;
- de volta depois de recarregar a página, fechar a aba ou perder a sessão no meio do caminho. Nesse caso as respostas já dadas estão guardadas no navegador e ela continua de onde parou (D30, D31).

## Objetivo da tela

Responder as dez perguntas, uma por vez, e tocar em "Ver meu resultado" sem perder nada no caminho.

## O que a pessoa precisa sentir

**Confiante, com a expectativa subindo.** É a espera antes do pico. Com a conta recém-criada, a pessoa está motivada, e cada pergunta com "Pergunta N de 10" e a barra de progresso confirma que a tarefa é curta e tem fim; poder voltar e mudar a resposta dá controle. Hoje, logo antes do pico, fica a zona de abandono do primeiro uso: recarregar a página volta à pergunta 1 em branco, e a sessão que cai no envio diz "Entre de novo para salvar o resultado", mas o caminho indicado apaga as dez respostas. Quem perde tudo a poucos toques do resultado pode não voltar. O redesenho existe para que a pessoa nunca pense "perdi tudo?".

## Hierarquia de conteúdo

1. **Moldura mínima.** Logo e "Perfil". Sair do quiz por ela não apaga nada, porque as respostas ficam guardadas; mesmo assim, a moldura não deve disputar atenção com a pergunta.
2. **Aviso de retomada**, só quando existem respostas guardadas de uma visita anterior. Uma linha acima do progresso, dizendo que as respostas estão guardadas e em que pergunta a pessoa parou, com um link discreto para recomeçar. Fica no topo porque responde a primeira dúvida de quem volta. A tela já abre na primeira pergunta sem resposta.
3. **Aviso de quem já tem resultado**, só para quem veio de "Refazer o quiz": uma linha dizendo que os resultados anteriores continuam guardados. Some depois da primeira resposta ou ocupa pouco espaço.
4. **Progresso.** "Pergunta N de 10", a porcentagem e a barra. É o que sustenta a confiança; fica sempre visível.
5. **Mensagem de erro de envio**, só na décima pergunta, depois de um envio que falhou.
6. **Pergunta.** Emoji, enunciado em destaque e a frase de apoio menor. É o centro da tela.
7. **Opções.** Três cartões, cada um inteiro tocável, com o escolhido marcado de forma clara (não só pela cor).
8. **Navegação.** "Voltar" (secundário) e "Avançar" (principal, só liberado depois de escolher). Na décima pergunta, "Avançar" dá lugar a "Ver meu resultado", a ação principal.

No celular, a pergunta, as três opções e o botão de avançar cabem na primeira dobra. O título da tela ("Quiz do Sportify") existe só para leitores de tela; visualmente, a pergunta é o título.

## Textos reais

Copiados de `src/features/quiz/domain/questions.ts`, `src/features/quiz/components/quiz.tsx`, `src/features/quiz/schemas.ts` e `src/features/quiz/actions.ts`.

**As 10 perguntas** (emoji · enunciado · frase de apoio · três opções). Todas têm três opções.

1. 👥 "Você prefere se exercitar de que jeito?" · "Sem resposta certa — é só pra te conhecer."
   - "Sozinho, no meu ritmo, sem depender de ninguém"
   - "Com uma ou duas pessoas, algo mais reservado"
   - "Num grupo grande, com bastante gente em volta"
2. ⚡ "Qual é o esforço ideal pra você num treino?" · "Pensa no que você aguentaria repetir toda semana."
   - "Leve — quero terminar melhor do que comecei, sem sofrer"
   - "Moderado — cansar de verdade, mas sem me arrastar depois"
   - "Pesado — gosto de chegar no limite"
3. 🌤️ "Que tipo de lugar te dá mais vontade de ir?" · "Onde você se imagina de verdade." · "Espaço fechado — academia, estúdio, ginásio" / "Tanto faz, me adapto ao que tiver" / "Ao ar livre — rua, parque, praia"
4. 🗺️ "Como você funciona melhor?" · "Sobre ter um plano ou não." · "Liberdade total — apareço e faço o que der vontade" / "Um roteiro leve ajuda, mas sem cobrança" / "Quero programa, progressão e alguém acompanhando"
5. ⏳ "Quanto tempo você topa levar até se sentir minimamente bom?" · "Aqui a honestidade importa mais que a ambição." · "Quero conseguir participar já na primeira vez" / "Algumas semanas até pegar o jeito, tudo bem" / "Topo meses de frustração se a recompensa valer a pena"
6. ⏰ "Quanto tempo você consegue reservar por sessão?" · "O que cabe na sua semana de verdade, não a ideal." · "Até uns 40 minutos" / "Perto de 1 hora" / "Mais de 2 horas, quando dá"
7. 🔁 "O que mais te faria voltar?" · "O que te tira da cama no dia seguinte." · "Ver minha própria evolução acontecendo" / "O hábito em si — a rotina já me segura" / "As pessoas que estariam lá me esperando"
8. 😮‍💨 "Terminar bem, pra você, é terminar como?" · "Como você quer se sentir no fim." · "Relaxado, com a cabeça leve" / "Ativo, ainda com energia sobrando" / "Exausto, com a sensação de ter dado tudo"
9. 🌊 "Praia ou mar fazem parte da sua rotina?" · "A Grande Vitória tem litoral — mas nem todo mundo tem acesso fácil." · "Sim, chego em poucos minutos" / "Dá pra ir, mas não é perto" / "Não, não seria realista pra mim"
10. 🌟 "Daqui a um ano, o que seria sucesso?" · "Pra fechar." · "Ter criado o hábito e mantido sem falhar" / "Ter evoluído de verdade numa habilidade" / "Fazer parte de uma turma que me espera"

A opção mais longa tem cerca de 60 caracteres ("Moderado — cansar de verdade, mas sem me arrastar depois"); o enunciado mais longo, "Quanto tempo você topa levar até se sentir minimamente bom?". Os cartões precisam aceitar duas linhas sem quebrar.

**Progresso e botões**

- "Pergunta N de 10", porcentagem ("10%" a "100%") e a barra (nome para leitor de tela: "Progresso do quiz")
- "Voltar" · "Avançar" · na décima: "Ver meu resultado"; durante o envio: "Calculando…"

**Avisos novos**

- Retomada (novo, D30): "Suas respostas estão guardadas neste aparelho. Você parou na pergunta N." com o link "Recomeçar do zero".
- Refazendo (novo, D28): "Refazer não apaga seus resultados anteriores. Eles continuam em Seus resultados."

**Mensagens de envio (no topo, na décima pergunta)**

- Resposta faltando (só acontece burlando a navegação): "Responda todas as perguntas antes de ver o resultado."
- Sessão expirada. Hoje: "Sua sessão expirou. Entre de novo para salvar o resultado.", sem link, e entrar de novo leva ao quiz em branco. Texto novo (novo, D30): "Sua sessão expirou, mas suas respostas estão guardadas. Entre de novo e você volta para cá para ver o seu resultado." com o botão "Entrar", que leva a Entrar e, depois, de volta à décima pergunta com as dez respostas marcadas (D31). Esse botão é a única ação principal enquanto a mensagem estiver na tela; "Ver meu resultado" fica secundário ou desabilitado.
- Falha ao gravar: "Não foi possível salvar seu resultado agora. Tente de novo em instantes." (as respostas continuam marcadas; "Ver meu resultado" volta a funcionar).
- Sem conexão (novo, D30): "Sem conexão. Suas respostas estão guardadas; tente de novo quando a internet voltar."

## Estados para desenhar

1. **Primeira pergunta.** "Pergunta 1 de 10", 10%, pergunta 1 com as três opções sem marca, "Voltar" desabilitado, "Avançar" desabilitado até escolher.
2. **Meio do quiz.** Por exemplo, "Pergunta 6 de 10", 60%, uma opção marcada, "Voltar" e "Avançar" habilitados. Mostre também a pergunta com opção escolhida depois de voltar: a resposta anterior continua marcada.
3. **Voltando depois de recarregar ou perder a sessão.** Abre na primeira pergunta sem resposta (por exemplo, a 7), com o aviso de retomada no topo e o progresso já em 70%. Ao voltar para a pergunta 3, a resposta dada antes aparece marcada. "Recomeçar do zero" limpa as respostas e volta à pergunta 1.
4. **Última pergunta.** "Pergunta 10 de 10", 100%, e "Ver meu resultado" como ação principal, liberado depois de escolher.
5. **Enviando.** "Calculando…" no botão, desabilitado; "Voltar" também desabilitado. É o instante antes do pico: pode ter um pouco de antecipação, sem animação longa que atrase o resultado.
6. **Sessão expirada no envio.** A mensagem nova no topo, com o botão "Entrar". As respostas continuam marcadas na tela. O tom é de "está tudo salvo", não de erro grave.
7. **Erro de rede ou de gravação no envio.** A mensagem no topo, respostas marcadas, "Ver meu resultado" habilitado para tentar de novo.
8. **Refazendo o quiz.** Igual à primeira pergunta, com o aviso de que os resultados anteriores continuam guardados.
9. **Sucesso.** Não há tela: o envio leva direto ao resultado.

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela: cartão de opção com estado escolhido; barra de progresso com rótulo; aviso de retomada (informativo, não de erro).

## Restrições

- Celular primeiro.
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- Sempre 10 perguntas com 3 opções cada, uma pergunta por tela, na ordem acima.
- As respostas ficam guardadas só naquele aparelho e naquele navegador (D30). Os textos dizem "neste aparelho" para não prometer mais do que isso.
- A opção escolhida precisa ser reconhecível sem depender só da cor (borda, marca ou ícone).
- Ao trocar de pergunta, o foco vai para o novo enunciado, para quem navega por teclado ou leitor de tela.

## Evite

- Qualquer mensagem que dê a entender que as respostas foram salvas quando não foram, ou o contrário. É o problema que D30 corrige.
- Um aviso de "tem certeza que quer sair?". As respostas estão guardadas; sair não custa nada.
- Mostrar porcentagens, esportes ou prévias do resultado durante o quiz. O resultado é o pico e precisa chegar inteiro.
- Links para comunidade, locais ou Buddy Ticket nesta tela. Eles moram na home, depois do resultado.
- Cronômetro ou contagem de tempo: o progresso é por pergunta, não por minutos.
- Avançar automaticamente ao tocar numa opção sem que a pessoa possa conferir; hoje ela escolhe e confirma em "Avançar", e é isso que deixa corrigir.
- Os nomes "tentativa" e "histórico" em qualquer aviso.
