# 06 · Fluxos de tarefa

> Gerado a partir de `data/06-fluxos.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Fluxos.

| Campo | Valor |
|---|---|
| Status | validado |
| Data | 2026-09-21 |
| Fontes | src/lib/supabase/middleware.ts, src/app/auth/callback/route.ts, src/features/auth/actions.ts, src/features/auth/components/*.tsx, src/features/locations/endereco.ts, src/features/quiz/actions.ts, src/features/quiz/components/*.tsx, src/app/(app)/**, src/app/(auth)/**, src/app/page.tsx, supabase/config.toml |

**Seis desvios de tarefas diferentes terminam no mesmo lugar, a pergunta 1 do quiz em branco: quando algo sai do caminho, o produto não devolve a pessoa ao que ela estava fazendo, devolve ao começo.**

Sete fluxos, um por tarefa-chave das jornadas: criar conta, chegar pelo esporte, responder o quiz, avaliar, voltar ao resultado, recuperar a senha e editar o perfil. O caminho feliz de cada um funciona e, no cadastro e no envio do quiz, os erros preservam o que foi digitado. O problema está nos desvios: sessão que cai, link vencido, senha trocada e até o link para trocar a senha levam ao destino padrão, `/quiz`, sem as respostas, sem aviso e sem o contexto de onde a pessoa vinha. Nada aqui vem de dado de uso: a frequência de cada ramo é desconhecida (E042).

| Número | O quê | Nota |
|---|---|---|
| 7 | fluxos detalhados | comunidade, locais e convite de dupla ficaram fora por decisão de escopo |
| 6 | desvios que terminam no quiz em branco | sessão no envio, avaliação sem sessão, link vencido com sessão, senha trocada, trocar senha logado e login com histórico |
| 6 | recusas possíveis só no endereço do cadastro | 3 do CEP e 3 do bairro, todas antes da primeira pergunta e todas com a senha apagada |
| 2 | becos sem saída | sessão expirada em Nova senha e o link de senha em Editar perfil |

## Achados

### FLX-01 · Seis desvios de tarefas diferentes terminam na pergunta 1 do quiz em branco

Severidade **alta** · comprovado no código · E037, E056, E080, E078, E013, E076

- **O que acontece:** O destino padrão depois de qualquer passagem pela conta é `/quiz` (E037). Chegam lá: quem perde a sessão ao enviar o quiz e entra de novo (F03, E056); quem avalia o resultado sem sessão, porque o redirecionamento não guarda de onde veio (F04, E080); quem abre um link de recuperação vencido num navegador ainda logado, sem ver o aviso (F06, E078); quem acaba de trocar a senha (F06, E013); quem clica para trocar a senha em Editar perfil (F07, E076); e quem entra tendo resultado guardado (F05).
- **Por que importa:** Em todos esses casos a pessoa estava no meio de outra coisa (salvar o resultado, avaliar, trocar a senha, rever o que já fez) e recebe dez perguntas em branco, sem nenhuma frase que explique por que está ali. O código já sabe para onde ela ia: o middleware guarda o destino em `proximo`, mas três desses caminhos não o usam.
- **O que isso causa:** É a mesma raiz de PER-01, JOR-02 e EMO-02, agora vista nos ramos de erro: não basta mudar o destino do login (Q-PER-01), é preciso decidir o que significa "voltar" depois de cada desvio (Q-FLX-01).

### FLX-02 · No cadastro, cada recusa custa um envio inteiro e a senha, e o conflito entre CEP e cidade é devolvido para a pessoa resolver

Severidade **alta** · comprovado no código · E054, E046, E085, E086, E084, E083

- **O que acontece:** O cadastro tem três camadas de recusa: o balão do navegador (E083), a validação do servidor com as seis recusas do endereço (E046) e as falhas do serviço de contas, que chegam como uma frase no topo sem campo destacado (E084). Em qualquer uma que passe pelo servidor, o formulário volta com a senha em branco (E054). Quando o CEP é de outra cidade, o servidor já sabe qual é, mas recusa com "Confira os dois" e marca só o campo de CEP (E085); se a pessoa corrigir a cidade, o bairro digitado é apagado (E086). Quem descobre que já tinha conta precisa achar "Entrar" no rodapé e digitar o e-mail de novo (E084).
- **Por que importa:** É o fluxo pelo qual passa todo estreante, antes da primeira pergunta. Cada volta ao formulário é um novo envio completo, e a recusa mais provável (o endereço) é num dado que o quiz não usa (EMO-01).
- **O que isso causa:** O pior momento do mapa de emoções (M04) acontece aqui e se repete a cada tentativa. Conferir CEP e cidade no próprio campo e manter a senha tiraria a maior parte das voltas sem decidir ainda se o endereço sai do cadastro (Q-EMO-01).

### FLX-03 · O quiz tem quatro saídas que apagam as respostas sem aviso e uma mensagem que promete salvar o que vai se perder

Severidade **alta** · comprovado no código · E008, E082, E056, E037

- **O que acontece:** Durante o quiz, o cabeçalho continua com o logo, "Comunidade", o próprio nome e Sair, e nenhum deles avisa antes de sair (E082); recarregar ou fechar a aba tem o mesmo efeito, porque as respostas só existem na memória da página (E008). No envio, se a sessão caiu, a tela diz "Entre de novo para salvar o resultado" sem link (E056); o único jeito de entrar é recarregar ou clicar no cabeçalho, e depois de entrar a pessoa volta à pergunta 1 (E037). Em contraste, a falha ao gravar mantém as respostas e deixa tentar de novo.
- **Por que importa:** São os pontos em que o estreante já investiu as dez respostas e está a um clique do pico do produto (EMO-03). A saída pelo cabeçalho não aparecia nas fases anteriores: são quatro links sempre visíveis numa tela que deveria ser uma tarefa fechada.
- **O que isso causa:** Cada saída acidental é um recomeço completo, e o banco não registra quem parou no meio (E043). A decisão de guardar as respostas (Q-JOR-03, Q-EMO-03) resolve os quatro casos de uma vez; sem ela, cada saída precisaria de aviso próprio.

### FLX-04 · Trocar a senha com sessão é um laço: o único caminho leva ao quiz

Severidade **média** · comprovado no código · E076, E037

- **O que acontece:** Editar perfil explica que "trocar a senha começa em recuperar senha" e aponta para `/recuperar-senha` (E076). Essa rota é reservada a quem não tem sessão, e o middleware manda quem está logado para `/quiz` (E037). A troca nem começa, e não há mensagem.
- **Por que importa:** Quem está logado e quer trocar a senha segue a instrução da própria tela e cai na pergunta 1 do quiz. O único caminho que funciona é sair (o que encerra a sessão em todos os aparelhos) e usar "Esqueci minha senha", que o produto não sugere.
- **O que isso causa:** Baixa frequência provável (hipótese, E042), mas é um beco criado pelo próprio texto de ajuda. A correção depende de escolher como a pessoa logada troca a senha (Q-FLX-02); o serviço de contas hoje permite trocar com a sessão ativa, sem pedir a senha atual.

### FLX-05 · A recuperação de senha tem dois becos, perde o e-mail duas vezes e termina sem confirmação

Severidade **média** · comprovado no código · E077, E052, E078, E079, E087, E088, E013, E014

- **O que acontece:** "Esqueci minha senha" abre um campo de e-mail vazio (E087). A confirmação de envio não diz que o link vale uma hora nem oferece reenviar (E088, E079). Com o link vencido, Entrar diz "Peça um novo abaixo", mas abaixo só há o login (E052); e se o navegador ainda tem sessão, o aviso nem aparece: a pessoa cai no quiz (E078). Em Nova senha, se a sessão de recuperação expira, a tela manda pedir um link novo sem oferecer link, e a única saída é o logo (E077). Quando dá certo, a pessoa vai ao quiz sem o aviso "Senha alterada", que existe e nunca é enviado (E013, E014).
- **Por que importa:** É o fluxo de quem já chega frustrado por ter esquecido a senha (P4). Três das mensagens apontam para algo que não está na tela, e o fim não diz se a troca funcionou.
- **O que isso causa:** Cada passo que falha empurra a pessoa de volta ao começo do fluxo, digitando o e-mail de novo. As correções são de tela e de texto, sem decisão de produto pendente (ver proposta de F06).

### FLX-06 · A avaliação não mostra que está enviando e, quando falha, confirma a escolha antiga

Severidade **baixa** · comprovado no código · E081, E017, E080

- **O que acontece:** Os botões 👍 🤔 👎 não mudam enquanto a avaliação é gravada (E081). Se a gravação falha, nada aparece (E017); se a pessoa estava trocando uma avaliação anterior, a antiga continua marcada com "Anotado. Obrigado — isso muda o modelo de verdade." (E081). Sem sessão, a avaliação se perde e a pessoa vai para Entrar e depois para o quiz (E080).
- **Por que importa:** A avaliação é a única voz da pessoa sobre o resultado (E063) e a única medida de qualidade do match. Uma confirmação que aparece quando nada foi gravado é pior do que nenhuma.
- **O que isso causa:** Avaliações perdidas não deixam rastro na tela nem no banco; só no log do servidor. Em números absolutos é raro, mas distorce a métrica que o produto usa para corrigir o modelo.

## Decisões em aberto

### Q-FLX-01 · Depois de um desvio pela conta (sessão que caiu, link, troca de senha), a pessoa deve voltar à tela em que estava, com o que já tinha feito?

FLX-01: seis desvios terminam no quiz em branco. Três deles (avaliação sem sessão, link vencido, senha trocada) nem guardam o destino. Relaciona-se a Q-PER-01 (destino de quem entra com histórico) e Q-EMO-03 (respostas do quiz na sessão que cai).

- Voltar à tela de origem em todos os desvios, com o destino guardado
- Voltar à tela de origem e também restaurar o que estava em andamento (respostas, avaliação) ← **decidido**
- Manter o destino padrão e só explicar, na chegada, por que a pessoa está ali

### Q-FLX-02 · Como quem está logado troca a senha?

FLX-04: o link de Editar perfil leva a uma rota que o middleware fecha para quem tem sessão. O serviço de contas hoje permite trocar a senha com a sessão ativa, sem pedir a atual.

- Editar perfil leva direto a Nova senha, que já exige sessão
- Abrir a recuperação por e-mail também para quem está logado
- Tela própria que pede a senha atual antes da nova

### Q-FLX-03 · Quando o CEP é de uma cidade e a pessoa escolheu outra, quem decide?

FLX-02: o servidor já sabe a cidade do CEP e recusa o envio pedindo que a pessoa confira os dois campos. Só faz sentido se o endereço continuar no cadastro (Q-EMO-01).

- O sistema ajusta a cidade pela do CEP e avisa
- O campo oferece "Usar <cidade do CEP>" antes do envio
- Pedir só o CEP e deduzir a cidade dele ← **decidido**
- Manter a recusa como está

## Para as próximas fases

- 07 · Telas: estados que os fluxos pedem em cada tela. S02: senha mantida e CEP conferido no campo antes do envio (F01). S07: retomada das respostas e link de Entrar no erro de sessão (F03). S08: estado de envio e erro da avaliação (F04). S03: botão "Pedir novo link" quando há aviso de link (F06). S04: e-mail herdado de Entrar e validade do link na confirmação (F06). S05: link para pedir novo link no erro de sessão e confirmação "Senha alterada" (F06). S11: texto da cidade coerente com o do endereço e link de senha que funcione (F07).
- 07 · Telas: o cabeçalho durante o quiz (FLX-03) precisa de tratamento próprio se a moldura única da fase 05 for adotada.
- Discussão: Q-FLX-01 fecha junto com Q-PER-01 e Q-EMO-03; Q-FLX-03 só existe se Q-EMO-01 mantiver o endereço no cadastro; Q-FLX-02 é independente e pequena.

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E008 | `src/features/quiz/components/quiz.tsx:15-18` | Passo e respostas do quiz vivem em `useState` | Bastidor |
| E013 | `src/features/auth/actions.ts:289-290` | Depois de definir a nova senha, redireciona para `/quiz` | Sim |
| E014 | `src/features/auth/mensagens.ts:12` | Mensagem "Senha alterada. Entre com a nova." definida | Bastidor |
| E017 | `src/features/quiz/actions.ts:125-128` | Falha ao gravar a avaliação 👍/🤔/👎 só vai para o log | Bastidor |
| E037 | `src/features/auth/proximo.ts:5` | `DESTINO_PADRAO = '/quiz'`: é para onde vai quem acabou de entrar ou de criar conta sem destino guardado (`src/features/auth/actions.ts:241` e `:124`), e quem tem sessão e abre uma tela de entrada | Bastidor |
| E046 | `src/features/locations/endereco.ts:88-110` | O CEP é recusado se estiver mal escrito, se for de fora de Vitória, Vila Velha, Cariacica ou Serra ("as cidades que pesquisamos", linha 39-40) ou se não bater com a cidade escolhida ("Esse CEP é de X, e você escolheu Y. Confira os dois.") | Sim |
| E052 | `src/features/auth/mensagens.ts:10-11` | Com link de e-mail expirado ou inválido, `/entrar` mostra "Peça um novo abaixo."; abaixo há só o formulário de login e o link "Esqueci minha senha" (`src/features/auth/components/formulario-entrar.tsx:69-74`) | Sim |
| E054 | `src/features/auth/actions.ts:61-70` | Os valores devolvidos em qualquer erro do cadastro não incluem a senha, e o campo de senha não tem valor inicial | Sim |
| E056 | `src/features/quiz/actions.ts:60-65` | Sem sessão no envio, o quiz mostra "Sua sessão expirou. Entre de novo para salvar o resultado.", sem link; se a gravação falha, mostra "Não foi possível salvar seu resultado agora. Tente de novo em instantes." (linhas 78-83) e as respostas continuam marcadas | Sim |
| E076 | `src/app/(app)/perfil/editar/page.tsx:51-56` | Editar perfil diz que "trocar a senha começa em recuperar senha", com link para `/recuperar-senha`; essa rota está entre as de entrada, e o middleware manda quem tem sessão para `/quiz` (`src/lib/supabase/middleware.ts:35` e `:101-106`) | Sim |
| E077 | `src/features/auth/actions.ts:315-320` | Em Nova senha, sem sessão no envio, a tela mostra "Sua sessão de recuperação expirou. Peça um link novo."; o formulário não tem nenhum link (`src/features/auth/components/formulario-nova-senha.tsx:14-48`) | Sim |
| E078 | `src/app/auth/callback/route.ts:25-28` | Link de e-mail expirado ou inválido redireciona para `/entrar?erro=<código>`, sem destino (`route.ts:52-57`); se o navegador ainda tem sessão, o middleware tira a pessoa de `/entrar` e a manda ao quiz (`src/lib/supabase/middleware.ts:101-106`) | Bastidor |
| E079 | `supabase/config.toml:267` | `otp_expiry = 3600`: o link de recuperação vale uma hora | Bastidor |
| E080 | `src/features/quiz/actions.ts:116` | Avaliar o resultado sem sessão redireciona para `/entrar`, sem `proximo` | Bastidor |
| E081 | `src/features/quiz/components/avaliacao.tsx:36-61` | Os botões 👍 🤔 👎 não têm estado de envio; "Anotado. Obrigado…" aparece sempre que a tentativa já tem uma avaliação gravada (linhas 57-61) | Sim |
| E082 | `src/app/(app)/layout.tsx:25-50` | Durante o quiz, o cabeçalho mantém o logo, "Comunidade", o próprio nome e Sair; nenhum arquivo de `src` usa `beforeunload` nem guarda as respostas no navegador | Sim |
| E083 | `src/features/auth/components/formulario-cadastro.tsx:69-117` | Os campos do cadastro têm `required`, `minLength={8}` na senha, `type="email"` e `min`/`max` no ano; o CEP e o bairro também são `required` (`campo-de-endereco.tsx:106` e `:118`) | Sim |
| E084 | `src/features/auth/actions.ts:170-186` | Falhas do serviço de contas no cadastro viram uma mensagem única no topo ("Esse e-mail já tem conta. Entre em vez de criar outra.", "Escolha uma senha mais forte.", "Muitas tentativas seguidas…", "O cadastro está temporariamente fechado."), sem campo destacado (linha 115); o link "Já tem conta? Entrar" leva o destino, mas não o e-mail (`formulario-cadastro.tsx:152-160`) | Sim |
| E085 | `src/features/locations/endereco.ts:104-110` | Quando o CEP é de outra cidade, o servidor já sabe qual é (`ponto.cidade`), mas recusa com "Confira os dois" e marca só o campo de CEP (`campo: 'cep'`); o comentário diz "Quem decide é a pessoa" | Sim |
| E086 | `src/features/auth/components/campo-de-endereco.tsx:61-65` | Trocar a cidade apaga o bairro já digitado | Sim |
| E087 | `src/features/auth/components/formulario-entrar.tsx:71` | "Esqueci minha senha" leva a `/recuperar-senha` sem o e-mail digitado nem o destino; o campo de e-mail da recuperação começa vazio (`formulario-recuperar-senha.tsx:46-56`) | Sim |
| E088 | `src/features/auth/components/formulario-recuperar-senha.tsx:18-32` | Depois de pedir o link, a tela mostra "Confira seu e-mail", a frase "Se existir conta para <e-mail>…" e só "Voltar para a entrada" | Sim |

## Dados da fase

- **scope:** Sete fluxos das jornadas da fase 03. Comunidade, locais e convite de dupla ficaram sem fluxo dedicado, por decisão de escopo (as fases 00 e 01 são anteriores a eles); quando um passo toca uma dessas rotas, ela aparece pelo endereço. Os passos descrevem o código atual.

### flows

| id | name | profile | trigger | proposed |
|---|---|---|---|---|
| F01 | Criar conta pela landing e chegar à primeira pergunta | P1 | Na landing, sem sessão, clica em "Criar conta". | … |
| F02 | Chegar por uma página de esporte e começar o quiz | P2 | Numa página de esporte, sem sessão, clica em "Ver se combina com você" (fim da página) ou "Fazer o quiz" (cabeçalho). |  |
| F03 | Responder o quiz e ver o primeiro resultado | P3 | Chega à pergunta 1 logo depois de criar a conta. | … |
| F04 | Avaliar o resultado | P3 | No resultado, responde "Esse resultado faz sentido pra você?" com 👍, 🤔 ou 👎. | … |
| F05 | Voltar dias depois para rever o resultado | P4 | Abre o Sportify para rever o esporte que o resultado indicou. | … |
| F06 | Recuperar a senha pelo e-mail | P4 | Em Entrar, clica em "Esqueci minha senha". | … |
| F07 | Editar o perfil e tentar trocar a senha com sessão | P4 | No perfil, clica em "Editar perfil". |  |

#### Criar conta pela landing e chegar à primeira pergunta · steps

| id | type | label | screen | evidence | next |
|---|---|---|---|---|---|
| 1 | screen | Landing sem sessão: "Criar conta" e "Entrar" | S01 | E004 | … |
| 2 | screen | Criar conta: "Seis campos e você já pode fazer o quiz" | S02 | E044 | … |
| 3 | action | Preenche nome, e-mail, senha, ano de nascimento, cidade e, em "De onde você sai", o CEP ou (em "Não sei meu CEP") o bairro, que só libera depois da cidade | S02 | E044, E045, E086 | … |
| 4 | decision | O navegador aceita os campos? (obrigatórios, e-mail, senha com 8 ou mais, ano entre 1900 e 2020) | S02 | E083 | … |
| 5 | system | O servidor valida os cinco campos e resolve o endereço mesmo que outro campo já tenha falhado (A01) | S02 | E053 | … |
| 6 | decision | Campos e endereço válidos? | S02 | E046 | … |
| 7 | screen | O formulário volta com "Confira os campos destacados.", o erro embaixo de cada campo, os valores mantidos e a senha em branco; no conflito de cidade, só o CEP fica marcado | S02 | E053, E054, E085 | … |
| 8 | system | Cria a conta no serviço de contas, com os dados do perfil | S02 | E018 | … |
| 9 | decision | O serviço aceitou? | S02 | … | … |
| 10 | screen | Uma frase no topo, sem campo destacado e com a senha em branco: "Esse e-mail já tem conta. Entre em vez de criar outra.", "Escolha uma senha mais forte.", "Muitas tentativas seguidas…", "O cadastro está temporariamente fechado." ou "Não foi possível criar a conta agora…" | S02 | E084, E054 | … |
| 11 | system | Redireciona para o destino guardado; vindo da landing, `/quiz` | S02 | E018, E037 | … |
| 12 | end | Entrar, com o destino guardado e o e-mail em branco; segue como em F05 | S03 | E084 |  |
| 13 | end | Pergunta 1 de 10, sem confirmação de que a conta foi criada | S07 | E039 |  |

##### Landing sem sessão: "Criar conta" e "Entrar" · next

| to | condition |
|---|---|
| 2 | clica em Criar conta |

##### Criar conta: "Seis campos e você já pode fazer o quiz" · next

| to | condition |
|---|---|
| 3 |  |

##### Preenche nome, e-mail, senha, ano de nascimento, cidade e, em "De onde você sai", o CEP ou (em "Não sei meu CEP") o bairro, que só libera depois da cidade · next

| to | condition |
|---|---|
| 4 | clica em Criar conta |

##### O navegador aceita os campos? (obrigatórios, e-mail, senha com 8 ou mais, ano entre 1900 e 2020) · next

| to | condition |
|---|---|
| 5 | sim |
| 3 | não: balão do navegador no primeiro campo inválido; nada é enviado |

##### O servidor valida os cinco campos e resolve o endereço mesmo que outro campo já tenha falhado (A01) · next

| to | condition |
|---|---|
| 6 |  |

##### Campos e endereço válidos? · next

| to | condition |
|---|---|
| 8 | sim |
| 7 | não: CEP mal escrito, de fora das quatro cidades ou de cidade diferente da escolhida; bairro sem cidade, vazio ou fora da lista; ou outro campo inválido |

##### O formulário volta com "Confira os campos destacados.", o erro embaixo de cada campo, os valores mantidos e a senha em branco; no conflito de cidade, só o CEP fica marcado · next

| to | condition |
|---|---|
| 3 | corrige e digita a senha de novo |

##### Cria a conta no serviço de contas, com os dados do perfil · next

| to | condition |
|---|---|
| 9 |  |

##### O serviço aceitou? · next

| to | condition |
|---|---|
| 11 | sim: a conta nasce ativa, com sessão, sem confirmação de e-mail |
| 10 | não |

##### Uma frase no topo, sem campo destacado e com a senha em branco: "Esse e-mail já tem conta. Entre em vez de criar outra.", "Escolha uma senha mais forte.", "Muitas tentativas seguidas…", "O cadastro está temporariamente fechado." ou "Não foi possível criar a conta agora…" · next

| to | condition |
|---|---|
| 3 | tenta de novo |
| 12 | e-mail já tem conta: acha "Já tem conta? Entrar" no rodapé |

##### Redireciona para o destino guardado; vindo da landing, `/quiz` · next

| to | condition |
|---|---|
| 13 |  |

#### Criar conta pela landing e chegar à primeira pergunta · issues

| step | kind | text | evidence |
|---|---|---|---|
| 7 | perda de contexto | Toda recusa que passa pelo servidor devolve a senha em branco: corrigir um CEP custa digitar a senha de novo. | E054 |
| 7 | decisão empurrada | No CEP de outra cidade, o servidor sabe qual é a cidade certa e pede que a pessoa confira os dois campos; só o CEP fica marcado, embora o erro possa estar na cidade. | E085, E046 |
| 3 | perda de contexto | Corrigir a cidade depois de uma recusa apaga o bairro já escolhido. | E086 |
| 4 | ramo sem mensagem do produto | A primeira camada de recusa é o balão do navegador, com texto e estilo dele; a segunda, do servidor, fala com a voz do produto. São duas linguagens de erro no mesmo formulário. | E083 |
| 10 | perda de contexto | "Esse e-mail já tem conta" não traz link, e o link do rodapé leva a Entrar sem o e-mail digitado. | E084 |
| 13 | fim sem confirmação | O fluxo termina na pergunta 1 sem dizer que a conta foi criada nem quanto falta até o resultado. | E039 |

#### Criar conta pela landing e chegar à primeira pergunta · proposed

- **summary:** Mesmo caminho, com as recusas resolvidas no próprio campo e sem custar a senha. Não decide se o endereço sai do cadastro (Q-EMO-01) nem quem resolve o conflito de cidade (Q-FLX-03).

##### steps

| id | type | label | screen | next |
|---|---|---|---|---|
| 1 | screen | Criar conta | S02 | … |
| 2 | action | Preenche os campos; CEP e cidade são conferidos ao sair do campo, com o aviso no campo certo | S02 | … |
| 3 | decision | O servidor aceitou? | S02 | … |
| 4 | screen | Erros no campo, com todos os valores mantidos, inclusive a senha; "e-mail já tem conta" traz o link para Entrar com o e-mail preenchido | S02 | … |
| 5 | end | Quiz, com uma linha dizendo que a conta foi criada e quanto falta até o resultado | S07 |  |

###### Criar conta · next

| to | condition |
|---|---|
| 2 |  |

###### Preenche os campos; CEP e cidade são conferidos ao sair do campo, com o aviso no campo certo · next

| to | condition |
|---|---|
| 3 | envia |

###### O servidor aceitou? · next

| to | condition |
|---|---|
| 5 | sim |
| 4 | não |

###### Erros no campo, com todos os valores mantidos, inclusive a senha; "e-mail já tem conta" traz o link para Entrar com o e-mail preenchido · next

| to | condition |
|---|---|
| 2 | corrige só o que foi recusado |


##### changes

| step | text | why |
|---|---|---|
| 2 | Conferir CEP e cidade antes do envio. | D01: a recusa do endereço é o pior momento do estreante (EMO-01), e hoje só aparece depois de um envio completo. |
| 4 | Manter a senha (ou o que der para manter) quando o formulário volta com erro. | D02, FLX-02: toda recusa custa a senha digitada (E054). |
| 4 | Transformar "Entre em vez de criar outra" em link, com o e-mail preenchido. | FLX-02: quem já tinha conta digita o e-mail duas vezes (E084). |
| 5 | Confirmar a conta criada na chegada ao quiz. | Fim de fluxo sem confirmação (E039); implicação da jornada de P1. |


#### Chegar por uma página de esporte e começar o quiz · steps

| id | type | label | screen | evidence | next |
|---|---|---|---|---|---|
| 1 | screen | Página do esporte, com a moldura pública (logo e "Fazer o quiz") | S12 | E047, E066 | … |
| 2 | system | Sem sessão em `/quiz`, o middleware manda a `/entrar?proximo=/quiz`; o esporte não vai junto | S12 | E041, E047 | … |
| 3 | screen | Entrar: e-mail, senha e "Seu resultado do quiz fica na conta, não no navegador."; a moldura só tem o logo | S03 | E041, E059, E073 | … |
| 4 | decision | Já tem conta? | S03 | … | … |
| 5 | action | Entra com e-mail e senha, com os ramos de erro de F05 | S03 | E064 | … |
| 6 | screen | Criar conta, com `proximo=/quiz` preservado | S02 | E041 | … |
| 7 | action | Preenche os seis campos, com os mesmos ramos de recusa de F01 | S02 | E044, E046 | … |
| 8 | end | Pergunta 1 de 10, igual à de quem veio da landing; nem o quiz nem o resultado sabem de que esporte a pessoa veio | S07 | E047, E023 |  |

##### Página do esporte, com a moldura pública (logo e "Fazer o quiz") · next

| to | condition |
|---|---|
| 2 | clica num dos dois botões |

##### Sem sessão em `/quiz`, o middleware manda a `/entrar?proximo=/quiz`; o esporte não vai junto · next

| to | condition |
|---|---|
| 3 |  |

##### Entrar: e-mail, senha e "Seu resultado do quiz fica na conta, não no navegador."; a moldura só tem o logo · next

| to | condition |
|---|---|
| 4 |  |

##### Já tem conta? · next

| to | condition |
|---|---|
| 5 | sim |
| 6 | não: acha "Ainda não tem conta? Criar conta" no rodapé |

##### Entra com e-mail e senha, com os ramos de erro de F05 · next

| to | condition |
|---|---|
| 8 | entrou: vai ao destino `/quiz` |

##### Criar conta, com `proximo=/quiz` preservado · next

| to | condition |
|---|---|
| 7 |  |

##### Preenche os seis campos, com os mesmos ramos de recusa de F01 · next

| to | condition |
|---|---|
| 8 | conta criada |
| 6 | recusa (ver F01) |

#### Chegar por uma página de esporte e começar o quiz · issues

| step | kind | text | evidence |
|---|---|---|---|
| 2 | perda de contexto | O link e o destino guardado são só `/quiz`: o esporte que trouxe a pessoa se perde no primeiro clique. | E047 |
| 3 | passo que não entrega nada | Quem nunca teve conta recebe uma tela de login e precisa achar o convite no rodapé; são duas telas de conta antes da primeira pergunta. | E041 |
| 3 | beco sem saída | Em Entrar e em Criar conta, a moldura só tem o logo, que leva à landing: não há caminho de volta ao esporte além do botão do navegador. | E073 |
| 8 | perda de contexto | Se o esporte de origem ficar fora das oito posições exibidas, ele não aparece no resultado. | E023 |

#### Responder o quiz e ver o primeiro resultado · steps

| id | type | label | screen | evidence | next |
|---|---|---|---|---|---|
| 1 | screen | "Pergunta N de 10", barra de progresso, enunciado e três opções; o cabeçalho mostra logo, Comunidade, o próprio nome e Sair | S07 | E055, E082 | … |
| 2 | action | Escolhe uma opção; "Avançar" só libera depois disso | S07 | E055 | … |
| 3 | decision | O que acontece em seguida? | S07 | … | … |
| 4 | system | As respostas só existiam na memória da página: tudo volta à pergunta 1, sem aviso | S07 | E008 | … |
| 5 | end | Sai do quiz sem confirmação; as respostas se perdem e voltar é recomeçar | /comunidade, S10 ou S01 | E082, E008 |  |
| 6 | system | "Calculando…": o servidor valida as respostas, confere a sessão, calcula o match e grava a tentativa (A07) | S07 | … | … |
| 7 | decision | Como terminou o envio? | S07 | … | … |
| 8 | end | Resultado: "<Esporte> é o que mais combina com você.", pódio, "Também combinam", convite de dupla, eixos, avaliação e "Refazer o quiz" | S08 | E057, E020, E049 |  |
| 9 | screen | "Sua sessão expirou. Entre de novo para salvar o resultado.", sem link; as respostas continuam marcadas | S07 | E056 | … |
| 10 | screen | "Não foi possível salvar seu resultado agora. Tente de novo em instantes.", com as respostas mantidas | S07 | E056 | … |
| 11 | screen | Mensagem geral de validação no topo | S07 | … | … |
| 12 | system | O middleware manda a Entrar com o destino da rota atual; depois de entrar, a pessoa volta ao quiz em branco (ou ao perfil, se clicou no nome) | S03 | E001, E037, E008 | … |

##### "Pergunta N de 10", barra de progresso, enunciado e três opções; o cabeçalho mostra logo, Comunidade, o próprio nome e Sair · next

| to | condition |
|---|---|
| 2 |  |

##### Escolhe uma opção; "Avançar" só libera depois disso · next

| to | condition |
|---|---|
| 3 |  |

##### O que acontece em seguida? · next

| to | condition |
|---|---|
| 1 | Avançar ou Voltar, antes da décima |
| 4 | recarrega, fecha a aba ou o celular descarta a página |
| 5 | clica no logo, em Comunidade, no próprio nome ou em Sair |
| 6 | na décima, clica em "Ver meu resultado" |

##### As respostas só existiam na memória da página: tudo volta à pergunta 1, sem aviso · next

| to | condition |
|---|---|
| 1 | recomeça |

##### "Calculando…": o servidor valida as respostas, confere a sessão, calcula o match e grava a tentativa (A07) · next

| to | condition |
|---|---|
| 7 |  |

##### Como terminou o envio? · next

| to | condition |
|---|---|
| 8 | gravou |
| 9 | sessão expirada |
| 10 | falha ao gravar |
| 11 | resposta faltando (só burlando a navegação) |

##### "Sua sessão expirou. Entre de novo para salvar o resultado.", sem link; as respostas continuam marcadas · next

| to | condition |
|---|---|
| 12 | recarrega ou clica no cabeçalho para entrar |

##### "Não foi possível salvar seu resultado agora. Tente de novo em instantes.", com as respostas mantidas · next

| to | condition |
|---|---|
| 6 | tenta de novo |

##### Mensagem geral de validação no topo · next

| to | condition |
|---|---|
| 1 |  |

##### O middleware manda a Entrar com o destino da rota atual; depois de entrar, a pessoa volta ao quiz em branco (ou ao perfil, se clicou no nome) · next

| to | condition |
|---|---|
| 1 | responde as dez de novo |

#### Responder o quiz e ver o primeiro resultado · issues

| step | kind | text | evidence |
|---|---|---|---|
| 4 | perda de contexto | Recarregar ou perder a aba apaga as dez respostas, sem aviso nem retomada. | E008 |
| 5 | perda de contexto | Quatro links do cabeçalho saem do quiz sem perguntar; nenhum arquivo avisa antes de descartar as respostas. | E082 |
| 9 | ramo sem saída | A mensagem de sessão expirada manda entrar de novo, mas não tem link; a pessoa precisa descobrir que recarregar leva a Entrar. | E056 |
| 12 | loop | A mensagem promete salvar o resultado; o caminho que ela indica leva à pergunta 1 em branco. | E056, E037 |

#### Responder o quiz e ver o primeiro resultado · proposed

- **summary:** As respostas sobrevivem até o envio, e a sessão que cai no envio leva a Entrar e de volta ao envio. O mecanismo (navegador ou servidor) é Q-JOR-03 e Q-EMO-03; a forma do fluxo é a mesma nos dois.

##### steps

| id | type | label | screen | next |
|---|---|---|---|---|
| 1 | screen | Pergunta N de 10, retomando da última respondida | S07 | … |
| 2 | decision | O que acontece? | S07 | … |
| 3 | system | As respostas estão guardadas; a pessoa volta à pergunta em que parou | S07 | … |
| 4 | decision | Como terminou o envio? | S07 | … |
| 5 | screen | Entrar, com o aviso de que as respostas estão guardadas | S03 | … |
| 6 | system | Volta ao quiz com as dez respostas e reenvia | S07 | … |
| 7 | end | Resultado | S08 |  |

###### Pergunta N de 10, retomando da última respondida · next

| to | condition |
|---|---|
| 2 |  |

###### O que acontece? · next

| to | condition |
|---|---|
| 1 | avança ou volta |
| 3 | recarrega ou sai e volta depois |
| 4 | envia na décima |

###### As respostas estão guardadas; a pessoa volta à pergunta em que parou · next

| to | condition |
|---|---|
| 1 |  |

###### Como terminou o envio? · next

| to | condition |
|---|---|
| 7 | gravou |
| 5 | sessão expirada |
| 4 | falha ao gravar: tenta de novo, respostas mantidas |

###### Entrar, com o aviso de que as respostas estão guardadas · next

| to | condition |
|---|---|
| 6 | entra |

###### Volta ao quiz com as dez respostas e reenvia · next

| to | condition |
|---|---|
| 7 |  |


##### changes

| step | text | why |
|---|---|---|
| 3 | Guardar as respostas até o envio e retomar de onde parou. | D04, FLX-03: é a zona de abandono do mapa de emoções (M07–M08), e resolve de uma vez recarregar e sair pelo cabeçalho. |
| 5 | Na sessão expirada, levar a Entrar com o destino e voltar ao envio com as respostas. | D04, FLX-01: a mensagem atual promete salvar e o caminho apaga. |


#### Avaliar o resultado · steps

| id | type | label | screen | evidence | next |
|---|---|---|---|---|---|
| 1 | screen | Bloco de avaliação com três botões e "Dá para mudar de ideia depois" | S08 | E063 | … |
| 2 | action | Clica numa opção; o botão não mostra que está enviando (A08) | S08 | E081 | … |
| 3 | decision | Tem sessão? | S08 | … | … |
| 4 | system | Grava a avaliação na tentativa e atualiza resultado, tentativa e perfil | S08 | … | … |
| 5 | decision | Gravou? | S08 | … | … |
| 6 | end | Botão marcado e "Anotado. Obrigado — isso muda o modelo de verdade." | S08 | E063 |  |
| 7 | system | Redireciona a `/entrar` sem destino guardado; depois de entrar, a pessoa vai ao quiz em branco e a avaliação não foi gravada | S03 | E080, E037 | … |
| 8 | end | Nada na tela: sem avaliação anterior, nenhum botão marcado; com avaliação anterior, a antiga continua marcada, com "Anotado" | S08 | E017, E081 |  |
| 9 | end | Pergunta 1 do quiz | S07 | E037 |  |

##### Bloco de avaliação com três botões e "Dá para mudar de ideia depois" · next

| to | condition |
|---|---|
| 2 |  |

##### Clica numa opção; o botão não mostra que está enviando (A08) · next

| to | condition |
|---|---|
| 3 |  |

##### Tem sessão? · next

| to | condition |
|---|---|
| 4 | sim |
| 7 | não |

##### Grava a avaliação na tentativa e atualiza resultado, tentativa e perfil · next

| to | condition |
|---|---|
| 5 |  |

##### Gravou? · next

| to | condition |
|---|---|
| 6 | sim |
| 8 | não |

##### Redireciona a `/entrar` sem destino guardado; depois de entrar, a pessoa vai ao quiz em branco e a avaliação não foi gravada · next

| to | condition |
|---|---|
| 9 | entra |

#### Avaliar o resultado · issues

| step | kind | text | evidence |
|---|---|---|---|
| 2 | ramo sem mensagem | Nada muda enquanto a avaliação é gravada; um segundo clique envia de novo. | E081 |
| 8 | ramo sem mensagem | A falha só vai para o log, e numa troca de avaliação a tela confirma a escolha antiga. | E017, E081 |
| 7 | perda de contexto | O desvio para Entrar não guarda de onde a pessoa veio: ela não volta ao resultado e a avaliação se perde. | E080 |

#### Avaliar o resultado · proposed

- **summary:** A avaliação mostra que está sendo gravada, diz quando falhou e sobrevive a uma sessão que caiu.

##### steps

| id | type | label | screen | next |
|---|---|---|---|---|
| 1 | action | Clica numa opção; o botão mostra que está gravando | S08 | … |
| 2 | decision | Gravou? | S08 | … |
| 3 | end | Botão marcado e "Anotado" | S08 |  |
| 4 | screen | "Não salvamos sua avaliação. Tente de novo.", com a escolha feita ainda visível | S08 | … |
| 5 | screen | Entrar, com o resultado de origem como destino | S03 | … |
| 6 | end | De volta ao mesmo resultado, para avaliar de novo | S08 |  |

###### Clica numa opção; o botão mostra que está gravando · next

| to | condition |
|---|---|
| 2 |  |

###### Gravou? · next

| to | condition |
|---|---|
| 3 | sim |
| 4 | falhou |
| 5 | sem sessão |

###### "Não salvamos sua avaliação. Tente de novo.", com a escolha feita ainda visível · next

| to | condition |
|---|---|
| 1 | tenta de novo |

###### Entrar, com o resultado de origem como destino · next

| to | condition |
|---|---|
| 6 | entra |


##### changes

| step | text | why |
|---|---|---|
| 1 | Estado de envio nos três botões. | FLX-06: hoje nada muda durante a gravação (E081). |
| 4 | Mensagem de falha no lugar do silêncio. | D07, FLX-06: a promessa "isso muda o modelo" só deve aparecer quando for verdade. |
| 5 | Guardar o resultado de origem no desvio para Entrar. | FLX-01: é um dos seis desvios que terminam no quiz (E080). |


#### Voltar dias depois para rever o resultado · steps

| id | type | label | evidence | screen | next |
|---|---|---|---|---|---|
| 1 | decision | Ainda tem sessão neste navegador? | E060 | … | … |
| 2 | screen | Landing de visitante: "Criar conta" e "Entrar"; nada fala de resultado guardado | E004 | S01 | … |
| 3 | screen | Entrar: "Seu resultado do quiz fica na conta, não no navegador." | E059 | S03 | … |
| 4 | action | Digita e-mail e senha (A02) | … | S03 | … |
| 5 | decision | Entrou? | … | S03 | … |
| 6 | screen | "E-mail ou senha incorretos." (também quando o serviço falha), com o e-mail mantido e a senha em branco | E064 | S03 | … |
| 8 | end | Segue F06 | E087 | S04 |  |
| 9 | screen | Landing com sessão: "Olá, <nome>. Dez perguntas…", só "Fazer o quiz" e Sair | E038 | S01 | … |
| 10 | screen | Pergunta 1 de 10 em branco; nada diz que há um resultado guardado | E037, E039 | S07 | … |
| 11 | decision | Percebe que o resultado está no perfil? | … | S07 | … |
| 12 | screen | Perfil: dados da conta, "Seus grupos" e só então "Seus resultados", com o pódio de cada tentativa | E051, E061 | S10 | … |
| 13 | end | Reencontra o resultado atual | E061 | S08 |  |
| 14 | end | Ganha um resultado novo; o anterior vira item do histórico, sem explicação da diferença | E062, E025 | S08 |  |

##### Ainda tem sessão neste navegador? · next

| to | condition |
|---|---|
| 2 | não |
| 9 | sim (provável no mesmo aparelho) |

##### Landing de visitante: "Criar conta" e "Entrar"; nada fala de resultado guardado · next

| to | condition |
|---|---|
| 3 | clica em Entrar |

##### Entrar: "Seu resultado do quiz fica na conta, não no navegador." · next

| to | condition |
|---|---|
| 4 |  |

##### Digita e-mail e senha (A02) · next

| to | condition |
|---|---|
| 5 |  |

##### Entrou? · next

| to | condition |
|---|---|
| 10 | sim: vai ao destino padrão, `/quiz` |
| 6 | não |
| 8 | esqueceu a senha: clica em "Esqueci minha senha" |

##### "E-mail ou senha incorretos." (também quando o serviço falha), com o e-mail mantido e a senha em branco · next

| to | condition |
|---|---|
| 4 | tenta de novo |
| 8 | desiste da senha |

##### Landing com sessão: "Olá, <nome>. Dez perguntas…", só "Fazer o quiz" e Sair · next

| to | condition |
|---|---|
| 10 | clica em Fazer o quiz |

##### Pergunta 1 de 10 em branco; nada diz que há um resultado guardado · next

| to | condition |
|---|---|
| 11 |  |

##### Percebe que o resultado está no perfil? · next

| to | condition |
|---|---|
| 12 | sim: clica no próprio nome, sem rótulo, ao lado de Comunidade |
| 14 | não: responde de novo |

##### Perfil: dados da conta, "Seus grupos" e só então "Seus resultados", com o pódio de cada tentativa · next

| to | condition |
|---|---|
| 13 | rola e clica em "Ver o resultado completo" |

#### Voltar dias depois para rever o resultado · issues

| step | kind | text | evidence |
|---|---|---|---|
| 5 | decisão empurrada | O sistema sabe se a pessoa tem tentativa (usa isso no perfil e em `/resultado`), mas o login manda todos ao quiz; é a pessoa quem precisa decidir procurar o resultado. | E037, E040, E016 |
| 10 | passo que não entrega nada | A promessa de Entrar ("seu resultado fica na conta") é seguida da pergunta 1 em branco. | E059, E039 |
| 6 | ramo sem mensagem | Falha do serviço aparece como senha errada, e empurra para a recuperação sem necessidade. | E064 |
| 12 | perda de contexto | O caminho até o histórico é um nome sem rótulo e uma rolagem além dos grupos. | E048, E051 |
| 9 | beco sem saída | Com sessão, a landing não tem cabeçalho e só oferece o quiz: perfil e resultado ficam a dois cliques, passando pelo quiz. | E038, E065 |

#### Voltar dias depois para rever o resultado · proposed

- **summary:** O resultado ganha item próprio na navegação, visível também na landing, como recomenda a fase 05 (N1, N6). O destino do login continua em aberto (Q-PER-01), mas deixa de ser o único caminho.

##### steps

| id | type | label | screen | next |
|---|---|---|---|---|
| 1 | decision | Tem sessão? | … | … |
| 2 | screen | Entrar, pelo cabeçalho de qualquer tela | S03 | … |
| 3 | action | Entra; falha do serviço tem mensagem própria | S03 | … |
| 4 | decision | Tem tentativa? (destino definido por Q-PER-01) | … | … |
| 5 | screen | Qualquer tela com a moldura única, com o item "Seu resultado" | … | … |
| 6 | end | Resultado atual, com o histórico a um clique | S08 |  |

###### Tem sessão? · next

| to | condition |
|---|---|
| 2 | não |
| 5 | sim |

###### Entrar, pelo cabeçalho de qualquer tela · next

| to | condition |
|---|---|
| 3 |  |

###### Entra; falha do serviço tem mensagem própria · next

| to | condition |
|---|---|
| 4 | entrou |

###### Tem tentativa? (destino definido por Q-PER-01) · next

| to | condition |
|---|---|
| 6 | sim, se Q-PER-01 escolher o resultado |
| 5 | não, ou se o destino continuar sendo o quiz |

###### Qualquer tela com a moldura única, com o item "Seu resultado" · next

| to | condition |
|---|---|
| 6 | clica em Seu resultado |


##### changes

| step | text | why |
|---|---|---|
| 5 | Item "Seu resultado" em todas as molduras, inclusive na landing com sessão. | ARQ-01, recomendação N6 da fase 05 (validada) e D09: o resultado sai de três cliques e uma rolagem para um. |
| 4 | Usar o histórico que o sistema já conhece para decidir o destino do login. | D08, FLX-01; a decisão em si é Q-PER-01. |
| 3 | Separar falha do serviço de senha errada. | D11: hoje a falha do servidor se disfarça de senha errada (E064). |


#### Recuperar a senha pelo e-mail · steps

| id | type | label | screen | evidence | next |
|---|---|---|---|---|---|
| 1 | screen | Recuperar senha: campo de e-mail vazio; o e-mail digitado em Entrar não vem junto | S04 | E087 | … |
| 2 | action | Informa o e-mail e clica em "Enviar link" (A03) | S04 | … | … |
| 3 | decision | E-mail bem escrito? | S04 | … | … |
| 4 | screen | "Confira seu e-mail" e "Se existir conta para <e-mail>, o link de redefinição já está a caminho."; só "Voltar para a entrada", sem validade do link nem reenvio | S04 | E088, E079 | … |
| 5 | system | O link passa pelo retorno do e-mail, que troca o código por uma sessão | S06 | … | … |
| 6 | decision | Link válido? | S06 | E079 | … |
| 7 | decision | O navegador ainda tem uma sessão ativa? | S06 | E078 | … |
| 8 | screen | Entrar com "Esse link expirou. Peça um novo abaixo."; abaixo só há o login e "Esqueci minha senha" | S03 | E052 | … |
| 9 | screen | Nova senha: senha e confirmação, numa moldura só com o logo | S05 | E073 | … |
| 10 | action | Clica em "Salvar senha" (A04) | S05 | … | … |
| 11 | decision | Como terminou? | S05 | … | … |
| 12 | system | Redireciona ao quiz; o aviso "Senha alterada. Entre com a nova." existe e não é enviado | S05 | E013, E014 | … |
| 13 | screen | "Sua sessão de recuperação expirou. Peça um link novo.", sem link; a única saída é o logo, que leva à landing | S05 | E077, E073 | … |
| 14 | end | Landing: para pedir um link novo, precisa ir a Entrar e achar "Esqueci minha senha" | S01 | E077 |  |
| 15 | end | Pergunta 1 do quiz em branco, sem confirmação de que a senha mudou | S07 | E013, E039 |  |
| 16 | end | O middleware tira a pessoa de Entrar e a manda ao quiz; o aviso de link vencido não aparece | S07 | E078 |  |

##### Recuperar senha: campo de e-mail vazio; o e-mail digitado em Entrar não vem junto · next

| to | condition |
|---|---|
| 2 |  |

##### Informa o e-mail e clica em "Enviar link" (A03) · next

| to | condition |
|---|---|
| 3 |  |

##### E-mail bem escrito? · next

| to | condition |
|---|---|
| 4 | sim |
| 1 | não: "Confira os campos destacados." |

##### "Confira seu e-mail" e "Se existir conta para <e-mail>, o link de redefinição já está a caminho."; só "Voltar para a entrada", sem validade do link nem reenvio · next

| to | condition |
|---|---|
| 5 | abre o link no e-mail |

##### O link passa pelo retorno do e-mail, que troca o código por uma sessão · next

| to | condition |
|---|---|
| 6 |  |

##### Link válido? · next

| to | condition |
|---|---|
| 9 | sim: cria a sessão e vai a Nova senha |
| 7 | não: passou de uma hora ou já foi usado |

##### O navegador ainda tem uma sessão ativa? · next

| to | condition |
|---|---|
| 8 | não |
| 16 | sim |

##### Entrar com "Esse link expirou. Peça um novo abaixo."; abaixo só há o login e "Esqueci minha senha" · next

| to | condition |
|---|---|
| 1 | acha "Esqueci minha senha" e digita o e-mail de novo |

##### Nova senha: senha e confirmação, numa moldura só com o logo · next

| to | condition |
|---|---|
| 10 |  |

##### Clica em "Salvar senha" (A04) · next

| to | condition |
|---|---|
| 11 |  |

##### Como terminou? · next

| to | condition |
|---|---|
| 12 | senha trocada |
| 9 | senhas diferentes, curta demais ou igual à atual; ou falha do serviço: mensagem e campos em branco |
| 13 | a sessão de recuperação expirou |

##### Redireciona ao quiz; o aviso "Senha alterada. Entre com a nova." existe e não é enviado · next

| to | condition |
|---|---|
| 15 |  |

##### "Sua sessão de recuperação expirou. Peça um link novo.", sem link; a única saída é o logo, que leva à landing · next

| to | condition |
|---|---|
| 14 | clica no logo |

#### Recuperar a senha pelo e-mail · issues

| step | kind | text | evidence |
|---|---|---|---|
| 1 | perda de contexto | O e-mail digitado em Entrar não passa para a recuperação; depois de um link vencido, é digitado pela terceira vez. | E087 |
| 4 | ramo sem mensagem | A confirmação não diz que o link vale uma hora nem deixa reenviar. | E088, E079 |
| 8 | ramo sem saída | "Peça um novo abaixo" aponta para um campo que não existe. | E052 |
| 16 | ramo sem mensagem | Com uma sessão já aberta, o aviso de link vencido some e a pessoa cai no quiz sem saber o que aconteceu. | E078 |
| 13 | beco sem saída | A tela manda pedir um link novo e não oferece como; a moldura só tem o logo. | E077, E073 |
| 15 | fim sem confirmação | A troca termina no quiz sem dizer que funcionou, embora a mensagem exista no código. | E013, E014 |

#### Recuperar a senha pelo e-mail · proposed

- **summary:** O mesmo fluxo, com cada mensagem correspondendo ao que está na tela e um fim que confirma a troca. Não depende de decisão de produto; o destino final segue Q-PER-01.

##### steps

| id | type | label | screen | next |
|---|---|---|---|---|
| 1 | screen | Recuperar senha, com o e-mail de Entrar já preenchido | S04 | … |
| 2 | screen | Confirmação com a validade do link (uma hora) e "Reenviar" | S04 | … |
| 3 | decision | Link válido? | S06 | … |
| 4 | screen | Aviso de link vencido com o botão "Pedir novo link", que abre a recuperação com o e-mail | S04 | … |
| 5 | screen | Nova senha; se a sessão expirar, a mensagem traz "Pedir novo link" | S05 | … |
| 6 | end | "Senha alterada" na chegada; destino conforme Q-PER-01 | … |  |

###### Recuperar senha, com o e-mail de Entrar já preenchido · next

| to | condition |
|---|---|
| 2 | envia |

###### Confirmação com a validade do link (uma hora) e "Reenviar" · next

| to | condition |
|---|---|
| 3 | abre o link |

###### Link válido? · next

| to | condition |
|---|---|
| 5 | sim |
| 4 | não, com ou sem sessão ativa |

###### Aviso de link vencido com o botão "Pedir novo link", que abre a recuperação com o e-mail · next

| to | condition |
|---|---|
| 2 | pede de novo |

###### Nova senha; se a sessão expirar, a mensagem traz "Pedir novo link" · next

| to | condition |
|---|---|
| 6 | salva |
| 4 | sessão expirada |


##### changes

| step | text | why |
|---|---|---|
| 1 | Levar o e-mail de Entrar para a recuperação. | FLX-05: o e-mail é digitado até três vezes (E087). |
| 2 | Dizer a validade do link e permitir reenviar. | FLX-05: o link vence em uma hora sem que nenhuma tela diga (E079, E088). |
| 4 | Botão "Pedir novo link" onde a mensagem diz "abaixo", e o aviso também para quem tem sessão aberta. | D11, FLX-05: hoje a mensagem aponta para algo que não existe (E052) ou some (E078). |
| 5 | Link para pedir novo link no erro de sessão de Nova senha. | FLX-05, ARQ-06: é um beco sem saída (E077). |
| 6 | Mostrar "Senha alterada" ao terminar. | D11, INV-06: a confirmação existe no código e nunca aparece (E014). |


#### Editar o perfil e tentar trocar a senha com sessão · steps

| id | type | label | screen | evidence | next |
|---|---|---|---|---|---|
| 1 | screen | Perfil | S10 | … | … |
| 2 | screen | Editar perfil: o texto diz que a cidade está ali "para o dia em que o Sportify indicar onde praticar"; campos de nome, ano, cidade e o mesmo bloco de endereço do cadastro | S11 | E089 | … |
| 3 | action | Salva (A05) | S11 | … | … |
| 4 | decision | Como terminou? | S11 | … | … |
| 5 | end | "Perfil salvo. Voltar ao perfil." na mesma tela, com os valores mantidos | S11 | E090 |  |
| 6 | screen | "Confira os campos destacados." (ou falha genérica), com erro no campo e os valores mantidos | S11 | E046, E085 | … |
| 7 | screen | "Sua sessão expirou. Entre de novo para salvar as mudanças.", sem link | S11 | E091 | … |
| 8 | system | O link aponta para `/recuperar-senha`, que o middleware reserva a quem não tem sessão: manda ao quiz | S11 | E076 | … |
| 9 | system | Entrar, com o destino guardado; depois de entrar, volta a Editar perfil com os dados gravados, não os digitados | S03 | E091, E001 | … |
| 10 | end | Pergunta 1 do quiz; a troca de senha não começou | S07 | E076 |  |

##### Perfil · next

| to | condition |
|---|---|
| 2 | clica em Editar perfil |

##### Editar perfil: o texto diz que a cidade está ali "para o dia em que o Sportify indicar onde praticar"; campos de nome, ano, cidade e o mesmo bloco de endereço do cadastro · next

| to | condition |
|---|---|
| 3 | altera e clica em Salvar |
| 8 | clica em "recuperar senha" para trocar a senha |

##### Salva (A05) · next

| to | condition |
|---|---|
| 4 |  |

##### Como terminou? · next

| to | condition |
|---|---|
| 5 | salvo |
| 6 | campo ou endereço recusado, ou falha do serviço |
| 7 | sessão expirada |

##### "Confira os campos destacados." (ou falha genérica), com erro no campo e os valores mantidos · next

| to | condition |
|---|---|
| 3 | corrige |

##### "Sua sessão expirou. Entre de novo para salvar as mudanças.", sem link · next

| to | condition |
|---|---|
| 9 | recarrega ou navega |

##### O link aponta para `/recuperar-senha`, que o middleware reserva a quem não tem sessão: manda ao quiz · next

| to | condition |
|---|---|
| 10 |  |

##### Entrar, com o destino guardado; depois de entrar, volta a Editar perfil com os dados gravados, não os digitados · next

| to | condition |
|---|---|
| 2 | digita tudo de novo |

#### Editar o perfil e tentar trocar a senha com sessão · issues

| step | kind | text | evidence |
|---|---|---|---|
| 8 | loop | O único caminho oferecido para trocar a senha com sessão leva ao quiz; para trocar, é preciso sair da conta em todos os aparelhos e usar a recuperação. | E076 |
| 2 | ramo sem mensagem | O texto da página diz que os locais ainda não existem; o bloco de endereço, logo abaixo, diz que o CEP serve para medir a distância até eles. | E089 |
| 9 | perda de contexto | A sessão expirada não tem link, e voltar depois de entrar mostra os dados antigos: o que foi digitado se perde. | E091 |

