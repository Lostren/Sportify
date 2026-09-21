# 05 · Arquitetura da informação

> Gerado a partir de `data/05-arquitetura.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Arquitetura.

| Campo | Valor |
|---|---|
| Status | validado |
| Data | 2026-09-21 |
| Fontes | src/app/**, src/lib/supabase/middleware.ts, src/features/quiz/components/resultado.tsx, src/features/buddy/**, src/features/locations/components/lista-de-locais.tsx, src/features/auth/components/*.tsx |

**O produto já tem catálogo, locais e comunidade, mas a navegação continua sendo a do quiz: o resultado guardado fica a três cliques da landing, os locais a quatro, e só se chega a eles passando pelo quiz e pelo próprio nome.**

A árvore tem uma raiz (a landing) que não leva a nada além de conta e quiz, e o resto do produto pendurado em links de dentro do resultado e do perfil. São quatro molduras de navegação diferentes, e só a da área logada tem um item com nome ("Comunidade"); o resultado, os esportes e os locais não têm porta própria. Os mesmos destinos recebem de dois a cinco nomes. A proposta reorganiza o que existe em quatro seções com nome (Esportes, Quiz e resultado, Comunidade, Conta) numa moldura só.

| Número | O quê | Nota |
|---|---|---|
| 4 | molduras de navegação | landing sem cabeçalho, pública, de entrada e com sessão; só a última tem um item de menu com nome |
| 3 | cliques da landing ao resultado guardado | Fazer o quiz → o próprio nome → "Ver o resultado completo", abaixo de "Seus grupos" |
| 4 | cliques da landing até os locais | passando pelo quiz, pelo perfil e por um esporte do histórico; para o visitante, nenhum caminho |
| 5 | rótulos para a comunidade | Comunidade, Descobrir grupos, Ver a comunidade, Ver grupos de <esporte>, Ver os grupos que já existem |

## Achados

### ARQ-01 · O resultado guardado não tem lugar na navegação: fica atrás do próprio nome, abaixo dos grupos

Severidade **alta** · comprovado no código · E048, E051, E038, E065, E074, E062

- **O que acontece:** Nenhuma moldura tem um item para o resultado. Com sessão, a landing só oferece "Fazer o quiz" e Sair (E038), então o caminho mínimo é landing → quiz → o próprio nome no cabeçalho (E048) → rolar além de "Seus grupos" (E051) → "Ver o resultado completo": três cliques e uma rolagem. O lugar onde o resultado mora também não tem nome estável: é o nome da pessoa no cabeçalho e no título, "Seu perfil" na aba e "seu histórico" no fim do resultado (E074, E062). O logo da área logada devolve à landing, que recomeça esse caminho (E065).
- **Por que importa:** O resultado é o objeto que a conta obrigatória promete guardar e o motivo mais provável de alguém voltar (P4). Uma coisa que não tem nome nem item de menu só é achada por quem já sabe onde está.
- **O que isso causa:** É a causa estrutural de JOR-02, EMO-02 e EMO-05: quem volta refaz o quiz em vez de achar o que tinha. Enquanto o resultado não tiver porta própria, qualquer ajuste de rótulo no perfil só encurta a rolagem.

### ARQ-02 · Catálogo e locais ficam no fundo da árvore, sem porta de entrada pela interface

Severidade **alta** · comprovado no código · E007, E004, E075, E047, E067, E005

- **O que acontece:** A página de cada esporte só se alcança por links dentro do resultado, da tentativa antiga, do histórico ou do convite de dupla (E007); a landing cita "esportes mapeados" sem link (E075, E004). `/locais/<esporte>` só se alcança pelo link da página do esporte (E047). Para quem tem histórico, isso dá profundidade 3 para um esporte e 4 para os locais; para o visitante, nenhum caminho pela interface, só a busca externa. A descrição do site promete "onde praticar na Grande Vitória e com quem" (E005), e as duas coisas agora existem, mas nenhuma está a menos de quatro cliques da porta principal.
- **Por que importa:** Esportes e locais são o conteúdo mais concreto do produto e a resposta ao "e agora?" depois do resultado (JOR-04). Hoje eles funcionam como notas de rodapé do resultado, não como seções.
- **O que isso causa:** O visitante da landing (P1) não tem nada para explorar antes do cadastro (INV-01, PER-03), e quem já tem resultado precisa voltar ao histórico toda vez que quiser ver onde praticar. A ponte entre locais e comunidade (E067) existe, mas no fim da tela mais funda da árvore.

### ARQ-03 · Quatro molduras, e a navegação global some justamente fora da área logada

Severidade **alta** · comprovado no código · E066, E065, E073, E038, E022

- **O que acontece:** A landing não tem cabeçalho; esporte, locais e convite de dupla dividem a moldura pública, com o logo e "Fazer o quiz" para todo mundo (E066); entrar, cadastro, recuperação e também nova senha usam a moldura de entrada, só com o logo (E073); só as telas logadas têm Comunidade, o próprio nome e Sair. Quem tem sessão e abre a página de um esporte ou de locais perde esses três itens, porque a moldura pública não lê a sessão, por decisão de desempenho e busca (E022). O logo, igual em todas, leva à landing, que com sessão também não tem nenhum deles (E065, E038).
- **Por que importa:** A pessoa não consegue formar um mapa do produto quando o menu muda a cada zona e, em várias telas, simplesmente não existe. Para quem tem conta, cada ida a um esporte ou aos locais é uma saída da área logada sem caminho de volta além do botão do navegador.
- **O que isso causa:** Toda seção nova (locais e comunidade vieram depois do inventário) herda uma moldura diferente, e cada uma decide sozinha o que oferece. A unificação esbarra numa decisão técnica, a página estática, que precisa ser tomada antes do redesenho (Q-ARQ-02).

### ARQ-04 · O mesmo destino tem de dois a cinco nomes

Severidade **média** · comprovado no código · E068, E071, E070, E074, E021, E026, E027, E028

- **O que acontece:** `/comunidade` é "Comunidade", "Descobrir grupos", "Ver a comunidade", "Ver grupos de <esporte>" e "Ver os grupos que já existem" (E068). Os locais são "Onde se pratica", "Ver locais de <esporte> perto de você" e "Onde praticar <esporte>" (E071). O convite de dupla é "Buddy Ticket", "Chamar dupla", `/dupla` e "Seu convite para a primeira aula" (E070). `/quiz` é "Fazer o quiz", "Ver se combina com você" e "Refazer o quiz" (E021). A conta é o nome da pessoa, "Seu perfil" e "seu histórico" (E074), e "Seu perfil" também nomeia os eixos no resultado (E028). O registro do quiz é "resultado" e "tentativa" (E026, E027).
- **Por que importa:** Rótulos diferentes para o mesmo lugar fazem a pessoa achar que são lugares diferentes, e rótulos iguais para coisas diferentes ("Seu perfil") fazem achar que são o mesmo. "Buddy Ticket" é um termo em inglês num produto escrito em português.
- **O que isso causa:** Sem um vocabulário fixo, a proposta de navegação não tem nomes para os itens de menu. Resolve junto com Q-OBJ-01 e Q-OBJ-02, que já estão abertas.

### ARQ-05 · Links em telas públicas levam a área privada sem avisar que pedem conta

Severidade **média** · comprovado no código · E072, E067, E041, E066

- **O que acontece:** A tela de locais é pública, mas os links "Ver grupos de <esporte>" e "Criar grupo aqui" apontam para a comunidade, que é inteira privada (E072, E067). O visitante que clica cai em "Entrar", não em "Criar conta" (E041). O mesmo vale para "Fazer o quiz" no cabeçalho público (E066). Nada no link diz que ele pede conta.
- **Por que importa:** A fronteira entre o que se lê sem conta e o que exige conta não aparece na estrutura; a pessoa descobre depois do clique, numa tela que fala com quem já tem senha.
- **O que isso causa:** A tela de locais, que tem página própria para busca, repete com a comunidade o mesmo desvio que PER-02 descreve para o quiz. Quanto mais seções privadas forem ligadas a partir das públicas, mais vezes isso acontece.

### ARQ-06 · Duas portas só por mensagem e um beco na troca de senha

Severidade **baixa** · comprovado no código · E069, E073, E013

- **O que acontece:** `/dupla` só existe no link de WhatsApp que o convite monta e não é indexada (E069): é a porta de quem nunca ouviu falar do produto, e a única saída para dentro dele é a página do esporte. "Nova senha" só se alcança pelo link de e-mail, usa a moldura de entrada sem nenhum item além do logo (E073) e, ao salvar, leva ao quiz (E013).
- **Por que importa:** As duas entradas por mensagem são intencionais, mas o convidado chega sem contexto e o que tem pela frente é a página de um esporte e o quiz, sem a landing que explica o produto. Na troca de senha, a pessoa fica sem saber para onde ir, e o destino final não tem relação com o que ela fazia.
- **O que isso causa:** Baixo volume provável (hipótese, sem medição, E042). O convidado é o único perfil que chega ao produto por indicação de alguém que já usou, e a arquitetura não o trata como porta de entrada.

## Decisões em aberto

### Q-ARQ-01 · O resultado deve ter um item próprio na navegação global? Com que nome e apontando para onde?

ARQ-01: hoje ele está atrás do próprio nome, abaixo de "Seus grupos". Depende de Q-OBJ-01 (resultado ou tentativa), Q-PER-01 (para onde vai quem entra com histórico) e Q-JOR-04 (ordem do perfil).

- "Seu resultado" apontando para `/resultado`, com o histórico acessível de lá
- "Resultados" apontando para o histórico, que sai do perfil e ganha página própria
- Sem item novo: o nome no cabeçalho vira "Conta" e o histórico sobe para o topo do perfil

### Q-ARQ-02 · Como ter uma moldura só se as páginas públicas são estáticas e não leem a sessão?

ARQ-03: a moldura pública não lê a sessão por decisão de desempenho e busca (E022), e é por isso que ela mostra o mesmo cabeçalho a todos. Mesma raiz de Q-OBJ-03.

- Cabeçalho único que descobre a sessão no navegador, sem tornar a página dinâmica
- Tornar as páginas públicas dinâmicas e aceitar o custo
- Manter duas molduras, mas com os mesmos itens públicos (Esportes, Comunidade) nas duas

### Q-ARQ-03 · Os locais continuam só dentro de cada esporte ou ganham um lugar próprio na navegação?

ARQ-02: hoje `/locais/<esporte>` é a tela mais funda da árvore. Um lugar próprio exigiria escolher o esporte na própria tela de locais, o que é funcionalidade nova. Relaciona-se a Q-INV-02 (listagem de esportes) e Q-JOR-01 (próximo passo depois do resultado).

- Continuar dentro do esporte, com a listagem de esportes como porta (Q-INV-02)
- Item "Onde praticar" na navegação, que começa pedindo o esporte
- Levar do resultado direto aos locais do primeiro lugar

### Q-ARQ-04 · Qual o nome do convite de dupla em todas as telas?

ARQ-04: hoje são quatro nomes, um em inglês (E070).

- "Convite de dupla" em tudo, com "Chamar dupla" no botão
- "Aula em dupla"
- Manter "Buddy Ticket" como marca e explicar ao lado

### Q-ARQ-05 · Links de telas públicas para áreas que exigem conta devem avisar antes do clique?

ARQ-05: "Ver grupos de <esporte>" e "Criar grupo aqui" levam o visitante a "Entrar" sem aviso. A página pública não sabe se há sessão (E022). Relaciona-se a Q-PER-02.

- Dizer no próprio link que pede conta ("entre para ver os grupos")
- Mandar para "Criar conta" quando a origem é uma página pública
- Abrir a lista de grupos para leitura sem conta, o que muda as regras de acesso do banco

## Para as próximas fases

- 06 · Fluxos: usar `data.tree[].reachableFrom` como as arestas reais de navegação. Fluxos a detalhar: a volta de quem tem histórico até o resultado (ARQ-01), do resultado até os locais do primeiro lugar (ARQ-02), o clique do visitante em "Ver grupos" na tela de locais (ARQ-05) e a chegada do convidado por `/dupla` (ARQ-06).
- 07 · Telas: a moldura única proposta em `data.recommended` e `data.navigation` define o cabeçalho de todas as telas. S10 recebe a decisão de Q-ARQ-01; S12 e `/locais/[slug]` recebem os rótulos unificados de `data.labels`.
- Discussão: Q-ARQ-02 é técnica e condiciona a moldura única; Q-ARQ-01 e Q-ARQ-04 só fecham junto com Q-OBJ-01 e Q-OBJ-02.

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E004 | `src/app/page.tsx:53-66` | Landing tem só duas ações: criar conta ou entrar (visitante), fazer o quiz ou sair (com sessão) | Sim |
| E005 | `src/app/layout.tsx:10` | Descrição do site promete "onde praticar na Grande Vitória e com quem" | Sim |
| E007 | `src/app/(publico)/esporte/[slug]/page.tsx:16-17` | 20 páginas de esporte geradas no build, públicas e indexáveis | Sim |
| E013 | `src/features/auth/actions.ts:289-290` | Depois de definir a nova senha, redireciona para `/quiz` | Sim |
| E021 | `src/app/(publico)/esporte/[slug]/page.tsx:118-122` | O único botão da página do esporte é "Ver se combina com você", que leva a `/quiz` para todo mundo | Sim |
| E022 | `src/app/(publico)/layout.tsx:8-16` | A página do esporte é gerada no build e não lê a sessão, por decisão de desempenho e busca | Bastidor |
| E026 | `src/app/(app)/perfil/page.tsx:51` | O histórico se chama "Seus resultados"; cada item diz "resultado atual" (linha 87) ou "Ver esta tentativa" (linha 122) | Sim |
| E027 | `src/features/quiz/components/resultado.tsx:47` | A tela de uma tentativa antiga se apresenta como "Tentativa de <data>" e avisa "Esta não é a sua tentativa mais recente" (linha 64); o título da aba é "Uma tentativa sua" (resultado/[id]/page.tsx:8) | Sim |
| E028 | `src/features/quiz/components/resultado.tsx:106` | A seção com os 6 eixos da pessoa no resultado se chama "Seu perfil" | Sim |
| E038 | `src/app/page.tsx:45-57` | Com sessão, a landing diz "Olá, <nome>. Dez perguntas, e você vê o que combina com você." e oferece "Fazer o quiz" e Sair, para qualquer pessoa logada | Sim |
| E041 | `src/lib/supabase/middleware.ts:91-98` | Sem sessão, qualquer rota privada leva a `/entrar?proximo=<rota>`, nunca a `/cadastro`; a tela se chama "Entrar" e o convite a criar conta fica no rodapé do formulário, preservando o destino (`src/features/auth/components/formulario-entrar.tsx:75-83`) | Sim |
| E047 | `src/app/(publico)/esporte/[slug]/page.tsx:113-127` | Na seção "Onde se pratica", o link "Ver locais de <esporte> perto de você" leva a `/locais/<slug>`; no fim, "Ver se combina com você" aponta para `/quiz` fixo, sem nenhum parâmetro com o esporte | Sim |
| E048 | `src/app/(app)/layout.tsx:29-50` | Cabeçalho com sessão: logo, "Comunidade", nome do usuário (link para `/perfil`) e Sair | Sim |
| E051 | `src/app/(app)/perfil/page.tsx:62-86` | No perfil, "Seus grupos" vem antes de "Seus resultados", de propósito ("o histórico é registro do que já passou"); sem grupos, a seção mostra "Você ainda não entrou em nenhum grupo" e "Descobrir grupos" | Sim |
| E062 | `src/features/quiz/components/resultado.tsx:148-158` | No fim do resultado: "Refazer o quiz" e "Refazer não apaga este resultado — cada tentativa vira uma linha do seu histórico", com link para o perfil | Sim |
| E065 | `src/app/(app)/layout.tsx:25` | Nas três molduras com cabeçalho, a marca é um link para `/` | Sim |
| E066 | `src/app/(publico)/layout.tsx:18-34` | A moldura pública (logo e "Fazer o quiz") vale para as três rotas de `(publico)`: `/esporte/[slug]`, `/locais/[slug]` e `/dupla` | Sim |
| E067 | `src/app/(publico)/locais/[slug]/page.tsx:160-177` | O rodapé da tela de locais leva de volta à página do esporte ("Ver como é praticar <esporte>") e a `/comunidade?esporte=<slug>` ("Ver grupos de <esporte>") | Sim |
| E068 | `src/app/(app)/perfil/page.tsx:69-71` | No perfil, o link para `/comunidade` diz "Descobrir grupos" (sem grupo) ou "Ver a comunidade" (com grupo); no cabeçalho é "Comunidade", na tela de locais "Ver grupos de <esporte>" e em Criar um grupo "Ver os grupos que já existem" | Sim |
| E069 | `src/features/buddy/convite.ts:43-60` | O endereço `/dupla?t=<id>` só existe dentro da mensagem de WhatsApp que "Chamar dupla" monta; nenhum link interno aponta para ele, e a página é `noindex` | Bastidor |
| E070 | `src/features/buddy/components/ticket-de-dupla.tsx:38` | O convite de dupla se chama "Buddy Ticket" no sobretítulo, o botão diz "Chamar dupla" (linha 63), a rota é `/dupla` e a aba de quem recebe diz "Seu convite para a primeira aula" | Sim |
| E071 | `src/app/(publico)/locais/[slug]/page.tsx:91-93` | A tela de locais se intitula "Onde praticar <esporte>"; na página do esporte, a seção que leva até ela se chama "Onde se pratica" e o link diz "Ver locais de <esporte> perto de você" | Sim |
| E072 | `src/lib/supabase/middleware.ts:20-26` | As rotas privadas agora incluem `/comunidade` inteira, ao lado de `/quiz`, `/resultado`, `/perfil` e `/nova-senha` | Bastidor |
| E073 | `src/app/(auth)/layout.tsx:7-15` | A moldura de entrada tem só a marca, e vale também para `/nova-senha`, que exige sessão | Sim |
| E074 | `src/app/(app)/perfil/page.tsx:14` | A aba do perfil se chama "Seu perfil", o título na tela é o nome da pessoa (linha 42) e o link do cabeçalho também é o nome (`src/app/(app)/layout.tsx:47`) | Sim |
| E075 | `src/app/page.tsx:69-76` | Os números da landing ("esportes mapeados", perguntas, "3min para descobrir") são texto, sem link | Sim |

## Dados da fase

- **depthRule:** Profundidade = menor número de cliques a partir da landing (S01) para uma pessoa com sessão e pelo menos uma tentativa. `null` quando não há caminho pela interface. Rotas que ficaram fora do inventário (fase 00) aparecem pelo próprio endereço, sem ID de tela.

### tree

| id | label | route | parent | zone | depth | reachableFrom | note |
|---|---|---|---|---|---|---|---|
| S01 | Landing | / |  | publica | 0 | logo em todas as molduras, S10 (perfil ilegível), Sair | Sem cabeçalho. Visitante: Criar conta, Entrar. Com sessão: Fazer o quiz, Sair. |
| S02 | Criar conta | /cadastro | S01 | entrada | 1 | S01, S03 | Profundidade para o visitante; com sessão, redireciona para o quiz. |
| S03 | Entrar | /entrar | S01 | entrada | 1 | S01, S02, S04, S06, qualquer rota privada sem sessão | Destino de todo link privado clicado sem sessão, inclusive a comunidade. |
| S04 | Recuperar senha | /recuperar-senha | S03 | entrada | 2 | S03, S11 |  |
| S06 | Retorno do e-mail | /auth/callback |  | sistema |  | link do e-mail de recuperação | Sem tela; redireciona. |
| S05 | Nova senha | /nova-senha | S06 | sessao |  | S06 | Só pelo e-mail; moldura de entrada, sem itens além do logo. |
| S07 | Quiz | /quiz | S01 | sessao | 1 | S01, S08, S09, S10, S12 (dois botões), /locais/[slug] e /dupla (cabeçalho público), S02, S03 e S05 (depois de enviar) | Destino padrão depois de entrar, criar conta ou trocar a senha. |
| S10 | Perfil (o próprio nome no cabeçalho) | /perfil | S07 | sessao | 2 | cabeçalho logado (nome), S08 e S09 ("seu histórico"), S11 | Seções: dados da conta, "Seus grupos", "Seus resultados", nessa ordem. |
| S08 | Seu resultado | /resultado | S10 | sessao | 3 | S07 (envio), S10 ("Ver o resultado completo"), S09 ("Ver o resultado atual") | Depois do quiz é o destino imediato; na volta, só pelo histórico. |
| S09 | Tentativa de <data> | /resultado/[id] | S10 | sessao | 3 | S10 ("Ver esta tentativa") |  |
| S11 | Editar perfil | /perfil/editar | S10 | sessao | 3 | S10 | Volta por "Voltar ao perfil" ou "Cancelar". |
| S12 | Esporte (×20) | /esporte/[slug] |  | publica | 3 | S08, S09, S10 (pódio de cada tentativa), /locais/[slug], /dupla, busca externa | Sem nó pai: não existe `/esporte`. Para o visitante, só pela busca externa ou por um convite. |
| /locais/[slug] | Onde praticar <esporte> | /locais/[slug] | S12 | publica | 4 | S12 ("Ver locais de <esporte> perto de você"), busca externa | Moldura pública; o rodapé leva ao esporte e aos grupos daquele esporte. |
| /comunidade | Comunidade (e as rotas de grupo abaixo dela) | /comunidade | S07 | sessao | 2 | cabeçalho logado ("Comunidade"), S10 ("Descobrir grupos" / "Ver a comunidade"), /locais/[slug] ("Ver grupos de <esporte>", "Criar grupo aqui") | Privada inteira. Os grupos, a criação e a edição ficam abaixo dela e não são detalhados aqui. |
| /dupla | Seu convite para a primeira aula | /dupla |  | publica |  | link na mensagem de WhatsApp de "Chamar dupla" (S08) | Sem link interno e fora da busca; saída para S12 e, pelo cabeçalho, para o quiz. |


### labels

| label | where | issue |
|---|---|---|
| Comunidade / Descobrir grupos / Ver a comunidade / Ver grupos de <esporte> / Ver os grupos que já existem | cabeçalho logado, S10, /locais/[slug], /comunidade/novo | Cinco rótulos para `/comunidade` (E068). "Descobrir grupos" é também o título da seção de busca dentro da própria comunidade, o que ajuda; os outros não se repetem em lugar nenhum. |
| Onde se pratica / Ver locais de <esporte> perto de você / Onde praticar <esporte> | S12, /locais/[slug] | Três formas para a tela de locais (E071). "Onde se pratica" também é o título da lista de tipos de lugar genéricos da página do esporte, que não é a lista de locais. |
| Buddy Ticket / Chamar dupla / convite / Seu convite para a primeira aula | S08, /dupla | Quatro nomes para a mesma coisa, o mais destacado em inglês (E070). |
| Fazer o quiz / Ver se combina com você / Refazer o quiz | S01, cabeçalho público, S12, S08, S09, S10 | Três rótulos para `/quiz`. "Ver se combina com você" promete uma resposta sobre aquele esporte e entrega o quiz genérico (E021, JOR-03). |
| <nome da pessoa> / Seu perfil / seu histórico / Seus resultados | cabeçalho logado, S10, S08, S09 | O lugar da conta e do histórico não tem nome fixo: é o nome da pessoa no cabeçalho e no título, "Seu perfil" na aba, "seu histórico" no resultado e "Seus resultados" na seção (E074, E062, E026). |
| Seu perfil | S08, S09, S10 (título da aba) | Nomeia os seis eixos no resultado e a página da conta (E028, OBJ-03). |
| Seu resultado / Tentativa de <data> / Ver esta tentativa / resultado atual | S08, S09, S10 | O mesmo registro com dois nomes (E026, E027, OBJ-02). |
| Ver como é praticar <esporte> / Ver como começar no <esporte> / <nome do esporte> | /locais/[slug], /dupla, S08, S09, S10 | A página do esporte é chamada pelo nome no resultado e no histórico e por frases diferentes em locais e no convite. Aqui a variação é menor e aceitável, mas nenhuma delas diz que é a mesma página. |


### orphans

| screen | detail |
|---|---|
| S12 | Para o visitante, sem nenhuma entrada pela interface: a landing não lista nem liga esportes (E004, E075). Só pela busca externa ou por um convite de dupla. |
| /locais/[slug] | Uma só entrada, o link da página do esporte (E047). Para o visitante, herda a orfandade de S12. |
| /dupla | Sem link interno; só pela mensagem de WhatsApp (E069). Intencional, mas é uma porta de entrada sem a apresentação do produto. |
| S05 | Só pelo e-mail de recuperação, o que é esperado. É também um beco: moldura de entrada, sem nenhum caminho além do logo e do envio (E073). |
| S01 (com sessão) | Não é órfã, mas é um beco de navegação para quem tem conta: sem cabeçalho, só "Fazer o quiz" e Sair (E038). O logo de toda a área logada leva para cá (E065). |


### navigation

| system | current | gap | evidence |
|---|---|---|---|
| Global | Quatro molduras. Landing: nenhuma. Pública (esporte, locais, convite): logo e "Fazer o quiz". Entrada (entrar, cadastro, recuperação, nova senha): logo. Com sessão (quiz, resultado, perfil, comunidade): logo, "Comunidade", o próprio nome e Sair. | Esportes, resultado e locais não têm item em moldura nenhuma. Fora da área logada, quem tem conta perde Comunidade e perfil. O logo sempre leva à landing, que não tem menu. | E065, E066, E073, E048 |
| Local | O perfil divide-se em dados da conta, "Seus grupos" e "Seus resultados"; a página de um grupo tem o link "Comunidade" acima do título, a única trilha de volta do produto; Editar perfil tem "Voltar ao perfil" e "Cancelar". | O resultado não tem navegação interna nem trilha: é uma tela longa de seis blocos cujo único caminho para o histórico é um link no rodapé (E062). A página do esporte e a de locais não dizem de onde a pessoa veio. | E051, E062 |
| Contextual | Resultado, tentativa e histórico → páginas de esporte; esporte → locais; locais → esporte e grupos daquele esporte; convite → esporte; resultado → "seu histórico". | É o único jeito de chegar a esportes e locais, e só anda num sentido: a página do esporte não volta ao resultado (OBJ-01) e manda ao quiz em branco (E021). | E047, E067, E021 |
| Utilitária | Sair em toda a área logada e na landing com sessão; Criar conta e Entrar só na landing sem sessão. | Nas páginas públicas, o visitante não tem "Entrar" nem "Criar conta" no cabeçalho: só descobre a conta ao clicar em algo privado (ARQ-05). | E066, E041 |


### recommended

| id | label | route | screen | parent | new | depth | why |
|---|---|---|---|---|---|---|---|
| N1 | Início | / | S01 |  | false | 0 | ARQ-03: passa a ter a mesma moldura das outras telas, com os itens globais abaixo. Com sessão, deixa de ser um beco (orphans). |
| N2 | Esportes | /esportes |  |  | true | 1 | ARQ-02, INV-01: listagem das 20 páginas que já existem, como item global e ligada aos números da landing (E075). Rota nova com conteúdo existente; a decisão é Q-INV-02. |
| N3 | <Esporte> | /esporte/[slug] | S12 | N2 | false | 2 | ARQ-02: ganha um pai. Continua sendo destino do resultado e do convite. |
| N4 | Onde praticar <esporte> | /locais/[slug] |  | N3 | false | 3 | ARQ-02, ARQ-04: sobe de 4 para 3 cliques e usa o mesmo nome no título, na seção e no link da página do esporte. Um lugar próprio na navegação fica para Q-ARQ-03. |
| N5 | Quiz | /quiz | S07 |  | false | 1 | ARQ-04: um rótulo só para o caminho até o quiz ("Fazer o quiz" ou "Refazer o quiz"), e o item global troca para N6 quando há resultado, se Q-ARQ-01 for por esse caminho. |
| N6 | Seu resultado | /resultado | S08 |  | false | 1 | ARQ-01, JOR-02, EMO-05: o resultado vira item global e sai de 3 cliques para 1. Nome e destino dependem de Q-ARQ-01 e Q-OBJ-01. |
| N7 | Histórico de resultados | /resultado (seção) ou página própria | S10 | N6 | false | 2 | ARQ-01: a lista de "Seus resultados" passa a ficar sob o resultado, e não abaixo de "Seus grupos" no perfil. Onde ela mora exatamente é Q-ARQ-01 e Q-JOR-04. |
| N8 | Resultado de <data> | /resultado/[id] | S09 | N7 | false | 3 | ARQ-04, OBJ-02: mesmo nome do atual, com a data. |
| N9 | Comunidade | /comunidade |  |  | false | 1 | ARQ-03, ARQ-04: continua item global, agora também nas telas públicas, e um rótulo só nos links que levam a ela. Para o visitante, o link diz que pede conta (Q-ARQ-05). |
| N10 | Sua conta | /perfil | S10 |  | false | 1 | ARQ-01, ARQ-04, OBJ-03: item com nome em vez do próprio nome da pessoa; fica com os dados, os grupos da pessoa e Sair. Libera "Seu perfil" para os eixos (Q-OBJ-02). |
| N11 | Editar dados | /perfil/editar | S11 | N10 | false | 2 | Sem mudança de lugar; o rótulo acompanha "Sua conta". |
| N12 | Entrar | /entrar | S03 |  | false | 1 | ARQ-03, ARQ-05: "Entrar" e "Criar conta" aparecem no cabeçalho de todas as telas para quem não tem sessão, não só na landing. |
| N13 | Criar conta | /cadastro | S02 |  | false | 1 | ARQ-05, PER-02: destino dos links privados clicados a partir de telas públicas, se Q-ARQ-05 e Q-PER-02 forem por esse caminho. |
| N14 | Recuperar senha | /recuperar-senha | S04 | N12 | false | 2 | Sem mudança. |
| N15 | Nova senha | /nova-senha | S05 | N14 | false |  | ARQ-06: continua só pelo e-mail, mas com a moldura da área logada, já que a pessoa tem sessão ali. |
| N16 | Convite de dupla | /dupla |  |  | false |  | ARQ-06, ARQ-04: continua fora da navegação, mas com a moldura comum (Início e Esportes à mão) e um nome só (Q-ARQ-04). |

