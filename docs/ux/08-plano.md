# 08 · Plano de design

> Gerado a partir de `data/08-plano.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Plano.

| Campo | Valor |
|---|---|
| Status | rascunho |
| Data | 2026-09-22 |
| Fontes | src/features/auth/**, src/lib/supabase/middleware.ts, src/app/(publico)/locais/[slug]/page.tsx, src/features/quiz/components/resultado.tsx, src/features/quiz/domain/match.ts, src/features/sports/catalog/*.ts, src/app/(app)/comunidade/page.tsx, src/app/(publico)/esporte/[slug]/page.tsx, src/app/(publico)/dupla/page.tsx, src/features/buddy/tickets.ts, src/features/quiz/actions.ts, src/app/(app)/perfil/editar/page.tsx |

**O Sportify passa a ter um lugar para voltar: o resultado continua sendo o pico, e uma home nova, organizada em torno do esporte ativo, dá porta a locais, Buddy Ticket e grupos.**

As 36 decisões da discussão estão fechadas; só o nome do bloco "Seu perfil" no resultado ficou para depois. O cadastro é curto e o resultado vira três cards exploráveis. Depois do resultado vem a home, e três telas são novas: home, lista de esportes e Seus resultados. A página de cada esporte sai. As ondas de design abaixo são uma proposta que ainda precisa ser confirmada; a identidade visual e os briefs vêm depois.

| Número | O quê | Nota |
|---|---|---|
| 36 | decisões registradas | D01 a D36 |
| 3 | telas novas | Home, lista de esportes e Seus resultados |
| 1 | tela removida | A página de cada esporte (D26) |
| 3 | ondas propostas | Ainda por confirmar |

## Achados

### DIR-01 · O resultado é o pico e não divide a tela com nada

Severidade **alta** · inferência

- **O que acontece:** Depois do quiz, a tela mostra só os três cards (D04) e, no fim, um botão para a home (D09). O Buddy Ticket sai do resultado (D19).
- **Por que importa:** O pódio é o único pico do produto (EMO-04), e hoje o botão principal do resultado leva para fora dele (TEL-01).
- **O que isso causa:** O primeiro uso termina na descoberta, e os próximos passos ficam a um toque, na home.

### DIR-02 · A home se organiza em torno do esporte ativo

Severidade **alta** · inferência

- **O que acontece:** A home tem saudação, esporte ativo, as ações desse esporte (Onde praticar, Buddy Ticket, Grupos, Conhecer), o resultado e os outros esportes, nessa ordem (D11). Trocar o esporte muda o conteúdo dos blocos, nunca a ordem (D12).
- **Por que importa:** Tudo o que existe depois do quiz pertence a um esporte: locais, grupos e convite. A ordem dos blocos repete essa relação.
- **O que isso causa:** Quem volta reencontra o próprio esporte em vez do quiz em branco (EMO-02, JOR-02), e locais e grupos ganham porta de entrada (ARQ-02).

### DIR-03 · Ninguém volta ao quiz em branco por acidente

Severidade **alta** · inferência

- **O que acontece:** Quem tem resultado entra pela home e quem não tem entra pelo quiz (D08, D10). Depois de um desvio, a pessoa volta para onde estava (D31), e as respostas do quiz ficam guardadas no navegador (D30).
- **Por que importa:** Hoje seis desvios diferentes terminam na pergunta 1 em branco (FLX-01).
- **O que isso causa:** Some o momento em que a pessoa acha que perdeu o que fez.

### DIR-04 · Vazio vira convite

Severidade **média** · inferência

- **O que acontece:** Grupos sem membros mostram "Criar o primeiro" (D14), e Seus resultados com um item só convida a refazer o quiz daqui a um tempo (D27).
- **Por que importa:** O produto começa sem usuários, então quase todo filtro e toda lista começam vazios.
- **O que isso causa:** O primeiro contato com cada área não é uma tela vazia logo depois do pico.

### DIR-05 · Um nome por destino

Severidade **média** · inferência

- **O que acontece:** "Resultado" com data, "Seus resultados", "Onde praticar", "Grupos" e "Buddy Ticket" (D28, D33). O logo leva à home (D24).
- **Por que importa:** Hoje o mesmo destino tem de dois a cinco nomes (ARQ-04).
- **O que isso causa:** Os links da home, do perfil e das telas de destino passam a combinar.

### DIR-06 · Cada dado é pedido quando tem uso

Severidade **média** · inferência

- **O que acontece:** O cadastro pede só nome, e-mail e senha; o CEP é pedido na busca de locais, e a cidade sai dele (D01, D02, D03, D05).
- **Por que importa:** O pior momento do estreante hoje é a recusa do CEP antes da primeira pergunta (EMO-01).
- **O que isso causa:** O caminho até o pico fica mais curto.

## Decisões em aberto

### Q-PLN-01 · Como renomear o bloco "Seu perfil" da tela de resultado, que mostra os seis eixos?

Q-OBJ-02, OBJ-03: o mesmo rótulo nomeia a conta e o vetor de eixos. Adiado pela pessoa responsável pelo produto.

- "Seu jeito de treinar"
- Tirar o bloco, já que os cards de D04 explicam o match

### Q-PLN-02 · A ordem das ondas de design está certa?

Proposta feita no fim da discussão de 22/09 e ainda não confirmada. Se o evento pedir que a home apareça antes, ela pode subir para a onda 1.

- Manter as três ondas como estão
- Trazer a home para a onda 1

### Q-PLN-03 · A identidade visual atual fica, evolui ou será substituída?

Etapa 5 da discussão, ainda não feita. Os tokens estão em src/app/globals.css.

- Fica
- Evolui
- Será substituída

## Para as próximas fases

- Confirmar as ondas (Q-PLN-02).
- Levantar a identidade visual do código e decidir se fica, evolui ou será substituída (Q-PLN-03).
- Gravar os briefs em docs/ux/briefs/, na ordem das ondas, e o 00-como-usar.md.
- Decidir depois o nome do bloco "Seu perfil" do resultado (Q-PLN-01).

## Dados da fase


### decisions

| id | question | decision | rationale | risk | file |
|---|---|---|---|---|---|
| D01 | Q-INV-01 | Criar a conta antes do quiz, pedindo apenas nome, e-mail e senha. | A conta guarda o resultado desde o primeiro uso. Reduzir o cadastro evita pedir dados sem uso no quiz antes da primeira pergunta. | Criar conta continua sendo uma etapa obrigatória antes de experimentar o quiz; o efeito no abandono ainda não foi medido. | … |
| D02 | Q-OBJ-05 | Retirar ano de nascimento e cidade do cadastro inicial. | Nenhum dos dois entra no cálculo do resultado, e o ano hoje aparece apenas no perfil. A pessoa não precisa fornecê-los para começar. | Se uma função futura precisar desses dados, terá de pedi-los no momento de uso. | … |
| D03 | Q-EMO-01 | Pedir CEP na tela de locais, quando a pessoa solicitar lugares próximos, sem interromper a exibição do resultado. | Nesse momento o CEP tem uma finalidade visível: calcular a distância até os locais. A recusa de endereço deixa de bloquear a entrada no quiz e não quebra o pico emocional do resultado. | Quem não souber o CEP ou estiver fora da área atendida precisará de uma orientação clara na busca de locais. | … |
| D04 | S08: como apresentar e explorar os três principais matches? | Após o quiz, mostrar os três primeiros matches em cards sobrepostos, com o primeiro no centro. Arrastar troca o esporte ativo; tocar expande o card ativo para explicar o match e apresentar o esporte. | A visão inicial destaca o primeiro lugar e permite comparar os três sem sair do resultado. A expansão responde por que o esporte combinou com a pessoa e abre espaço para conhecer sua história e características, preservando a descoberta como momento central da jornada (EMO-04). | A seleção por arrasto e a expansão por toque precisam ser distinguíveis e ter formas alternativas de interação. O conteúdo editorial novo ainda exige pesquisa e revisão para os esportes que puderem aparecer no pódio. | decisoes/resultado-cards-interativos.md |
| D05 | Q-FLX-03 | Pedir só o CEP, na busca de locais, e deduzir a cidade dele. | Com a cidade fora do cadastro (D02) e o CEP pedido só na busca de locais (D03), não sobra outro campo com que o CEP possa conflitar. Some a recusa por CEP de outra cidade. | CEP fora da área atendida precisa de uma mensagem própria na busca de locais (risco já anotado em D03). | … |
| D06 | Q-PER-02 | Quem chega de uma página pública sem conta cai em "Criar conta", com um link para entrar. | Com a conta obrigatória antes do quiz (D01), quem vem de uma página de esporte e ainda não fez o quiz provavelmente não tem conta. Criar conta é o caminho mais provável e Entrar continua a um toque. | Quem já tem conta e está sem sessão num aparelho novo precisa enxergar o link de entrar sem procurar. | … |
| D07 | Q-PER-03, Q-PER-04, Q-EMO-02 | Não medir antes do redesenho. Entrada e volta são redesenhadas juntas. | O produto ainda não foi divulgado e não tem usuários, então o banco não tem o que medir. As falhas da volta estão comprovadas no código (EMO-02, JOR-02), não dependem de proporção. | As prioridades entre os perfis continuam sendo hipótese. Depois do lançamento, a consulta em profiles e quiz_submissions (E043) passa a valer como acompanhamento. | … |
| D08 | Q-PER-01 | Criar uma home, tela nova que vem depois do primeiro resultado. Quem entra e já tem pelo menos uma tentativa vai para ela. | Resolve a volta que recomeça do quiz em branco (EMO-02, JOR-02, PER-01), dá porta de entrada ao catálogo, aos locais e à comunidade (ARQ-02) e ensina ao estreante o caminho de volta (EMO-05). O resultado continua sendo o pico do primeiro uso. | Uma home feita de blocos vazios ou fictícios (comunidade sem membros, locais inventados) cria um vale logo depois do pico. Ela deve começar só com o que tem conteúdo real. | … |
| D09 | S08 → home: como é a passagem no primeiro uso? | Um botão no fim do resultado leva à home. Não há redirecionamento automático. | A pessoa explora os cards (D04) no próprio ritmo e escolhe quando seguir. Pela regra do pico e do fim, o primeiro uso não deve terminar interrompendo a descoberta. | Quem sair do resultado sem tocar no botão só conhece a home na próxima entrada. | … |
| D10 | Conta sem tentativa: para onde vai ao entrar? | Direto para o quiz. A home só existe depois do primeiro resultado. | Sem resultado, a home não tem o que continuar e ficaria quase vazia. |  | … |
| D11 | Home: o que ela contém e em que ordem? | A home tem seis blocos, de cima para baixo: (1) moldura com o logo, que leva à home, e "Perfil" com rótulo; (2) saudação "Olá, <nome>" com uma linha de contexto sobre o esporte; (3) o esporte ativo como bloco principal, com imagem, porcentagem, uma linha de por que combina e "Trocar esporte"; (4) as ações desse esporte, que mudam com ele: "Onde praticar perto de você" (a única com destaque), Buddy Ticket, "Grupos de <esporte>" e "Conhecer <esporte>"; (5) o resultado, com o pódio compacto que reabre os cards, os resultados anteriores e "Refazer o quiz"; (6) outros esportes. No celular, os blocos 1 a 3 e a ação principal ficam na primeira dobra. | A ordem repete o modelo de objetos (você → resultado → esporte → onde praticar, com quem ir e com quem praticar), porque tudo o que existe depois do quiz pertence a um esporte. A saudação e o esporte ativo fazem o reencontro que falta hoje (EMO-02). As ações dão um próximo passo claro depois do pico. O resultado fica a um toque da raiz, em vez de três cliques abaixo dos grupos (ARQ-01, JOR-02), e cada destino tem um nome só (ARQ-04). | A saudação sozinha não resolve nada, porque a landing com sessão já diz "Olá, <nome>" (E038); quem resolve é o bloco de esporte logo abaixo. As posições precisam ser estáveis entre as visitas: trocar o esporte muda o conteúdo dos blocos 3 e 4, nunca a ordem. | … |
| D12 | Home: o que é o esporte ativo? | O esporte ativo começa como o 1º lugar do quiz, mas a pessoa pode trocar por qualquer esporte do catálogo. A lista de troca mostra primeiro o top 3 e depois o restante na ordem do ranking do quiz, com a porcentagem de cada um. | O quiz já ordena o catálogo inteiro e grava esse ranking com cada tentativa (src/features/quiz/domain/match.ts:63, src/features/quiz/actions.ts:68-74). Seguir essa ordem aproveita o que a pessoa respondeu e mantém a lista estável entre as visitas. A troca dá controle a quem se interessou por outro esporte. | Guardar na conta a escolha do esporte ativo é dado novo. Também falta definir o que acontece com a escolha quando a pessoa refaz o quiz. | … |
| D13 | Home: Buddy Ticket | O Buddy Ticket tem lugar na home. O que ele oferece foi definido em D17, e o peso em D18. | Hoje o convite promete uma aula grátis num local fictício. Na home, que a pessoa vê a cada volta, essa promessa se repetiria em toda visita. |  | … |
| D14 | Home: como a comunidade aparece? | A comunidade continua como tela própria (/comunidade). A home tem um atalho só para ela, "Grupos de <esporte ativo>", que abre a comunidade já filtrada pelo esporte ativo. O atalho mostra quantos grupos existem ou, se não houver nenhum, vira o convite "Nenhum grupo de <esporte> ainda · Criar o primeiro". Na comunidade filtrada e vazia, há duas saídas: criar o primeiro grupo e ver grupos de outros esportes. | O grupo pertence a um esporte, e o filtro por esporte já existe (src/app/(app)/comunidade/page.tsx:17). Um atalho filtrado segue o modelo de objetos e a etapa da jornada ("com quem pratico isso?"), além de fixar um nome só para a comunidade (ARQ-04). O destino é sempre o mesmo, e o texto do atalho antecipa o vazio antes do clique. | Como o produto começa sem usuários, quase todos os filtros vão estar vazios no lançamento. A comunidade depende do convite "Criar o primeiro" para não virar um vale logo depois do pico. | … |
| D15 | Trocar o esporte na comunidade altera o esporte ativo da home? | Não. A troca de esporte na comunidade é temporária e vale só para essa tela. O esporte ativo só muda pelo controle da home. | O esporte ativo é uma escolha de identidade, e o filtro é uma consulta momentânea. Manter os dois separados evita que a home mude sem a pessoa ter pedido. |  | … |
| D16 | Refazer o quiz depois de trocar o esporte ativo | Ao refazer o quiz, o esporte ativo volta a ser o novo 1º lugar. | Refazer é pedir uma resposta nova. Se a home seguisse com a escolha antiga, refazer pareceria não ter servido para nada. | Quem tinha escolhido outro esporte de propósito precisa trocar de novo. | … |
| D17 | Q-TEL-01 | O Buddy Ticket mantém a proposta original, com a primeira aula grátis para os dois e o local fictício do esporte. | A proposta será apresentada num evento, e o Buddy precisa aparecer como foi concebido. O local fictício é uma proteção deliberada: não promete nada em nome de um negócio real (src/features/buddy/tickets.ts:4-9). | Conflita com TEL-01 (alta). Fora do evento, quem recebe o convite pelo WhatsApp lê que a aula é grátis num lugar que não existe, e esse é o primeiro contato dele com o produto (ARQ-06). Gatilho de revisão: antes da divulgação pública ou quando houver um parceiro real. | … |
| D18 | Home: peso do Buddy Ticket | Na home, o Buddy Ticket é a segunda ação, logo abaixo de "Onde praticar", que continua sendo a única com destaque de ação principal. | O Buddy é o canal por onde chega gente nova e ataca a barreira de ir sozinho à primeira aula. Dois botões principais lado a lado repetiriam o problema de ações concorrendo do resultado atual (TEL-01). |  | … |
| D19 | Q-JOR-01 | Depois do quiz, o foco é só o resultado. O Buddy Ticket sai dessa tela e aparece só na home. A única ação de saída do resultado é o botão que leva à home (D09). "Refazer o quiz" e os caminhos para o esporte passam a morar na home. | Hoje, depois do pódio, três caminhos concorrem, e o único botão principal sai do produto (TEL-01, JOR-04). Com uma saída só, o pico (EMO-04) fica inteiro para a exploração dos cards (D04). Convidar alguém para uma aula pertence à etapa seguinte, de decidir ir, que é a da home. | No evento, o Buddy só aparece depois que a pessoa sai do resultado. A demonstração precisa passar pela home. O impulso de compartilhar no pico fica sem saída; se fizer falta, a saída natural é compartilhar o próprio resultado. | … |
| D20 | Q-ARQ-01 | O resultado não ganha item na navegação global. Ele mora no bloco 5 da home, a um toque do logo. | Com o logo levando à home para quem tem sessão, o resultado sai de três cliques abaixo dos grupos (ARQ-01) para um toque, sem acrescentar item ao cabeçalho. |  | … |
| D21 | Q-JOR-04 | O perfil fica só com os dados da conta. Resultados e grupos saem dele: os resultados moram na home e os grupos, na comunidade. | O perfil era o único caminho até o resultado, e o histórico ficava abaixo de "Seus grupos" (JOR-02). Com a home, o perfil pode ser só conta. | Quem procurar "meus grupos" precisa encontrá-los na comunidade. A comunidade deve mostrar os grupos da pessoa primeiro. | … |
| D22 | Q-ARQ-03 | Os locais continuam dentro de cada esporte (/locais/<esporte>). A porta de entrada é "Onde praticar", do esporte ativo, na home. | Dá acesso aos locais em dois toques, sem a tela nova de escolher esporte que um item próprio exigiria. |  | … |
| D23 | Q-INV-02 | Criar a tela de listagem de esportes, aberta pelo bloco "Outros esportes" da home. É uma lista vertical com os 20 esportes, na ordem do ranking do quiz e com a porcentagem de cada um. Tocar num esporte o expande ali mesmo, com o conteúdo sobre ele. Só um esporte fica aberto por vez, e a tela rola até o topo do que foi aberto. | As 20 páginas de esporte existem, mas não têm porta de entrada pela interface (ARQ-02, INV-01). Essa listagem e a home são as duas telas novas do plano. | O conteúdo expandido precisa existir para os 20 esportes (ver D26). | … |
| D24 | Q-ARQ-02, Q-ARQ-05 | O logo leva à home. Nesta rodada, a moldura das páginas públicas não é adaptada a visitantes sem conta, e o Buddy Ticket não exige que a pessoa convidada crie conta. | O foco da rodada é o caminho principal (cadastro, quiz, resultado, home). Manter a solução simples evita trabalho em cenários secundários antes do evento. | As páginas de esporte continuam indexáveis (E007) e /dupla recebe quem foi convidado (E069). Um visitante sem sessão que toque no logo nessas páginas cai na exigência de login da home. Rever quando a aquisição por busca ou por convite virar prioridade. | … |
| D25 | Q-TEL-03 | A landing atual (S01) sai do plano de design. A landing está sendo feita por fora do produto, e o plano começa no cadastro. | Decisão da pessoa responsável pelo produto. | A landing externa assume o papel de convencer a pessoa a criar a conta antes de ver qualquer resultado (D01). Vale ela mostrar o que o quiz devolve, como o pódio de exemplo. | … |
| D26 | Q-TEL-02, Q-OBJ-03, Q-JOR-02 | A página de cada esporte (/esporte/<slug>, que já existia no produto) sai. O conteúdo do esporte passa a morar no card aberto do resultado (D04). | O card aberto já mostra por que o esporte combinou, a história e as características dele (D04). Manter a página repetiria esse conteúdo em dois lugares. | O conteúdo editorial do card precisa existir para os 20 esportes, não só para os que aparecem no pódio, porque o esporte ativo pode ser qualquer um (D12). Três pontos dependiam da página: "Conhecer <esporte>" na home, a listagem "Outros esportes" (D23) e a saída de /dupla ("Ver como começar no <esporte>", E069). Os três precisam de um novo destino. As 20 páginas indexáveis também saem da busca (E007). | … |
| D27 | Onde fica a lista de resultados anteriores? | Criar a tela "Seus resultados", com a lista de todos os resultados, do mais recente para o mais antigo, mostrando a data e o 1º lugar de cada um. Cada item abre o resultado daquela data (/resultado/<id>, que já existe). O link "Seus resultados" fica sempre visível no bloco 5 da home e no perfil. Com um resultado só, a tela mostra esse resultado e uma mensagem que desperta curiosidade, com o botão "Refazer o quiz" (por exemplo: "Seu gosto por esporte muda com o tempo. Refaça o quiz daqui a alguns meses e veja se o seu esporte continua o mesmo."). | O resultado se repete a cada quiz, e a lista precisava de um lugar depois que saiu do perfil (D21). Os dois caminhos seguem onde as pessoas procuram por convenção. O link fixo mantém as posições estáveis da home, e a mensagem transforma o vazio em motivo para voltar, como o convite da comunidade (D14). |  | … |
| D28 | Q-OBJ-01 | O registro do quiz se chama "resultado" em todas as telas, identificado pela data ("Resultado de 3 de setembro"). A lista se chama "Seus resultados". "Tentativa" e "histórico" deixam de aparecer na interface. | Hoje o mesmo objeto tem três nomes (ARQ-04, E026, E027). Um nome só torna os links da home, do perfil e o título da tela coerentes. |  | … |
| D29 | Destinos que levavam à página do esporte | "Conhecer <esporte>" continua no bloco 4 da home e abre a listagem de esportes (D23) com o esporte ativo já expandido. O botão "Ver como começar no <esporte>" sai da tela do convite do Buddy (/dupla). | Com a página do esporte fora (D26), a listagem é o único lugar com o conteúdo de cada esporte. Na tela do convite, quem abre é o amigo, que não tem conta, e o Buddy continua simples (D24). | Sem esse botão, /dupla fica sem nenhuma saída para dentro do produto. | … |
| D30 | Q-JOR-03, Q-EMO-03 | As respostas do quiz são guardadas no navegador a cada pergunta, até o envio. Se a página recarregar ou a sessão cair, a pessoa entra de novo e continua de onde parou, com as respostas preservadas. | Hoje recarregar ou perder a sessão no envio apaga as dez respostas, e a mensagem de sessão expirada dá a entender que elas foram guardadas (EMO-03, JOR-05). A perda acontece logo antes do pico. Guardar no navegador resolve sem mudar o banco. | As respostas ficam só naquele aparelho e naquele navegador. A mensagem de sessão expirada precisa ser reescrita para dizer que as respostas estão guardadas. | … |
| D31 | Q-FLX-01 | Depois de qualquer desvio pela conta (sessão que caiu, link vencido, troca de senha, avaliação sem sessão), a pessoa volta à tela em que estava, com o que já tinha feito. Se não houver tela de origem, ela vai para a própria página inicial: a home, se já tem resultado, ou o quiz, se ainda não tem. | Hoje os seis desvios terminam na pergunta 1 do quiz em branco, e três deles nem guardam o destino (FLX-01). Uma regra só, apoiada em D08, D10 e D30, elimina a volta acidental ao começo. | Cada desvio precisa guardar a tela de origem, inclusive os que passam por um link de e-mail. | … |
| D32 | Q-FLX-02 | A troca de senha com sessão fica fora desta rodada. | Decisão da pessoa responsável pelo produto: não é prioridade agora. | Continua sem saída: o link de Editar perfil leva a Recuperar senha, que bloqueia quem está logado e manda para outra tela (FLX-04). | … |
| D33 | Q-ARQ-04 | O convite de dupla se chama "Buddy Ticket" em todas as telas. O botão pode descrever a ação, mas o nome do recurso é um só. | É a marca que será apresentada no evento. Hoje o mesmo recurso tem quatro nomes (E070). | O nome em inglês pode não dizer o que o recurso faz a quem não o conhece; o texto ao lado precisa explicar. | … |
| D34 | Q-OBJ-04 | Tirar do texto a promessa de comparar resultados ao longo do tempo. | Nenhuma tela permite essa comparação (OBJ-04). A tela "Seus resultados" (D27) já mostra o 1º lugar de cada data. |  | … |
| D35 | Q-OBJ-06 | Apagar a conta e os resultados pela interface fica fora desta rodada. | O produto ainda não tem usuários. | Rever antes da divulgação pública, porque hoje não há como encerrar a conta (OBJ-06). | … |
| D36 | Q-INV-03 | A descrição do site ("onde praticar na Grande Vitória e com quem") fica como está. | A promessa passou a ser verdadeira: locais, grupos e Buddy Ticket têm porta na home (D11). |  | … |


### context

- **goal:** Reorganizar a experiência inteira
- **deadline:** Hoje

#### constraints

- A landing é feita por fora do produto e não entra no plano (D25).

- **platform:** celular primeiro
- **implementation:** A própria pessoa usuária implementará


### waves

| id | name | goal | screens |
|---|---|---|---|
| W1 | Até o primeiro valor | Levar a pessoa do cadastro ao pico do resultado, com o menor atrito possível. | S02, S07, S08 |
| W2 | O que faz voltar | Dar à pessoa um lugar para voltar e um próximo passo real depois do resultado. | N01, L01 |
| W3 | O resto | Completar as portas que a home abre e ajustar as telas de conta. | N02, N03, C01, S10, S03 |


### screens

| id | name | route | wave | status | goal | decisions |
|---|---|---|---|---|---|---|
| S02 | Cadastro | /cadastro | W1 | já existe | Só nome, e-mail e senha. | D01, D02 |
| S07 | Quiz | /quiz | W1 | já existe | Respostas guardadas no navegador até o envio. | D30, D31 |
| S08 | Resultado | /resultado | W1 | já existe | Três cards interativos; botão para a home no fim; sem Buddy Ticket. | D04, D09, D19 |
| N01 | Home | a definir | W2 | nova | Seis blocos em torno do esporte ativo. | D08, D11, D12, D13, D14, D18, D20, D27 |
| L01 | Locais | /locais/[slug] | W2 | já existe | CEP pedido aqui, cidade deduzida dele. | D03, D05, D22 |
| N02 | Lista de esportes | a definir | W3 | nova | Lista vertical na ordem do ranking; cada esporte se expande no lugar. | D23, D26, D29 |
| N03 | Seus resultados | a definir | W3 | nova | Lista de resultados por data; com um só, mensagem de curiosidade e Refazer o quiz. | D27, D28, D34 |
| C01 | Comunidade | /comunidade | W3 | já existe | Abre filtrada pelo esporte ativo; o filtro não muda a home; vazio convida a criar. | D14, D15, D21 |
| S10 | Perfil | /perfil | W3 | já existe | Só dados da conta e link para Seus resultados. | D21, D27 |
| S03 | Entrar | /entrar | W3 | já existe | Leva à home ou ao quiz, conforme haja resultado. | D08, D10, D31 |


### outOfScope

- Landing (S01): feita por fora do produto (D25).
- Página de cada esporte (S12): removida (D26).
- Buddy Ticket (/dupla): mantém a proposta original e só perde um botão (D17, D29).
- Troca de senha com sessão (D32) e apagar conta (D35).
