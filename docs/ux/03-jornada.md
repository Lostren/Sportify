# 03 · Jornada atual

> Gerado a partir de `data/03-jornada.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Jornada.

| Campo | Valor |
|---|---|
| Status | validado |
| Data | 2026-09-21 |
| Fontes | src/app/**, src/features/auth/**, src/features/quiz/**, src/features/locations/endereco.ts, src/features/buddy/components/ticket-de-dupla.tsx, src/lib/supabase/middleware.ts |

**Toda jornada desemboca no mesmo quiz em branco: quem chega por um esporte perde esse esporte no caminho, e quem volta com resultado guardado recomeça do zero.**

Quatro jornadas, uma por perfil da fase 02. As duas de entrada (P1 e P2) gastam duas a três telas e seis campos antes de qualquer valor, e o endereço ganhou recusas próprias. O primeiro resultado (P3) é o ponto alto e agora oferece um próximo passo, o convite de dupla, mas ele acontece fora do produto; a volta (P4) cai no quiz vazio e encontra o histórico abaixo dos grupos. Nada aqui vem de dado de uso: os passos são o que o código faz, e os pensamentos são hipóteses.

| Número | O quê | Nota |
|---|---|---|
| 6 | campos antes da primeira pergunta | nome, e-mail, senha, ano, cidade e CEP ou bairro; nenhum entra no cálculo do match |
| 2 | telas de conta para quem vem de um esporte | Entrar e, pelo rodapé, Criar conta |
| 2 | cliques do login ao resultado guardado | pelo nome sem rótulo e rolando além de "Seus grupos"; nenhuma tela avisa que ele existe |
| 0 | formas de retomar o quiz interrompido | recarregar ou perder a sessão no envio volta à pergunta 1 |

## Achados

### JOR-01 · Antes da primeira pergunta, o produto pede seis campos e, a quem vem de um esporte, duas telas de conta

Severidade **alta** · comprovado no código · E044, E045, E046, E041

- **O que acontece:** O cadastro (S02) pede nome, e-mail, senha, ano de nascimento, cidade e CEP ou bairro, todos obrigatórios (E044). Só o endereço explica para que serve, e o que ele explica são os locais, não o quiz (E045). O CEP pode voltar recusado de três jeitos: mal escrito, de fora das quatro cidades ou de uma cidade diferente da escolhida (E046). Quem vem de uma página de esporte (P2) ainda passa antes por "Entrar" e precisa achar "Criar conta" no rodapé (E041).
- **Por que importa:** É a parte da jornada que não entrega nada e vem antes do primeiro valor. Quem ainda está decidindo se o quiz vale a pena (P1, P2) paga o custo inteiro sem ter visto uma pergunta, e ano e cidade continuam sem uso no match (OBJ-05).
- **O que isso causa:** Cada campo e cada recusa é um ponto de desistência antes do resultado, e o produto não mede nenhum deles (E042). A fase 04 deve tratar o cadastro como o vale mais provável das jornadas de entrada.

### JOR-02 · Quem volta cai no quiz em branco e precisa adivinhar que o resultado está atrás do próprio nome, abaixo dos grupos

Severidade **alta** · comprovado no código · E037, E039, E048, E051

- **O que acontece:** Depois de entrar ou de trocar a senha, P4 vai para a pergunta 1 de 10 vazia (E037, E039). O caminho até o resultado guardado é clicar no próprio nome, que não tem rótulo, ao lado de "Comunidade", o único item de menu com nome (E048). No perfil, "Seus grupos" vem antes de "Seus resultados" de propósito (E051), e para quem nunca entrou num grupo essa seção é só um convite vazio.
- **Por que importa:** O motivo mais provável da volta é rever o esporte indicado (hipótese de P4). A jornada responde com dez perguntas, e o que foi guardado fica a dois cliques e uma rolagem que nada sinaliza.
- **O que isso causa:** Quem não acha o histórico refaz o quiz e gera uma tentativa nova, o que infla o histórico e se mistura com quem refez de propósito (PER-01). É o mesmo problema da fase 02, agora com o histórico um pouco mais longe.

### JOR-03 · Quem chega por um esporte perde esse esporte no caminho até o resultado

Severidade **média** · comprovado no código · E047, E041, E023

- **O que acontece:** Os dois botões da página do esporte levam a `/quiz` sem nenhum dado do esporte (E047); o destino guardado no login é só `/quiz` (E041). O quiz e o resultado são os mesmos de quem veio da landing. Se o esporte de origem ficar fora das oito posições exibidas, ele simplesmente não aparece no resultado (E023).
- **Por que importa:** P2 chegou com uma pergunta concreta ("esse esporte combina comigo?") e recebe uma resposta a outra pergunta ("qual esporte combina com você?"). A dúvida que o trouxe fica sem resposta direta.
- **O que isso causa:** O conteúdo indexável, que é a porta de busca do produto, alimenta um funil que esquece por que a pessoa entrou. Para ver o próprio esporte, P2 tem de voltar à página dele, onde o botão manda refazer o quiz (JOR-04).

### JOR-04 · O resultado ganhou um próximo passo, mas ele sai do produto; o caminho que fica dentro manda refazer o quiz

Severidade **média** · comprovado no código · E049, E050, E021, E047

- **O que acontece:** O resultado atual mostra, no meio da tela, o convite de dupla para o primeiro lugar (E049). "Chamar dupla" abre o WhatsApp, e o texto diz que depois "é só um de vocês falar com o local" (E050). Os outros caminhos levam às páginas dos esportes, cujo único botão final é "Ver se combina com você", que abre o quiz em branco mesmo para quem acabou de ver a porcentagem (E021, E047).
- **Por que importa:** O fim da primeira jornada deixou de ser um beco sem saída, mas o passo que o produto destaca termina em outro aplicativo, e o passo que fica no produto devolve a pessoa ao começo.
- **O que isso causa:** O produto não sabe se a primeira aula aconteceu, então não tem como retomar a conversa quando a pessoa voltar (P4). Sem decidir qual é o próximo passo principal, resultado, página do esporte e locais vão competir entre si.

### JOR-05 · Os momentos frágeis do primeiro uso recomeçam do zero ou falham em silêncio

Severidade **média** · comprovado no código · E008, E037, E017

- **O que acontece:** As respostas do quiz vivem só na memória da página (E008): recarregar, fechar a aba ou o celular descartar a página volta à pergunta 1. Se a sessão cair no envio, a tela pede para "entrar de novo para salvar o resultado", mas entrar navega para fora do quiz e o traz de volta vazio (E037). E se a avaliação 👍 🤔 👎 não for gravada, a tela não diz nada (E017).
- **Por que importa:** São os pontos em que P3 já investiu tempo. Perder dez respostas por causa de um recarregamento é o tipo de perda que faz desistir, e a mensagem de sessão expirada promete salvar algo que o caminho proposto apaga (inferência a partir do código).
- **O que isso causa:** Parte das contas pode nunca chegar ao primeiro resultado sem que ninguém saiba por quê; o banco só mostra contas sem tentativa, não onde elas pararam (E043).

### JOR-06 · A volta pela recuperação de senha tem mensagens que apontam para o nada

Severidade **baixa** · comprovado no código · E052, E030, E013, E014

- **O que acontece:** Para pedir o link, a pessoa precisa lembrar com qual e-mail se cadastrou, e o e-mail não aparece em nenhuma tela (E030). Com o link expirado, "Entrar" diz "Peça um novo abaixo", mas abaixo só há o login e o link "Esqueci minha senha" (E052). Depois de trocar a senha, a pessoa vai direto ao quiz; o aviso "Senha alterada" existe e nunca aparece (E013, E014).
- **Por que importa:** É o caminho de quem voltou depois de muito tempo e já chega frustrado. Cada mensagem que não corresponde à tela aumenta a dúvida sobre se algo funcionou.
- **O que isso causa:** Baixa frequência (hipótese; sem medição, E042), mas termina no mesmo quiz em branco de JOR-02, no pior momento.

## Decisões em aberto

### Q-JOR-01 · Qual é o próximo passo principal depois do primeiro resultado?

JOR-04: hoje convivem o convite de dupla (sai para o WhatsApp), os links para as páginas dos esportes (que mandam refazer o quiz) e, a partir delas, os locais.

- A página do esporte em primeiro lugar, que já leva aos locais
- O convite de dupla, com algum retorno para dentro do produto
- Manter os caminhos no mesmo peso

### Q-JOR-02 · O quiz deve saber de qual esporte a pessoa veio?

JOR-03: o link da página do esporte leva a `/quiz` sem o esporte, e o resultado pode nem mostrá-lo.

- Levar o esporte no link e mostrar a posição dele no resultado, qualquer que seja
- Mostrar o ranking inteiro e deixar a pessoa procurar
- Manter o quiz genérico

### Q-JOR-03 · O quiz deve sobreviver a um recarregamento e à sessão que cai no envio?

JOR-05: hoje as respostas vivem só na memória da página.

- Guardar as respostas no navegador até o envio ← **decidido**
- Guardar no servidor a cada pergunta
- Manter e avisar antes de sair da página

### Q-JOR-04 · No perfil, os resultados devem vir antes dos grupos?

JOR-02: o histórico, único caminho até o resultado guardado, ficou abaixo de "Seus grupos". Depende de Q-PER-01 (para onde vai quem entra com histórico).

- Resultados primeiro
- Grupos primeiro, com um atalho para o resultado atual no topo
- Tirar o histórico do perfil e dar a ele um item próprio no cabeçalho

## Para as próximas fases

- 04 · Emoções: candidatos a vale são a chegada de P2 em "Entrar", o cadastro com recusa de CEP (P1, P2), a perda do quiz ao recarregar (P3), o "Ver se combina com você" depois do resultado (P3) e o quiz em branco na volta (P4). O pico provável é o pódio do resultado (P3); o fim da primeira jornada é o convite de dupla, que sai do produto.
- 06 · Fluxos: detalhar o cadastro com os ramos de erro do endereço (E046), o envio do quiz com sessão expirada e a recuperação de senha com link expirado (E052).
- 07 · Telas: a ordem dos blocos em S08 (convite de dupla no meio do ranking e do método) e em S10 (grupos antes dos resultados) sai daqui como ponto de partida.

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E008 | `src/features/quiz/components/quiz.tsx:15-18` | Passo e respostas do quiz vivem em `useState` | Bastidor |
| E013 | `src/features/auth/actions.ts:289-290` | Depois de definir a nova senha, redireciona para `/quiz` | Sim |
| E014 | `src/features/auth/mensagens.ts:12` | Mensagem "Senha alterada. Entre com a nova." definida | Bastidor |
| E017 | `src/features/quiz/actions.ts:125-128` | Falha ao gravar a avaliação 👍/🤔/👎 só vai para o log | Bastidor |
| E021 | `src/app/(publico)/esporte/[slug]/page.tsx:118-122` | O único botão da página do esporte é "Ver se combina com você", que leva a `/quiz` para todo mundo | Sim |
| E023 | `src/features/quiz/components/resultado.tsx:40-41` | O resultado mostra os 3 primeiros e mais 5 em "Também combinam"; o resto do ranking não é exibido | Sim |
| E030 | `src/features/auth/schemas.ts:59-65` | A edição de perfil exclui e-mail e senha; nenhuma tela exibe o e-mail da conta depois do cadastro | Bastidor |
| E037 | `src/features/auth/proximo.ts:5` | `DESTINO_PADRAO = '/quiz'`: é para onde vai quem acabou de entrar ou de criar conta sem destino guardado (`src/features/auth/actions.ts:241` e `:124`), e quem tem sessão e abre uma tela de entrada | Bastidor |
| E039 | `src/app/(app)/quiz/page.tsx:19` | A página do quiz renderiza `<Quiz />` sem nenhum dado do servidor; o componente começa com todas as respostas vazias (`src/features/quiz/components/quiz.tsx:15-18`) | Sim |
| E041 | `src/lib/supabase/middleware.ts:91-98` | Sem sessão, qualquer rota privada leva a `/entrar?proximo=<rota>`, nunca a `/cadastro`; a tela se chama "Entrar" e o convite a criar conta fica no rodapé do formulário, preservando o destino (`src/features/auth/components/formulario-entrar.tsx:75-83`) | Sim |
| E044 | `src/app/(auth)/cadastro/page.tsx:32-35` | O cadastro abre com "Seis campos e você já pode fazer o quiz. Do endereço, só o CEP — ou o bairro, se você não souber o CEP de cor."; o formulário pede nome, e-mail, senha, ano de nascimento, cidade e CEP ou bairro, todos obrigatórios | Sim |
| E045 | `src/features/auth/components/campo-de-endereco.tsx:68-73` | O bloco "De onde você sai" explica: "Serve para medir a distância até os locais de esporte. Fica no seu perfil, só para você."; o campo de bairro fica desabilitado até a cidade ser escolhida (linhas 117-119) | Sim |
| E046 | `src/features/locations/endereco.ts:88-110` | O CEP é recusado se estiver mal escrito, se for de fora de Vitória, Vila Velha, Cariacica ou Serra ("as cidades que pesquisamos", linha 39-40) ou se não bater com a cidade escolhida ("Esse CEP é de X, e você escolheu Y. Confira os dois.") | Sim |
| E047 | `src/app/(publico)/esporte/[slug]/page.tsx:113-127` | Na seção "Onde se pratica", o link "Ver locais de <esporte> perto de você" leva a `/locais/<slug>`; no fim, "Ver se combina com você" aponta para `/quiz` fixo, sem nenhum parâmetro com o esporte | Sim |
| E048 | `src/app/(app)/layout.tsx:29-50` | Cabeçalho com sessão: logo, "Comunidade", nome do usuário (link para `/perfil`) e Sair | Sim |
| E049 | `src/features/quiz/components/resultado.tsx:106-111` | O convite de dupla (`TicketDeDupla`) aparece entre "Também combinam" e "Seu perfil", só na tentativa atual e só quando há um primeiro lugar | Sim |
| E050 | `src/features/buddy/components/ticket-de-dupla.tsx:62-71` | "Chamar dupla" abre o WhatsApp em nova aba; o texto seguinte diz "Depois é só um de vocês falar com o local para marcar o dia." | Sim |
| E051 | `src/app/(app)/perfil/page.tsx:62-86` | No perfil, "Seus grupos" vem antes de "Seus resultados", de propósito ("o histórico é registro do que já passou"); sem grupos, a seção mostra "Você ainda não entrou em nenhum grupo" e "Descobrir grupos" | Sim |
| E052 | `src/features/auth/mensagens.ts:10-11` | Com link de e-mail expirado ou inválido, `/entrar` mostra "Peça um novo abaixo."; abaixo há só o formulário de login e o link "Esqueci minha senha" (`src/features/auth/components/formulario-entrar.tsx:69-74`) | Sim |

## Dados da fase


### journeys

| profile | scenario | start | end |
|---|---|---|---|
| P1 | Chega à landing por um link, sem conta, e decide se vale criar uma para fazer o quiz. | Abre `/` sem sessão. | Vê a primeira pergunta do quiz; a partir daí segue a jornada de P3. |
| P2 | Chega pela busca ou por um link direto na página de um esporte que já lhe interessa e quer saber se ele combina com ele. | Abre `/esporte/<slug>` sem sessão. | Vê a primeira pergunta do quiz, sem que o produto saiba de qual esporte ele veio. |
| P3 | Acabou de criar a conta, responde as dez perguntas pela primeira vez e decide o que fazer com o resultado. | Pergunta 1 de `/quiz`, logo depois do cadastro. | Sai do resultado para a página de um esporte, para o WhatsApp ou para o histórico. |
| P4 | Volta dias depois, sem sessão, para rever o esporte que o resultado indicou; às vezes sem lembrar a senha. | Abre a landing sem sessão. | Reencontra o resultado guardado no perfil, ou refaz o quiz sem saber que ele existia. |

####  · stages

| name | opportunities |
|---|---|
| Chegar | Trocar o selo por algo que diga o que o produto já entrega |
| Decidir se vale a pena | Mostrar o que o quiz devolve antes de pedir conta, Ligar os números da landing às páginas de esporte que já existem |
| Criar conta | Pedir no cadastro só o que o quiz usa e deixar o endereço para quando a pessoa for procurar locais, Dizer para que serve cada campo que continuar obrigatório |
| Ver a primeira pergunta | Confirmar que a conta foi criada e dizer quanto falta até o resultado |

##### Chegar · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S01 |  | Lê a marca com o selo "em reconstrução", o título "Descubra seu esporte ideal." e a frase "Dez perguntas honestas e um match que você consegue conferir". | Um quiz de esporte, parece rápido. Mas o que quer dizer "em reconstrução"? | O selo "em reconstrução" é a primeira coisa depois do logo (E003). | E003, E004 |

##### Decidir se vale a pena · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S01 |  | Procura um exemplo de resultado, a lista de esportes ou as perguntas. Encontra só os números (20 esportes, 10 perguntas, 3 min) e dois botões: Criar conta e Entrar. | Vinte esportes, quais? Não dá para ver nada antes de me cadastrar? | Não há prévia do resultado, lista de esportes nem link para nenhuma página de esporte (E004, E007). | E004, E007 |

##### Criar conta · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S02 |  | Clica em Criar conta e lê "Seis campos e você já pode fazer o quiz": nome, e-mail, senha, ano de nascimento, cidade (uma de quatro) e, no bloco "De onde você sai", CEP ou bairro. | Para um quiz, precisa do meu ano de nascimento e do meu CEP? | Seis campos obrigatórios antes da primeira pergunta. Só o endereço diz para que serve (os locais), e nenhum campo entra no cálculo do match (E044, E045, OBJ-05). | E044, E045, E029, E015 |
| S02 | A01 | Envia. Se algo falha, volta com "Confira os campos destacados." e os valores preservados, sem a senha. O CEP pode ser recusado por formato, por ser de fora das quatro cidades ou por não bater com a cidade escolhida. | "Esse CEP é de Vila Velha"? Errei a cidade ou o CEP? | O endereço trouxe três recusas novas antes da primeira pergunta; quem não mora nas quatro cidades só passa escolhendo um bairro que não é o seu (E046). | E046 |
| S07 | A01 | A conta nasce ativa na hora, sem confirmação de e-mail, e o cadastro redireciona para `/quiz`. | Pronto, agora sim. |  | E018, E037 |

##### Ver a primeira pergunta · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S07 |  | Cai direto na pergunta 1 de 10, sem boas-vindas. O cabeçalho passa a mostrar Comunidade, o próprio nome e Sair. | Ok, vamos lá. |  | E039, E048 |

####  · stages

| name | opportunities |
|---|---|
| Chegar pelo esporte | Tratar a página do esporte como porta de entrada do produto, não só como destino do resultado |
| Decidir ver se combina | Levar o esporte de origem no caminho até o resultado |
| Esbarrar no login | Mandar quem vem de uma página pública para uma tela que fale com quem ainda não tem conta (Q-PER-02) |
| Criar conta | Encurtar a conta para quem já demonstrou interesse num esporte (depende de Q-INV-01) |
| Ver a primeira pergunta | Mostrar no resultado a posição do esporte de origem, qualquer que seja |

##### Chegar pelo esporte · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S12 |  | Lê emoji, nome, chamada, requisitos, descrição, os seis eixos ("Como é na prática"), o que o esporte dá, a curiosidade e "Como começar". | É o que eu procurava. Dá para começar sem equipamento? |  | E007, E036 |
| S12 |  | Em "Onde se pratica", vê os tipos de lugar e o link "Ver locais de <esporte> perto de você". | Tem perto de mim? |  | E047 |

##### Decidir ver se combina · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S12 |  | Clica em "Ver se combina com você", no fim da página, ou em "Fazer o quiz", no cabeçalho. Os dois levam a `/quiz`. | Quero saber se esse aqui combina comigo. | O link não leva o esporte junto: nem o quiz nem o resultado vão saber de onde a pessoa veio (E047). | E047, E022 |

##### Esbarrar no login · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S03 |  | O middleware o manda para "Entrar" (`/entrar?proximo=/quiz`), com e-mail, senha e a frase "Seu resultado do quiz fica na conta, não no navegador." | Não tenho conta. Preciso de senha para fazer um quiz? | Quem nunca teve conta recebe uma tela de login; o convite para criar conta fica no rodapé do formulário (E041, PER-02). | E041, E001 |
| S02 |  | Acha "Ainda não tem conta? Criar conta" e vai para o cadastro, com o destino `/quiz` preservado. | Ah, é aqui. |  | E041 |

##### Criar conta · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S02 | A01 | Preenche os mesmos seis campos de P1, passa pelas mesmas recusas possíveis de CEP e, ao enviar, vai para `/quiz`. | Já estou longe do esporte que vim ver. | Duas telas de conta e seis campos entre o interesse num esporte e a primeira pergunta (E044, E046). | E044, E046 |

##### Ver a primeira pergunta · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S07 |  | Começa o quiz genérico, igual ao de quem veio da landing. | No fim, isso vai me dizer se combino com aquele esporte, certo? | Nada no quiz nem no resultado retoma o esporte de origem; se ele ficar fora das oito posições exibidas, não aparece (E047, E023). | E047, E023 |

####  · stages

| name | opportunities |
|---|---|
| Responder | Guardar as respostas até o envio |
| Esperar o cálculo | Não perder as respostas quando a sessão cai no envio |
| Ler o resultado | Deixar ver o ranking inteiro quando a pessoa quiser, Dar aos eixos um nome que não se confunda com a conta (Q-OBJ-02) |
| Avaliar | Avisar quando a avaliação não foi salva |
| Decidir o próximo passo | Escolher um próximo passo principal para o resultado (Q-JOR-01), Na página do esporte, reconhecer quem já tem resultado (Q-OBJ-03) |

##### Responder · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S07 |  | Responde uma pergunta por vez: emoji, enunciado, explicação e três opções em cartões. "Avançar" só libera depois de responder, e "Voltar" permite mudar a resposta. | Três minutos mesmo, dá para fazer agora. |  | E008 |
| S07 |  | Se recarrega a página, fecha a aba sem querer ou o celular descarta a página em segundo plano, volta à pergunta 1 com tudo em branco. | Perdi tudo? Vou ter que começar de novo? | O progresso vive só na memória da página, sem aviso nem retomada (E008, INV-04). | E008 |

##### Esperar o cálculo · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S07 | A07 | Na décima pergunta, "Avançar" dá lugar a "Ver meu resultado"; o botão mostra "Calculando…" enquanto o servidor calcula e grava. | Vamos ver. | Se a sessão caiu, a tela pede para "entrar de novo para salvar o resultado"; entrar leva ao quiz em branco e as respostas se perdem (E037, E008). Se a gravação falha, só resta tentar de novo. | E037, E008 |

##### Ler o resultado · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S08 |  | Lê "<Esporte> é o que mais combina com você.", a explicação da porcentagem e os três primeiros em cartões, cada um com porcentagem, motivo ("Bate com você em…") e curiosidade. | Faz sentido. Mas por que essa porcentagem? |  | E020, E036 |
| S08 |  | Desce por "Também combinam" (mais cinco), pelo convite de dupla do primeiro lugar, por "Seu perfil" nos seis eixos e por "Ficaram de fora". | E o esporte que eu tinha em mente, onde ficou? | As posições 9 a 20 não aparecem nem são mencionadas (E023). "Seu perfil" aqui são os eixos; no cabeçalho, o nome leva a outro "Seu perfil", o da conta (E028, OBJ-03). | E023, E028, E049 |

##### Avaliar · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S08 | A08 | Responde "Esse resultado faz sentido pra você?" com 👍, 🤔 ou 👎 e lê "Anotado. Obrigado — isso muda o modelo de verdade." | Legal que dá para opinar. | Se a gravação falhar, a tela não diz nada: o botão só não fica marcado (E017). | E017 |

##### Decidir o próximo passo · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S08 |  | No convite de dupla, lê "Sua primeira aula de <esporte> é de graça — e a de quem for com você também", o nome e o endereço de um local e o botão "Chamar dupla", que abre o WhatsApp. | E se eu for sozinho? E depois, marco onde? | O passo seguinte acontece fora do produto (WhatsApp e contato direto com o local), e o produto não fica sabendo se ele aconteceu (E050). | E049, E050 |
| S12 |  | Clica no nome de um esporte e vai à página dele, que tem o link para locais e, no fim, "Ver se combina com você". | Eu acabei de ver que combina. Por que ele quer que eu faça o quiz de novo? | A página do esporte não sabe do resultado e o botão final abre o quiz em branco (E021, E047, OBJ-01). | E021, E022, E047 |
| S08 |  | Ou clica em "Refazer o quiz", com o aviso de que o resultado fica no "seu histórico" (link para o perfil). | Vou testar respondendo diferente. |  | E020 |

####  · stages

| name | opportunities |
|---|---|
| Chegar | Dizer na landing que o resultado fica guardado na conta |
| Entrar | Mostrar o e-mail da conta onde ele puder ser conferido, Fazer as mensagens de link expirado e de senha trocada corresponderem à tela |
| Cair no quiz | Levar quem tem histórico ao resultado, ou avisar no quiz que ele existe (Q-PER-01) |
| Procurar o resultado | Dar ao histórico um caminho com nome (Q-JOR-04) |
| Refazer e comparar | Mostrar o que mudou entre duas tentativas (Q-OBJ-04) |

##### Chegar · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S01 |  | Vê a mesma landing de visitante da primeira vez, com Criar conta e Entrar. | Onde estava aquele resultado? | Nada indica a quem já tem conta que há algo guardado (E004). | E004 |

##### Entrar · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S03 | A02 | Entra com e-mail e senha. |  |  | E037 |
| S04 | A03 | Se esqueceu a senha, clica em "Esqueci minha senha", informa o e-mail e lê "Se existir conta para <e-mail>, o link de redefinição já está a caminho." | Com qual e-mail eu me cadastrei? | O e-mail da conta não aparece em nenhuma tela (E030). | E030 |
| S06 |  | Abre o link do e-mail. Se ele expirou ou já foi usado, volta a "Entrar" com "Peça um novo abaixo." | Pedir onde? | Abaixo só há o login; é preciso achar "Esqueci minha senha" de novo (E052). | E052 |
| S05 | A04 | Com o link válido, define a nova senha e é levado direto ao quiz. | Deu certo? | A confirmação "Senha alterada" existe no código e nunca aparece (E013, E014). | E013, E014 |

##### Cair no quiz · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S07 |  | Depois de entrar, de trocar a senha ou de clicar em "Ver se combina com você" numa página de esporte, cai na pergunta 1 de 10 em branco. | Perdi meu resultado? Tenho que responder tudo de novo? | O login não consulta o histórico e o quiz não avisa que há um resultado guardado (E037, E039, PER-01). | E037, E039, E021 |

##### Procurar o resultado · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S07 |  | Se desconfia, clica no próprio nome no cabeçalho, ao lado de "Comunidade". | Talvez esteja na minha conta. | O caminho para o histórico é o nome, sem rótulo; o único item de menu com nome é Comunidade (E048). | E048 |
| S10 |  | No perfil, passa por nome, bairro, cidade e ano, por "Seus grupos" (vazio para quem nunca entrou num) e só então chega a "Seus resultados". | Achei. | O histórico fica abaixo dos grupos (E051). | E051 |
| S08 |  | Clica em "Ver o resultado completo" e reencontra o resultado, com o convite de dupla. | Era isso. |  | E026, E049 |

##### Refazer e comparar · steps

| screen | action | does | thought | pain | evidence |
|---|---|---|---|---|---|
| S10 |  | Se refez o quiz sem achar o anterior, ganha um resultado novo. No histórico, lê que cada tentativa fica guardada para "ver se as suas respostas mudaram ou se foi o modelo". | Por que o primeiro lugar mudou? | Nem as respostas nem a versão do modelo aparecem em tela nenhuma (E024, E025, OBJ-04). | E024, E025 |
| S09 |  | Abre "Ver esta tentativa" e vê a antiga com o aviso "Esta não é a sua tentativa mais recente", sem o convite de dupla. | Então qual das duas vale? | O mesmo registro se chama resultado numa tela e tentativa na outra (E027, OBJ-02). | E027, E049 |

