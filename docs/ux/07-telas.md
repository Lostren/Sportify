# 07 · Estrutura de telas

> Gerado a partir de `data/07-telas.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Telas.

| Campo | Valor |
|---|---|
| Status | validado |
| Data | 2026-09-21 |
| Fontes | docs/ux/data/00-inventario.json a 06-fluxos.json, src/app/page.tsx, src/app/(auth)/**, src/app/(app)/layout.tsx, src/app/(app)/quiz/page.tsx, src/app/(app)/resultado/**, src/app/(app)/perfil/**, src/app/(publico)/layout.tsx, src/app/(publico)/esporte/[slug]/page.tsx, src/features/auth/**, src/features/quiz/**, src/features/buddy/** |

**O conteúdo de que cada tela precisa quase sempre já existe, mas fora de ordem: quem volta atravessa landing, entrada e quiz, que só oferecem responder de novo, e no resultado o único botão principal leva para fora do produto, com uma aula grátis num local que não existe.**

Foram estruturadas as onze telas do inventário (o retorno do e-mail não tem tela), a listagem de esportes que a arquitetura propõe e o cabeçalho comum. Os blocos que resolvem os piores momentos das fases 03 a 06 já estão no código: o pódio no histórico, o link para os locais, as mensagens de erro do cadastro. O problema é a posição e o peso: o que a pessoa veio buscar aparece depois de blocos secundários, e falhas do banco se apresentam como telas vazias.

| Número | O quê | Nota |
|---|---|---|
| 11 + 1 | telas estruturadas | as do inventário sem o retorno do e-mail, mais a listagem Esportes (nova) e o cabeçalho comum |
| 3 | próximos passos disputando o resultado | Chamar dupla (o único botão principal), os links dos esportes e Refazer o quiz |
| 0 | telas com carregamento, erro e 404 próprios | e em três telas a falha de leitura do banco aparece como estado vazio |
| 7 | blocos antes do link para os locais | na página do esporte, o link é texto pequeno no penúltimo bloco |

## Achados

### TEL-01 · No resultado, três próximos passos concorrem, e o único botão principal sai do produto prometendo uma aula grátis num local fictício

Severidade **alta** · comprovado no código · E092, E058, E049, E050, E062, E021

- **O que acontece:** Depois do pódio, a tela oferece ao mesmo tempo os links para as páginas dos esportes (que terminam em "Ver se combina com você", o quiz em branco, E021), o convite de dupla no meio da tela (E049) e "Refazer o quiz" no rodapé (E062). Dos três, só "Chamar dupla" tem o estilo de botão principal, e ele abre o WhatsApp (E050) com a frase "Sua primeira aula de <esporte> é de graça — e a de quem for com você também" (E092), para um local que o código define como fictício (E058).
- **Por que importa:** O resultado é o pico do produto (M09) e o momento em que a pessoa decide o que fazer com ele. A ação mais visível é a única que não fica no produto e a única que promete algo que ninguém vai cumprir: quem chamar alguém e ligar para o local não vai encontrá-lo (inferência a partir de E058).
- **O que isso causa:** É a frustração mais provável depois do pico, e ela acontece fora da tela, onde o produto não fica sabendo (E050). Enquanto Q-JOR-01 (qual é o próximo passo) e Q-TEL-01 (o que o convite pode prometer) não fecharem, qualquer redesenho do resultado vai só reorganizar três chamadas que se anulam.

### TEL-02 · Quem volta passa por três telas cuja única ação é o quiz antes de achar o resultado, e no perfil ele vem depois dos grupos

Severidade **alta** · comprovado no código · E038, E059, E037, E039, E048, E051

- **O que acontece:** Com sessão, a landing só oferece "Fazer o quiz" e Sair (E038). Sem sessão, Entrar promete que "o resultado fica na conta" (E059) e leva ao quiz (E037). O quiz não mostra que existe resultado guardado (E039). O caminho até ele é o próprio nome no cabeçalho, sem rótulo (E048), e no perfil "Seus resultados" vem depois de "Seus grupos", que para quem nunca entrou num grupo é um convite vazio (E051).
- **Por que importa:** Nenhuma dessas telas tem um bloco para a pessoa que já tem resultado, embora o código saiba quem ela é em todas as três que leem a sessão. É o achado típico desta fase, repetido em série: o que a pessoa veio buscar aparece depois de blocos secundários, ou não aparece.
- **O que isso causa:** É a tradução, tela a tela, de PER-01, JOR-02, EMO-02 e ARQ-01. A mudança de destino do login (Q-PER-01) resolve só uma das três telas; as outras precisam do bloco "Seu resultado" em cima.

### TEL-03 · O cadastro fala mais do endereço do que do quiz, e o maior bloco do formulário é o único que o quiz não usa

Severidade **alta** · comprovado no código · E044, E045, E046, E054, E085, E086

- **O que acontece:** A frase de abertura gasta metade com o endereço ("Do endereço, só o CEP — ou o bairro…", E044). O bloco "De onde você sai" é o maior do formulário: moldura própria, dois modos, explicação e campo (E045). É também o único que diz para que serve, e o que diz são os locais, não o quiz. É ali que moram as recusas que o servidor devolve depois do envio (E046, E085), com a senha em branco (E054) e o bairro apagado se a pessoa trocar a cidade (E086).
- **Por que importa:** A tela existe para levar à primeira pergunta, e a hierarquia dela diz o contrário: o dado mais explicado e mais pesado é o menos necessário para o objetivo. É o momento de verdade do primeiro compromisso (M02) e da primeira falha (M04).
- **O que isso causa:** Enquanto o endereço ficar no cadastro, toda recusa custa um envio e a senha. A estrutura recomendada funciona nas três opções de Q-EMO-01, mas a ordem dos blocos só fica curta se o endereço sair.

### TEL-04 · Na página do esporte, o link para os locais é texto pequeno no penúltimo bloco, e o botão principal manda para o quiz genérico

Severidade **média** · comprovado no código · E047, E021, E071, E022, E005

- **O que acontece:** A página tem nove blocos. O link "Ver locais de <esporte> perto de você" fica dentro de "Onde se pratica", o penúltimo, depois de uma lista de tipos de lugar genéricos com o mesmo título (E047, E071). O único botão é "Ver se combina com você", no fim, que leva ao quiz sem o esporte, também para quem já tem a porcentagem (E021). A página é estática e não sabe quem está lendo (E022).
- **Por que importa:** Para quem chega pela busca (P2), a descrição do site promete "onde praticar" (E005), e é exatamente o que fica escondido. Para quem vem do resultado, a pergunta é "e agora?" (JOR-04), e a resposta mais concreta do produto está abaixo da curiosidade e dos benefícios.
- **O que isso causa:** Os locais, a funcionalidade mais recente, ficam a um bloco do fim da tela mais funda da árvore (ARQ-02). A ação principal depende de Q-TEL-02 e de Q-OBJ-03.

### TEL-05 · Nenhuma tela tem carregamento, erro ou 404 próprios, e nas telas do resultado a falha do banco se apresenta como "você nunca respondeu"

Severidade **média** · comprovado no código · E009, E095, E096, E097, E010, E081, E017

- **O que acontece:** Não há telas próprias de carregamento, erro ou página inexistente (E009). Quando a leitura do banco falha, o perfil diz "Você ainda não respondeu o quiz" (E095), `/resultado` manda ao quiz em branco e a tentativa antiga vira 404 (E096, E010); com o perfil ilegível, a pessoa volta à landing sem aviso (E097). A avaliação não mostra que está enviando e falha em silêncio (E081, E017).
- **Por que importa:** Estado de erro disfarçado de estado vazio é pior que erro genérico: a pessoa não pensa "deu problema, tento depois", pensa "perdi meu resultado". É o mesmo medo que a fase 04 mapeou em M16, agora causado pela infraestrutura e não pela navegação.
- **O que isso causa:** Cada tela da tabela de estados abaixo precisa distinguir vazio de falha. Sem medição (E042), não se sabe com que frequência isso acontece; basta acontecer uma vez para contradizer a promessa de Entrar (E059).

### TEL-06 · Editar perfil contradiz a si mesmo e mostra um CEP que a pessoa não digitou

Severidade **baixa** · comprovado no código · E089, E093, E076, E030

- **O que acontece:** O texto do topo diz que a cidade está ali "para o dia em que o Sportify indicar onde praticar", e o bloco de endereço logo abaixo diz que serve "para medir a distância até os locais" (E089). Quem se cadastrou pelo bairro encontra o formulário em "Sei meu CEP", com um CEP que nunca digitou e o bairro vazio (E093). O link para trocar a senha leva ao quiz (E076), e o e-mail da conta não aparece (E030).
- **Por que importa:** É a tela em que a pessoa confere os próprios dados. Três dos seus blocos dizem coisas que não batem com o que ela sabe ou com o que acontece ao clicar.
- **O que isso causa:** Baixa frequência provável (hipótese, E042). Mas a tela recebe o endereço, que sai do cadastro se Q-EMO-01 for por esse caminho: nesse caso, ela vira a porta dos locais e precisa estar coerente antes.

### TEL-07 · Nas telas de recuperação, as mensagens mandam fazer algo que a tela não oferece

Severidade **baixa** · comprovado no código · E052, E077, E088, E087, E014

- **O que acontece:** Entrar diz "Peça um novo abaixo" e abaixo só há o login (E052). Nova senha diz "Peça um link novo" sem link (E077). A confirmação de envio não diz a validade nem permite reenviar (E088), e "Esqueci minha senha" chega com o e-mail vazio (E087). O aviso "Senha alterada" existe e nenhuma tela o mostra (E014).
- **Por que importa:** Em cada uma, a mensagem é o bloco mais importante do momento e aponta para uma ação ausente. A pessoa precisa traduzir o texto em outro caminho.
- **O que isso causa:** Resolve-se com um bloco de ação ao lado de cada mensagem, sem mudar fluxo. Complementa FLX-05 e D11.

## Decisões em aberto

### Q-TEL-01 · O convite de dupla pode continuar dizendo que a primeira aula é de graça enquanto os locais são fictícios?

TEL-01: a promessa (E092) é feita em nome de um local inventado de propósito (E058), no botão mais visível do resultado. Depende de Q-JOR-01 (próximo passo) e de Q-ARQ-04 (nome do convite).

- Tirar a gratuidade e o local até haver acordo com um parceiro: o convite vira só "chame alguém para ir com você"
- Manter, sinalizando na própria tela que é uma demonstração
- Trocar o local fixo pelos locais reais daquele esporte, sem promessa de aula grátis
- Tirar o convite do resultado até existir o parceiro

### Q-TEL-02 · Qual é a ação principal da página do esporte: ver onde praticar ou ver se combina?

TEL-04: hoje o botão é o quiz genérico e os locais são um link de texto no penúltimo bloco. Para quem já tem resultado, depende de Q-OBJ-03 (mostrar a porcentagem na página estática).

- Onde praticar como ação principal, perto do topo; o quiz como segunda saída
- Ver se combina como ação principal, com os locais promovidos a botão secundário no mesmo bloco
- Uma para cada leitor: visitante vê o quiz, quem tem resultado vê os locais (exige ler a sessão, Q-ARQ-02)

### Q-TEL-03 · A landing deve mostrar o que o quiz devolve antes de pedir a conta?

S01: a landing não mostra esporte nenhum nem uma prévia do resultado (E004, E075), e pede seis campos logo em seguida (TEL-03). O pódio é o pico do produto (M09). Relaciona-se a Q-INV-01 e Q-INV-02.

- Um pódio de exemplo, com porcentagem e motivo, logo abaixo da promessa
- Uma faixa com alguns esportes do catálogo, ligada à listagem Esportes
- Manter só a promessa e os números

## Para as próximas fases

- 08 · Plano de design: a ordem sugerida de redesenho é S08 (pico e próximo passo), S10 e o cabeçalho (a volta), S02 (a entrada) e S12 (os locais). Cada tela tem em `data.screens[].recommended` os blocos em ordem e em `states` o que o brief precisa cobrir.
- Discussão: as telas S01, S03, S07 e S10 só fecham depois de Q-PER-01 e Q-ARQ-01; S08 depois de Q-JOR-01 e Q-TEL-01; S02 depois de Q-EMO-01; S12 depois de Q-TEL-02 e Q-OBJ-03; o cabeçalho depois de Q-ARQ-02.
- Brief para o Claude Design: usar `recommended` como espinha de conteúdo, não como layout, e tratar a coluna `today` de `states` como o que já existe e não pode se perder (por exemplo, erros todos de uma vez no cadastro e o pódio no item do histórico).

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E005 | `src/app/layout.tsx:10` | Descrição do site promete "onde praticar na Grande Vitória e com quem" | Sim |
| E009 | `src/app (ausência)` | Nenhum `loading.tsx`, `error.tsx` ou `not-found.tsx` | Sim |
| E010 | `src/app/(app)/resultado/[id]/page.tsx:33` | Tentativa inexistente ou de outra pessoa responde `notFound()` | Sim |
| E014 | `src/features/auth/mensagens.ts:12` | Mensagem "Senha alterada. Entre com a nova." definida | Bastidor |
| E017 | `src/features/quiz/actions.ts:125-128` | Falha ao gravar a avaliação 👍/🤔/👎 só vai para o log | Bastidor |
| E021 | `src/app/(publico)/esporte/[slug]/page.tsx:118-122` | O único botão da página do esporte é "Ver se combina com você", que leva a `/quiz` para todo mundo | Sim |
| E022 | `src/app/(publico)/layout.tsx:8-16` | A página do esporte é gerada no build e não lê a sessão, por decisão de desempenho e busca | Bastidor |
| E030 | `src/features/auth/schemas.ts:59-65` | A edição de perfil exclui e-mail e senha; nenhuma tela exibe o e-mail da conta depois do cadastro | Bastidor |
| E037 | `src/features/auth/proximo.ts:5` | `DESTINO_PADRAO = '/quiz'`: é para onde vai quem acabou de entrar ou de criar conta sem destino guardado (`src/features/auth/actions.ts:241` e `:124`), e quem tem sessão e abre uma tela de entrada | Bastidor |
| E038 | `src/app/page.tsx:45-57` | Com sessão, a landing diz "Olá, <nome>. Dez perguntas, e você vê o que combina com você." e oferece "Fazer o quiz" e Sair, para qualquer pessoa logada | Sim |
| E039 | `src/app/(app)/quiz/page.tsx:19` | A página do quiz renderiza `<Quiz />` sem nenhum dado do servidor; o componente começa com todas as respostas vazias (`src/features/quiz/components/quiz.tsx:15-18`) | Sim |
| E044 | `src/app/(auth)/cadastro/page.tsx:32-35` | O cadastro abre com "Seis campos e você já pode fazer o quiz. Do endereço, só o CEP — ou o bairro, se você não souber o CEP de cor."; o formulário pede nome, e-mail, senha, ano de nascimento, cidade e CEP ou bairro, todos obrigatórios | Sim |
| E045 | `src/features/auth/components/campo-de-endereco.tsx:68-73` | O bloco "De onde você sai" explica: "Serve para medir a distância até os locais de esporte. Fica no seu perfil, só para você."; o campo de bairro fica desabilitado até a cidade ser escolhida (linhas 117-119) | Sim |
| E046 | `src/features/locations/endereco.ts:88-110` | O CEP é recusado se estiver mal escrito, se for de fora de Vitória, Vila Velha, Cariacica ou Serra ("as cidades que pesquisamos", linha 39-40) ou se não bater com a cidade escolhida ("Esse CEP é de X, e você escolheu Y. Confira os dois.") | Sim |
| E047 | `src/app/(publico)/esporte/[slug]/page.tsx:113-127` | Na seção "Onde se pratica", o link "Ver locais de <esporte> perto de você" leva a `/locais/<slug>`; no fim, "Ver se combina com você" aponta para `/quiz` fixo, sem nenhum parâmetro com o esporte | Sim |
| E048 | `src/app/(app)/layout.tsx:29-50` | Cabeçalho com sessão: logo, "Comunidade", nome do usuário (link para `/perfil`) e Sair | Sim |
| E049 | `src/features/quiz/components/resultado.tsx:106-111` | O convite de dupla (`TicketDeDupla`) aparece entre "Também combinam" e "Seu perfil", só na tentativa atual e só quando há um primeiro lugar | Sim |
| E050 | `src/features/buddy/components/ticket-de-dupla.tsx:62-71` | "Chamar dupla" abre o WhatsApp em nova aba; o texto seguinte diz "Depois é só um de vocês falar com o local para marcar o dia." | Sim |
| E051 | `src/app/(app)/perfil/page.tsx:62-86` | No perfil, "Seus grupos" vem antes de "Seus resultados", de propósito ("o histórico é registro do que já passou"); sem grupos, a seção mostra "Você ainda não entrou em nenhum grupo" e "Descobrir grupos" | Sim |
| E052 | `src/features/auth/mensagens.ts:10-11` | Com link de e-mail expirado ou inválido, `/entrar` mostra "Peça um novo abaixo."; abaixo há só o formulário de login e o link "Esqueci minha senha" (`src/features/auth/components/formulario-entrar.tsx:69-74`) | Sim |
| E054 | `src/features/auth/actions.ts:61-70` | Os valores devolvidos em qualquer erro do cadastro não incluem a senha, e o campo de senha não tem valor inicial | Sim |
| E058 | `src/features/buddy/tickets.ts:4-14` | Os locais do convite de dupla são fictícios, um por esporte, fixos; o módulo não consulta o CEP nem a cidade da pessoa | Bastidor |
| E059 | `src/app/(auth)/entrar/page.tsx:27-30` | A tela "Entrar" promete: "Seu resultado do quiz fica na conta, não no navegador." | Sim |
| E062 | `src/features/quiz/components/resultado.tsx:148-158` | No fim do resultado: "Refazer o quiz" e "Refazer não apaga este resultado — cada tentativa vira uma linha do seu histórico", com link para o perfil | Sim |
| E071 | `src/app/(publico)/locais/[slug]/page.tsx:91-93` | A tela de locais se intitula "Onde praticar <esporte>"; na página do esporte, a seção que leva até ela se chama "Onde se pratica" e o link diz "Ver locais de <esporte> perto de você" | Sim |
| E076 | `src/app/(app)/perfil/editar/page.tsx:51-56` | Editar perfil diz que "trocar a senha começa em recuperar senha", com link para `/recuperar-senha`; essa rota está entre as de entrada, e o middleware manda quem tem sessão para `/quiz` (`src/lib/supabase/middleware.ts:35` e `:101-106`) | Sim |
| E077 | `src/features/auth/actions.ts:315-320` | Em Nova senha, sem sessão no envio, a tela mostra "Sua sessão de recuperação expirou. Peça um link novo."; o formulário não tem nenhum link (`src/features/auth/components/formulario-nova-senha.tsx:14-48`) | Sim |
| E081 | `src/features/quiz/components/avaliacao.tsx:36-61` | Os botões 👍 🤔 👎 não têm estado de envio; "Anotado. Obrigado…" aparece sempre que a tentativa já tem uma avaliação gravada (linhas 57-61) | Sim |
| E085 | `src/features/locations/endereco.ts:104-110` | Quando o CEP é de outra cidade, o servidor já sabe qual é (`ponto.cidade`), mas recusa com "Confira os dois" e marca só o campo de CEP (`campo: 'cep'`); o comentário diz "Quem decide é a pessoa" | Sim |
| E086 | `src/features/auth/components/campo-de-endereco.tsx:61-65` | Trocar a cidade apaga o bairro já digitado | Sim |
| E087 | `src/features/auth/components/formulario-entrar.tsx:71` | "Esqueci minha senha" leva a `/recuperar-senha` sem o e-mail digitado nem o destino; o campo de e-mail da recuperação começa vazio (`formulario-recuperar-senha.tsx:46-56`) | Sim |
| E088 | `src/features/auth/components/formulario-recuperar-senha.tsx:18-32` | Depois de pedir o link, a tela mostra "Confira seu e-mail", a frase "Se existir conta para <e-mail>…" e só "Voltar para a entrada" | Sim |
| E089 | `src/app/(app)/perfil/editar/page.tsx:33-36` | Editar perfil diz que a cidade "está aqui para o dia em que o Sportify indicar onde praticar"; o bloco de endereço logo abaixo diz que o CEP "serve para medir a distância até os locais de esporte" (`campo-de-endereco.tsx:71-73`) | Sim |
| E092 | `src/features/buddy/components/ticket-de-dupla.tsx:40-43` | O convite de dupla diz "Sua primeira aula de <esporte> é de graça — e a de quem for com você também."; "Chamar dupla" usa o estilo de botão principal (linha 62), e "Refazer o quiz", a outra ação da tela, usa o secundário (`src/features/quiz/components/resultado.tsx:149`) | Sim |
| E093 | `src/features/auth/components/formulario-perfil.tsx:50-51` | Editar perfil abre sempre em "Sei meu CEP" (linha 131), com o CEP gravado e o bairro vazio; quem se cadastrou pelo bairro teve gravado o CEP que o representa (`src/features/locations/endereco.ts:75-85`) | Sim |
| E095 | `src/features/quiz/queries.ts:176-179` | Se a leitura do histórico falha, a consulta devolve uma lista vazia; o perfil então mostra "Você ainda não respondeu o quiz. São dez perguntas e três minutos." (`src/app/(app)/perfil/page.tsx:92-95`) | Sim |
| E096 | `src/features/quiz/queries.ts:99-101` | Se a leitura da última tentativa falha, a consulta devolve `null`, e `/resultado` trata isso como "nunca respondeu" e redireciona ao quiz (`src/app/(app)/resultado/page.tsx:17`); na tentativa antiga, a mesma falha vira 404 (`src/features/quiz/queries.ts:144-146`, `src/app/(app)/resultado/[id]/page.tsx:33`) | Sim |
| E097 | `src/app/(app)/perfil/page.tsx:37` | Se o perfil não pode ser lido, a página redireciona para a landing, sem mensagem | Sim |

## Dados da fase

- **scope:** Telas do inventário (fase 00) com os IDs de lá, descritas como estão hoje no código, incluindo o que chegou depois do inventário: CEP e bairro no cadastro e em Editar perfil, link para os locais na página do esporte, convite de dupla no resultado, "Seus grupos" no perfil e "Comunidade" no cabeçalho. As rotas /comunidade, /locais/[slug] e /dupla não têm estrutura própria aqui, por decisão de escopo. S06 (retorno do e-mail) não tem tela. A listagem Esportes usa o ID N2 da árvore recomendada da fase 05. O cabeçalho entra como CAB por ser comum a todas.

### screens

| id | route | new | name | goal | primaryAction | emotionalTarget | current | findings |
|---|---|---|---|---|---|---|---|---|
| CAB | (cabeçalho de todas as telas) | false | Cabeçalho comum | Dizer onde a pessoa está e levá-la às seções do produto em um clique, com ou sem sessão. | Ir à seção que a pessoa procura; para quem tem histórico, "Seu resultado". | No controle | Landing: sem cabeçalho, só a marca e o selo "em reconstrução", Moldura pública (esporte, locais, convite): logo para / e botão "Fazer o quiz", igual para todos, Moldura de entrada (entrar, cadastro, recuperação, nova senha): só o logo, Moldura com sessão (quiz, resultado, perfil, comunidade): logo para /, "Comunidade", o próprio nome (link para o perfil) e Sair | TEL-02, ARQ-01, ARQ-03, ARQ-04, FLX-03 |
| S01 | / | false | Início (landing) | Mostrar o que o quiz devolve e levar a começá-lo; para quem já tem resultado, levar de volta a ele. | Visitante: começar (hoje, Criar conta). Com sessão e resultado: Ver seu resultado. | Curioso | Marca e selo "em reconstrução", Título "Descubra seu esporte ideal.", Frase: visitante, "Dez perguntas honestas e um match que você consegue conferir…"; com sessão, "Olá, <nome>. Dez perguntas, e você vê o que combina com você.", Ações: visitante, Criar conta e Entrar; com sessão, Fazer o quiz e Sair, Números sem link: esportes mapeados, perguntas, 3min para descobrir | TEL-02, INV-01, PER-01, ARQ-02 |
| S02 | /cadastro | false | Criar conta | Criar a conta com o mínimo necessário e seguir direto para a primeira pergunta. | Criar conta | Confiante | Marca (para /), Título "Criar conta" e "Seis campos e você já pode fazer o quiz. Do endereço, só o CEP — ou o bairro…", Mensagem geral de erro (depois do envio), Nome, E-mail, Senha ("Pelo menos 8 caracteres."), Ano de nascimento e Cidade, lado a lado, Bloco "De onde você sai": explicação dos locais, "Sei meu CEP" ou "Não sei meu CEP", e o campo de CEP ou de bairro, Botão Criar conta, "Já tem conta? Entrar" | TEL-03, EMO-01, JOR-01, FLX-02, OBJ-05 |
| S03 | /entrar | false | Entrar | Entrar e chegar ao que a pessoa veio buscar: o resultado guardado ou a tela que pediu login. | Entrar | Confiante | Marca, Título "Entrar" e "Seu resultado do quiz fica na conta, não no navegador.", Aviso de link ("Esse link expirou. Peça um novo abaixo."), Mensagem de erro, E-mail, Senha, Botão Entrar, "Esqueci minha senha", "Ainda não tem conta? Criar conta" | TEL-02, TEL-07, EMO-02, PER-02, FLX-05 |
| S04 | /recuperar-senha | false | Recuperar senha | Pedir o link sem redigitar nada e saber o que esperar dele. | Enviar link | Tranquilo | Marca, Título "Recuperar senha" e "Informe seu e-mail e mandamos um link…", Mensagem de erro, E-mail (vazio), Botão Enviar link, "Voltar para a entrada", Depois do envio: "Confira seu e-mail", "Se existir conta para <e-mail>…" e "Voltar para a entrada" | TEL-07, FLX-04, FLX-05 |
| S05 | /nova-senha | false | Nova senha | Trocar a senha e saber que trocou. | Salvar senha | Tranquilo | Marca (moldura de entrada, sem outro caminho), Título "Nova senha" e "Escolha uma senha nova para a sua conta.", Mensagem de erro, Nova senha ("Pelo menos 8 caracteres."), Repita a nova senha, Botão Salvar senha | TEL-07, FLX-05, ARQ-06, PER-05 |
| S07 | /quiz | false | Quiz | Responder as dez perguntas até o resultado, sem perder nada no caminho. | Responder e avançar; na última, Ver meu resultado. | Confiante | Cabeçalho com sessão: logo, Comunidade, o próprio nome e Sair, que saem sem aviso, Título invisível "Quiz do Sportify", "Pergunta N de 10", porcentagem e barra, Mensagem de erro, Emoji, enunciado e explicação, Opções em cartões, Voltar e Avançar, "Ver meu resultado" na última | TEL-02, EMO-03, FLX-03, JOR-05, PER-01 |
| S08 | /resultado | false | Seu resultado | Entregar o esporte que mais combina, com o motivo, e um próximo passo claro. | Um só próximo passo depois do pódio; hoje disputam Chamar dupla, os links dos esportes e Refazer o quiz (Q-JOR-01). | Realizado | Cabeçalho com sessão, Sobretítulo "Seu resultado", "<Esporte> é o que mais combina com você." e como ler a porcentagem, Pódio: três cartões com posição, nome (link para o esporte), chamada, porcentagem, motivo e curiosidade, "Também combinam": posições 4 a 8, com link e porcentagem, Convite de dupla ("Buddy Ticket"): aula grátis no 1º lugar, local fixo e o botão principal "Chamar dupla", que abre o WhatsApp, "Seu perfil": os seis eixos da pessoa, "Ficaram de fora": esportes excluídos por requisito, Avaliação 👍 🤔 👎, "Refazer o quiz" (botão secundário) e "Refazer não apaga este resultado — … seu histórico" | TEL-01, EMO-04, EMO-05, JOR-04, OBJ-03, FLX-06 |
| S09 | /resultado/[id] | false | Resultado de <data> | Rever uma tentativa passada e entender em que ela difere da atual. | Ver o resultado atual | No controle | Cabeçalho com sessão, Sobretítulo "Tentativa de <data>", Título com o 1º lugar daquele dia e como ler a porcentagem, Aviso "Esta não é a sua tentativa mais recente…" com "Ver o resultado atual", Pódio e "Também combinam", Sem convite de dupla, "Seu perfil" (eixos), "Ficaram de fora", avaliação, Refazer o quiz e "seu histórico" | TEL-05, OBJ-02, OBJ-04, INV-05 |
| S10 | /perfil | false | Sua conta (hoje, o próprio nome) | Reencontrar o resultado guardado e cuidar dos dados e dos grupos da conta. | Ver o resultado completo, enquanto o histórico morar aqui (Q-ARQ-01). | Aliviado | Cabeçalho com sessão (chega-se clicando no próprio nome), Nome como título, "<bairro> · <cidade> · nascido em <ano>", "Por aqui desde <data>", Editar perfil, "Seus grupos": "Ver a comunidade" ou "Descobrir grupos"; a lista com o papel da pessoa, ou "Você ainda não entrou em nenhum grupo…", "Seus resultados": "Refazer o quiz" ou "Fazer o quiz"; o texto sobre ver se mudaram as respostas ou o modelo; cada tentativa com data, "resultado atual", avaliação, pódio com porcentagens e "Ver o resultado completo" ou "Ver esta tentativa" | TEL-02, TEL-05, ARQ-01, EMO-05, JOR-02, OBJ-04 |
| S11 | /perfil/editar | false | Editar dados | Corrigir nome, ano, cidade e endereço e saber que salvou. | Salvar | No controle | Cabeçalho com sessão, Título "Editar perfil", Texto: a cidade não entra no quiz e está ali "para o dia em que o Sportify indicar onde praticar", Mensagem de erro ou "Perfil salvo. Voltar ao perfil.", Nome, Ano de nascimento e Cidade, Bloco "De onde você sai" (CEP ou bairro), que diz servir para medir a distância até os locais; abre sempre em "Sei meu CEP", Salvar e Cancelar, Rodapé: e-mail e senha não se editam aqui; link "recuperar senha" | TEL-06, FLX-04, OBJ-05, OBJ-06 |
| S12 | /esporte/[slug] | false | <Esporte> (×20) | Mostrar como é o esporte e levar a praticá-lo: onde e se combina com a pessoa. | Em aberto (Q-TEL-02): hoje é "Ver se combina com você"; os locais são um link de texto. | Motivado | Cabeçalho público: logo e "Fazer o quiz", igual para quem tem sessão, Emoji, nome e chamada, Requisitos, quando há, e o aviso de que sem eles o quiz não recomenda o esporte, Descrição, "Como é na prática": os seis eixos, "O que ele te dá", Curiosidade, "Como começar", "Onde se pratica": tipos de lugar e o link "Ver locais de <esporte> perto de você", Botão "Ver se combina com você" e "Dez perguntas, três minutos." | TEL-04, OBJ-01, PER-02, JOR-03, ARQ-02 |
| N2 | /esportes | true | Esportes | Deixar escolher um esporte sem precisar fazer o quiz. | Abrir um esporte | Curioso |  | INV-01, ARQ-02, PER-03 |

#### Cabeçalho comum · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Marca | Leva ao Início, que passa a ter o mesmo cabeçalho. | ARQ-03, E065: hoje, com sessão, o logo leva a um beco. |
| 2 | Esportes | Item para a listagem N2. | ARQ-02, INV-01; depende de Q-INV-02. |
| 3 | Seu resultado (ou Quiz, para quem não tem) | Com histórico, aponta para o resultado atual; sem histórico, para o quiz. Um nome só, o mesmo usado no fim do resultado. | TEL-02, ARQ-01, D06, D09; nome e destino dependem de Q-ARQ-01 e Q-OBJ-01. |
| 4 | Comunidade | Mesmo rótulo em todos os links que levam a ela; para o visitante, o item diz que pede conta. | ARQ-04, ARQ-05, E068; Q-ARQ-05. |
| 5 | Sua conta / Entrar e Criar conta | Com sessão, um item com nome em vez do próprio nome, e Sair dentro da conta. Sem sessão, Entrar e Criar conta em todas as telas. | ARQ-01, ARQ-05, E048, E074; N10, N12 e N13 da fase 05. |
| 6 | Variante do quiz | Durante o quiz, sair por qualquer item avisa que as respostas vão se perder, ou elas ficam guardadas. | FLX-03, E082; depende de Q-JOR-03. |

#### Cabeçalho comum · states

| kind | today | expected |
|---|---|---|
| variante | Quatro molduras diferentes (E065, E066, E073). | Visitante: Esportes, Quiz, Comunidade (pede conta), Entrar, Criar conta. |
| variante | O cabeçalho não distingue quem tem histórico. | Com sessão e sem tentativa: Quiz no lugar de Seu resultado. |
| variante | Idem. | Com histórico: Seu resultado. |
| parcial | Nas páginas estáticas, o cabeçalho não sabe da sessão (E022). | Sem piscar de itens: a solução depende de Q-ARQ-02. |

#### Início (landing) · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Cabeçalho comum | Com Entrar e Criar conta para o visitante; com as seções para quem tem sessão. | ARQ-03 e o beco de S01 com sessão (fase 05, orphans). |
| 2 | Título e promessa | Mantém "Dez perguntas honestas…". Com resultado, a frase passa a falar dele: "Seu esporte: <1º lugar>". | É o que atrai (forças da fase 04, E004); D10 para quem volta. |
| 3 | Uma ação principal por estado | Visitante: começar. Com sessão sem tentativa: Fazer o quiz. Com resultado: Ver seu resultado, e Refazer como secundária. Sair sai daqui e vai para Sua conta. | TEL-02, D10, E038. |
| 4 | Prévia do que o quiz devolve | Um pódio de exemplo com porcentagem e motivo, ou alguns esportes do catálogo. | M01: não há prévia do resultado, e o pódio é o pico (M09). Proposta; decisão em Q-TEL-03. |
| 5 | Números | "20 esportes mapeados" vira link para Esportes. | E075, ARQ-02. |
| 6 | Selo "em reconstrução" | Desce para o rodapé ou sai. | E003: é a segunda coisa que o visitante lê, logo antes de um pedido de seis dados (inferência). |

#### Início (landing) · states

| kind | today | expected |
|---|---|---|
| carregando | Tela padrão do Next (E009). | Carregamento com a marca. |
| erro do sistema | Tela de erro padrão do Next (E009). | Página de erro com a marca e caminho para Início e Esportes. |
| variante | Visitante: Criar conta e Entrar. | Visitante: começar, com a prévia. |
| vazio | Com sessão e sem tentativa, igual a com histórico (E038). | Fazer o quiz. |
| sucesso | Com histórico, só Fazer o quiz e Sair (E038). | Seu resultado em destaque. |

#### Criar conta · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Título e o que vem depois | Diz que a próxima tela é a primeira das dez perguntas; não fala do endereço. | TEL-03, M02, D03. |
| 2 | Mensagem geral | No topo, como hoje. Quando o e-mail já tem conta, traz o link Entrar levando o e-mail digitado. | E084, FLX-02. |
| 3 | Nome, e-mail e senha | Os três de que a conta precisa. A senha não volta em branco depois de um erro. | D02, E054. |
| 4 | Ano e cidade, se ficarem | Cada um diz para que serve, ou sai do cadastro. | D03, OBJ-05; Q-OBJ-05. |
| 5 | Endereço | Sai do cadastro e é pedido nos locais, ou fica opcional e por último. Se ficar, CEP e cidade são conferidos no próprio campo, dizendo qual trocar, e trocar a cidade não apaga o bairro sem aviso. | TEL-03, D01, E085, E086; Q-EMO-01 e Q-FLX-03. |
| 6 | Criar conta | Mantém "Criando conta…" durante o envio. | Estado que já funciona (fase 04, matriz de S02). |
| 7 | Já tem conta? Entrar | Mantém; leva o destino e o e-mail. | E084. |

#### Criar conta · states

| kind | today | expected |
|---|---|---|
| carregando | "Criando conta…" com o botão desabilitado. | Manter. |
| erro do usuário | Primeiro o balão do navegador (E083); depois todos os erros de uma vez, com os valores mantidos (E053), menos a senha (E054). CEP de outra cidade marca só o CEP (E085). | Mensagens do produto em vez do balão; senha mantida; CEP × cidade marca os dois campos e diz de que cidade é o CEP. |
| erro do sistema | Frase única no topo, sem campo destacado (E084). | Manter a frase; no caso de e-mail já cadastrado, oferecer Entrar com o e-mail. |
| sucesso | Vai direto à pergunta 1, sem boas-vindas (M05). | Manter o caminho direto; o quiz pode abrir com uma linha de boas-vindas. |
| sem permissão | Com sessão, vai ao quiz (E002). | Com histórico, vai ao resultado (Q-PER-01). |

#### Entrar · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Título e frase conforme a origem | Quem veio de um link privado numa página pública lê "Para fazer o quiz, entre ou crie uma conta", com Criar conta no mesmo peso. A promessa do resultado guardado fica só se o destino a cumprir. | PER-02, E041 (Q-PER-02); E059 e D10 (Q-PER-01). |
| 2 | Aviso de link | Com o botão "Pedir novo link" dentro da própria mensagem. | TEL-07, D11, E052. |
| 3 | Mensagem de erro | Falha do serviço separada de e-mail ou senha errados. | E064, D11. |
| 4 | E-mail e senha | Como hoje. | Sem achado. |
| 5 | Entrar | Mantém "Entrando…". | Estado que já funciona. |
| 6 | Esqueci minha senha | Leva o e-mail digitado para a recuperação. | E087. |
| 7 | Criar conta | Sobe para o bloco 1 quando a origem é pública; nos outros casos, fica no rodapé. | PER-02. |

#### Entrar · states

| kind | today | expected |
|---|---|---|
| carregando | "Entrando…". | Manter. |
| erro do usuário | "E-mail ou senha incorretos." | Manter. |
| erro do sistema | Também "E-mail ou senha incorretos." (E064). | Mensagem própria de falha, que não mande à recuperação. |
| sucesso | Vai ao destino guardado ou ao quiz em branco (E037). | Com histórico e sem destino, vai ao resultado (D08, Q-PER-01). |
| sem permissão | Link vencido com o navegador ainda logado: some o aviso e a pessoa cai no quiz (E078). | O aviso aparece no destino. |

#### Recuperar senha · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Título e instrução | Como hoje. | Sem achado. |
| 2 | E-mail | Já preenchido com o que veio de Entrar. | E087, FLX-05. |
| 3 | Enviar link | Mantém "Enviando…". | Estado que já funciona. |
| 4 | Confirmação | O e-mail usado, a validade de uma hora e "Reenviar"; depois, Voltar para a entrada. | E088, E079, TEL-07. |

#### Recuperar senha · states

| kind | today | expected |
|---|---|---|
| carregando | "Enviando…". | Manter. |
| erro do usuário | "Confira os campos destacados." | Manter. |
| sucesso | Sem validade e sem reenviar (E088). | Com validade e reenviar. |
| sem permissão | Com sessão, o middleware manda ao quiz; é o destino do link de senha de Editar perfil (E076). | Quem tem sessão troca a senha em Sua conta (Q-FLX-02). |

#### Nova senha · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Cabeçalho da área logada | A pessoa tem sessão ali. | ARQ-06, E073; N15 da fase 05. |
| 2 | Título | Como hoje. | Sem achado. |
| 3 | Mensagem de erro | Com sessão expirada, traz o link "Pedir novo link". | E077, TEL-07. |
| 4 | Campos e Salvar senha | Como hoje, com "Salvando…". | Estado que já funciona. |
| 5 | Confirmação no destino | "Senha alterada" na tela seguinte, que é o resultado ou a tela de origem, não o quiz. | E013, E014, PER-05; Q-FLX-01. |

#### Nova senha · states

| kind | today | expected |
|---|---|---|
| carregando | "Salvando…". | Manter. |
| erro do usuário | Senhas diferentes; mesma senha atual. | Manter. |
| erro do sistema | "Não foi possível trocar a senha agora. Tente de novo em instantes." | Manter. |
| sem permissão | "Sua sessão de recuperação expirou. Peça um link novo.", sem link (E077). | Com o link. |
| sucesso | Vai ao quiz sem confirmação (E013, E014). | Confirmação e destino útil. |

#### Quiz · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Aviso de resultado guardado | Só para quem tem histórico: "Você já tem um resultado de <data>: <1º lugar>", com link para ele. | TEL-02, D08, E039. |
| 2 | Aviso de retomada | Quando houver respostas guardadas: continuar da pergunta N ou recomeçar. | D04, E008; depende de Q-JOR-03. |
| 3 | Progresso | Como hoje. | M06: é o que deixa a pessoa confiante (E055). |
| 4 | Pergunta e opções | Como hoje; continuam sendo o centro da tela. | Sem achado. |
| 5 | Voltar e Avançar / Ver meu resultado | Como hoje. | E055. |
| 6 | Erro de envio | Sessão expirada com link para entrar que devolve ao envio com as respostas, ou mensagem que diga que elas vão se perder. | E056, D04; Q-EMO-03. |

#### Quiz · states

| kind | today | expected |
|---|---|---|
| carregando | "Calculando…" no botão. | Manter. |
| vazio | Para quem tem histórico, o quiz não diz que existe resultado (E039). | Aviso no topo (bloco 1). |
| erro do usuário | Avançar só libera com resposta (E055). | Manter. |
| erro do sistema | "Não foi possível salvar seu resultado agora…", com as respostas mantidas (E056). | Manter. |
| parcial | Recarregar ou sair pelo cabeçalho perde as respostas (E008, E082). | Respostas guardadas ou aviso antes de sair. |
| sem permissão | "Entre de novo para salvar o resultado.", sem link (E056). | Bloco 6. |
| sucesso | Vai ao resultado. | Manter. |

#### Seu resultado · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Título com o 1º lugar e como ler a porcentagem | Como hoje. | M09, D05, E057: é o pico e não pode ser diluído. |
| 2 | Pódio | Como hoje. | EMO-04, D05. |
| 3 | Próximo passo com o 1º lugar | Um bloco, uma ação principal, dentro do produto: onde praticar aquele esporte. O convite de dupla, se ficar, entra aqui como segunda ação, com um nome só e sem prometer o que o local não dá. | TEL-01, JOR-04, ARQ-02 (locais a quatro cliques); Q-JOR-01, Q-TEL-01, Q-ARQ-04. |
| 4 | Ranking completo | Posições 4 a 8 como hoje, mais o acesso a todas as 20, para achar o esporte que a pessoa tinha em mente. | D05, E023, JOR-03. |
| 5 | Os seus eixos | Com outro nome que não "Seu perfil". | D05, OBJ-03, E028; Q-OBJ-02. |
| 6 | Ficaram de fora | Como hoje. | Sem achado. |
| 7 | Avaliação | Com estado de envio e aviso quando não salvar; "Anotado" só depois de gravar. | D07, FLX-06, E081, E017. |
| 8 | Onde o resultado fica e Refazer | Diz onde voltar com o mesmo nome do item do cabeçalho; Refazer continua secundário. | D06, E062. |

#### Seu resultado · states

| kind | today | expected |
|---|---|---|
| carregando | Tela padrão do Next (E009). | Carregamento com a marca. |
| vazio | Sem tentativa, vai ao quiz (E016). Sem esporte viável: "Não sobrou nenhum esporte viável.", sem próximo passo. | Manter o redirecionamento; no caso sem esporte, oferecer Refazer e Esportes. |
| erro do sistema | Falha ao ler a tentativa leva ao quiz em branco, como se não houvesse resultado (E096); avaliação falha em silêncio (E017). | Mensagem de falha com tentar de novo, distinta do vazio; aviso na avaliação. |
| parcial | Posições 9 a 20 ocultas, sem aviso (E023). | Bloco 4. |
| sem permissão | Avaliar sem sessão vai a Entrar e depois ao quiz (E080). | Depois de entrar, volta ao resultado. |
| sucesso | Pódio; "Anotado. Obrigado…" sempre que há avaliação gravada (E081). | Manter o pódio; confirmação só da avaliação que foi gravada. |

#### Resultado de <data> · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Sobretítulo com o mesmo nome do atual e a data | "Resultado de <data>". | OBJ-02, E027; N8 da fase 05; Q-OBJ-01. |
| 2 | Aviso de que não é o atual | Sobe para antes do título, com o link para o atual. | Evita ler o 1º lugar antigo como o de hoje (inferência); o link já existe. |
| 3 | O que mudou em relação ao atual | Respostas diferentes ou versão do modelo; ou a tela deixa de prometer essa comparação. | D12, OBJ-04, E024; Q-OBJ-04. |
| 4 | Pódio, ranking, eixos, excluídos e avaliação | Mesma estrutura de S08, blocos 1, 2 e 4 a 7. | Consistência com S08. |
| 5 | Voltar ao histórico | Trilha para a lista de resultados. | Fase 05, navegação local: o resultado não tem trilha. |

#### Resultado de <data> · states

| kind | today | expected |
|---|---|---|
| carregando | Tela padrão do Next (E009). | Carregamento com a marca. |
| sem permissão | Id inválido ou de outra pessoa: 404 padrão (E010). | Página própria "Não encontramos esse resultado", com link para o histórico. |
| erro do sistema | Falha de leitura também vira 404 (E096). | Mensagem de falha, distinta de "não existe". |
| parcial | Sem respostas nem versão do modelo (E024). | Bloco 3. |
| sucesso | Avisa que não é a mais recente. | Manter. |

#### Sua conta (hoje, o próprio nome) · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Título com nome fixo | "Sua conta", com o nome da pessoa abaixo. | ARQ-04, E074; N10 da fase 05. |
| 2 | Seus resultados | Sobe para antes dos grupos, pelo menos para quem não tem grupo. Mantém o pódio no item. Um nome só para o registro. A promessa de comparar respostas e modelo é cumprida ou sai. Se Q-ARQ-01 levar o histórico para página própria, este bloco vira o último pódio com link para ela. | TEL-02, D09, D13, E051, E061; D12, E025; Q-JOR-04, Q-OBJ-01. |
| 3 | Seus grupos | Desce. Vazio, vira uma linha e um link com o mesmo nome do item "Comunidade". | E051, E068, ARQ-04. |
| 4 | Seus dados | Bairro, cidade, ano e o e-mail da conta, que hoje não aparece; link Editar dados. | E094, E030, OBJ-06. |
| 5 | Sair | Sai do cabeçalho e fica aqui. | N10 da fase 05. |

#### Sua conta (hoje, o próprio nome) · states

| kind | today | expected |
|---|---|---|
| carregando | Tela padrão do Next (E009). | Carregamento com a marca. |
| vazio | Sem tentativas: "Você ainda não respondeu o quiz…" com Fazer o quiz, abaixo dos grupos (E040, E051). | O mesmo texto, no topo. |
| vazio | Sem grupos: convite vazio antes dos resultados (E051). | Uma linha, depois dos resultados. |
| erro do sistema | Falha ao ler o histórico mostra "Você ainda não respondeu o quiz" (E095); perfil ilegível volta à landing sem aviso (E097). | Mensagem de falha com tentar de novo, distinta do vazio. |
| parcial | Só as 20 tentativas mais recentes, sem aviso (E033). | Dizer que são as 20 mais recentes. |
| sucesso | Pódio no item do histórico (E061). | Manter. |

#### Editar dados · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Título | O mesmo rótulo do link que leva até aqui. | N11 da fase 05, ARQ-04. |
| 2 | Confirmação ou erro | No topo, como hoje. | E090: é o único fim de fluxo de conta que confirma e oferece o próximo passo. |
| 3 | Nome, ano e cidade | Cada um com para que serve, num texto só, coerente com os locais que já existem. | TEL-06, E089, OBJ-05. |
| 4 | Endereço | Abre no modo em que foi informado: quem escolheu o bairro vê o bairro. | E093. |
| 5 | Salvar e Cancelar | Como hoje. | Sem achado. |
| 6 | E-mail e senha | O e-mail da conta visível; um caminho para trocar a senha que funcione com sessão. | E030, FLX-04, E076; Q-FLX-02. |

#### Editar dados · states

| kind | today | expected |
|---|---|---|
| carregando | "Salvando…". | Manter. |
| erro do usuário | "Confira os campos destacados.", com os valores mantidos. | Manter. |
| erro do sistema | "Não foi possível salvar agora. Tente de novo em instantes." | Manter. |
| sem permissão | "Sua sessão expirou…", sem link; ao voltar, o formulário reabre com os dados antigos (E091). | Link para entrar que devolve à tela com o que foi digitado. |
| sucesso | "Perfil salvo. Voltar ao perfil." (E090). | Manter. |

#### <Esporte> (×20) · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Cabeçalho comum e trilha | Esportes › <esporte>. | ARQ-02, ARQ-03; N3 da fase 05. |
| 2 | Emoji, nome e chamada | Como hoje. | Sem achado. |
| 3 | Você e este esporte | Para o visitante, o convite ao quiz. Para quem tem resultado, a porcentagem com este esporte, se a página puder saber (Q-OBJ-03, Q-ARQ-02). | OBJ-01, E021, JOR-03. |
| 4 | Requisitos e descrição | Como hoje. | Sem achado. |
| 5 | Como é na prática | Os seis eixos, como hoje. | E036: é o que torna a porcentagem conferível. |
| 6 | Como começar e onde praticar | Juntos, porque respondem ao mesmo "e agora?". Os locais viram botão, com o mesmo nome do título da tela de locais; os tipos de lugar genéricos ficam como apoio. | TEL-04, E047, E071, ARQ-04. |
| 7 | O que ele te dá e curiosidade | Descem: são reforço, não decisão. | TEL-04 (inferência sobre a ordem de leitura). |
| 8 | Saída final | Ver se combina (visitante) ou Ver seu resultado (quem tem), conforme Q-TEL-02. | E021, PER-02. |

#### <Esporte> (×20) · states

| kind | today | expected |
|---|---|---|
| erro do usuário | Esporte inexistente: 404 padrão (E009). | Página própria com link para Esportes. |
| parcial | Página estática, não sabe da sessão (E022). | Mostrar só o que vale para os dois leitores, até Q-ARQ-02. |
| sem permissão | Os dois botões para o quiz levam o visitante a Entrar (E041). | O link diz que pede conta, ou leva a Criar conta (Q-PER-02). |

#### Esportes · recommended

| order | block | content | why |
|---|---|---|---|
| 1 | Título e uma frase | Os 20 esportes e um convite ao quiz para quem não sabe por onde começar. | INV-01, PER-03. |
| 2 | Lista dos 20 | Emoji, nome, chamada e requisitos, com os dados que o catálogo já tem. | E007: as páginas existem e não têm listagem. |
| 3 | Sua porcentagem | Ao lado de cada esporte, para quem tem resultado, se a página puder ler a sessão. | OBJ-01; Q-OBJ-03, Q-ARQ-02. |
| 4 | Fazer o quiz | No fim, como alternativa a escolher sozinho. | É o valor principal do produto (M09). |

#### Esportes · states

| kind | today | expected |
|---|---|---|
| carregando | Não existe. | Página estática, como as de esporte. |
| parcial | Não existe. | Sem sessão ou sem resultado, a lista sem porcentagens. |

