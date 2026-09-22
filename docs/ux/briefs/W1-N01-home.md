# Home · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

A home é uma tela nova (rota a definir; é o destino do logo). Ela só existe para quem já tem pelo menos um resultado do quiz: quem entra sem resultado vai direto para o quiz (D08, D10). A pessoa chega de três jeitos:

- **Pela primeira vez, vinda do resultado**, tocando em "Continuar" no fim da tela do resultado, logo depois de descobrir o próprio esporte.
- **Voltando dias depois**, ao entrar na conta ou tocar no logo. Hoje quem volta cai no quiz em branco e acha que perdeu o resultado; a home é a correção disso.
- **De qualquer outra tela**, pelo logo.

Tudo o que o Sportify oferece depois do quiz pertence a um esporte: os locais, os grupos e o convite. Por isso a home se organiza em torno de um **esporte ativo**: começa como o 1º lugar do quiz, e a pessoa pode trocar por qualquer outro.

## Objetivo da tela

Dar à pessoa um lugar para voltar e um próximo passo claro com o esporte dela. A ação principal é **"Onde praticar perto de você"**.

## O que a pessoa precisa sentir

**Reencontro e controle.** Quem volta precisa pensar "Achei. Era isso." nos primeiros segundos, antes de rolar: o próprio nome, o próprio esporte e a porcentagem, onde deixou. Hoje esse alívio só acontece depois de três telas e de um link sem nome. Quem chega pela primeira vez, vindo do resultado, precisa sentir que a descoberta continua: o esporte que acabou de conhecer está ali, com um próximo passo evidente e nada vazio ou inventado logo depois do pico.

## Hierarquia de conteúdo

São seis blocos, sempre nesta ordem (D11). A ordem repete a relação entre as coisas do produto: você, o seu esporte, o que fazer com ele, o resultado de onde ele veio e os outros esportes. **As posições nunca mudam entre visitas**: trocar o esporte muda o conteúdo dos blocos 3 e 4, nunca a ordem.

**Primeira dobra do celular:** os blocos 1, 2 e 3 e a ação "Onde praticar perto de você". Para isso caber em 360 px, o bloco 3 precisa ser compacto.

1. **Moldura.** O logo, que leva à home, e "Perfil" escrito, com rótulo (hoje o caminho é o nome da pessoa, sem rótulo, e ninguém o reconhece como menu). O perfil passou a ter só os dados da conta (D21). A moldura não tem mais "Comunidade" nem "Sair" (D41): a comunidade se abre pelo atalho de grupos do bloco 4, e sair da conta fica no perfil.
2. **Saudação.** "Olá, <nome>" e uma linha de contexto sobre o esporte, que muda com a situação (ver Textos reais). A saudação sozinha não resolve nada; quem faz o reencontro é o bloco seguinte.
3. **O esporte ativo.** O bloco principal da tela: imagem do esporte, nome, porcentagem, uma linha de por que combina e o controle **"Trocar esporte"** (D12).
   - "Trocar esporte" abre uma lista com o **top 3 primeiro** e depois **o restante na ordem do ranking do quiz**, cada um com a porcentagem. O esporte ativo aparece marcado. Os esportes que o quiz tirou por exigirem mar vêm no fim, sem porcentagem e com o motivo.
   - Escolher um esporte fecha a lista e troca o conteúdo dos blocos 3 e 4. A escolha fica guardada na conta: na próxima visita, o esporte ativo continua o escolhido.
   - Quando o esporte ativo não é o 1º lugar, o bloco diz a posição dele no resultado, para a pessoa saber que foi ela quem escolheu.
4. **As ações do esporte ativo.** Quatro itens, nesta ordem. Só o primeiro tem destaque de ação principal (D18).
   1. **"Onde praticar perto de você"** (ação principal). Abre a busca de locais daquele esporte (`/locais/<esporte>`), onde a pessoa usa a localização atual ou o CEP. A home não pede nenhum dos dois (D03, D22, D42).
   2. **Buddy Ticket**, logo abaixo, sem destaque de ação principal. O nome sozinho não diz o que é, então o texto ao lado precisa explicar: é um convite para a primeira aula de graça para a pessoa **e** para quem ela chamar, num local do esporte (D17, D33). O item mostra a promessa, uma linha de por que chamar alguém, o local (nome e cidade) e o botão "Chamar dupla", que abre o WhatsApp com a mensagem pronta. É o único lugar do Buddy Ticket no app (D19) e o caminho da demonstração no evento.
   3. **"Grupos de <esporte>"**. Um atalho para a comunidade já filtrada pelo esporte ativo (D14). Mostra quantos grupos existem ou, se não houver nenhum, vira o convite "Nenhum grupo de <esporte> ainda · Criar o primeiro". O destino é sempre o mesmo; o texto só antecipa o que a pessoa vai encontrar. Trocar o esporte lá dentro não muda o esporte ativo da home (D15).
   4. **"Conhecer <esporte>"**. Abre a lista de esportes com o esporte ativo já expandido, com a história e as características dele (D29).
5. **O resultado.** Um toque abaixo da raiz, sem item na navegação (D20).
   - Rótulo "Resultado de <data>" e o **pódio compacto**: os três primeiros com posição e porcentagem. Tocar no pódio (ou num dos três) reabre os cards do resultado, com esse esporte no centro.
   - O link **"Seus resultados"**, sempre visível, mesmo com um resultado só (D27). É a lista de todos os resultados por data.
   - **"Refazer o quiz"**, secundário. Ao refazer, o esporte ativo volta a ser o novo 1º lugar (D16).
6. **Outros esportes.** Os próximos do ranking, depois do pódio, com a porcentagem, e o acesso à lista dos 20 esportes (D23). Tocar num esporte abre a lista com ele expandido.

## Textos reais

Copiados do produto, salvo quando marcados como novos.

**Bloco 1 e 2**

- "Perfil" (novo, D11; hoje o link é o nome da pessoa)
- "Olá, <nome>." (existe hoje na landing com sessão)
- Linha de contexto, primeira visita: "Seu esporte, pelo quiz, é <esporte>. Veja por onde começar." (novo, D11)
- Linha de contexto, volta: "Seu esporte continua sendo <esporte>." (novo, D11)
- Linha de contexto, esporte trocado pela pessoa: "Você está explorando <esporte>." (novo, D12)
- Linha de contexto, depois de refazer o quiz: "Seu esporte agora é <esporte>, o 1º do seu novo resultado." (novo, D16)

**Bloco 3**

- Porcentagem: "<N>%" (como no resultado)
- Por que combina: "Bate com você em <ponto> e <ponto>." (ex.: "Bate com você em convívio e ambiente."). Os pontos são os seis do quiz: convívio, intensidade, curva de aprendizado, ambiente, estrutura e duração.
- Posição, quando não é o 1º: "<N>º no seu resultado" (novo, D12)
- Controle: "Trocar esporte" (D12)
- Título da lista de troca: "Trocar esporte". Separador depois do top 3: "Os outros, na ordem do seu resultado" (novo, D12)
- Esporte excluído na lista, motivo: "Precisa de praia ou mar por perto, o que não encaixa na sua rotina hoje."

**Bloco 4**

- "Onde praticar perto de você" (D11). Linha de apoio: "Locais de <esporte> em Vitória, Vila Velha, Cariacica e Serra, com endereço e distância até você." (adaptado da descrição da tela de locais, D42)
- Buddy Ticket, rótulo: "Buddy Ticket"
- Buddy Ticket, promessa: "Sua primeira aula de <esporte> é de graça — e a de quem for com você também."
- Buddy Ticket, explicação: "Ir sozinho na primeira vez é o que mais trava. O ticket vale para duas pessoas: chame alguém e vão juntos."
- Buddy Ticket, local: "<nome do local> · <endereço> · <cidade>" (exemplo do produto: "Escola de Surf Onda Limpa · Avenida da Enseada, 830 · Vila Velha". Os locais do Buddy Ticket são fictícios de propósito, para não prometer nada em nome de um negócio real. Não os misture com os locais reais da busca de locais.)
- Buddy Ticket, botão: "Chamar dupla" (abre o WhatsApp)
- Buddy Ticket, nota: "A pessoa não precisa ter conta no Sportify. Depois é só um de vocês falar com o local para marcar o dia."
- Mensagem que vai pelo WhatsApp (para o designer saber o que o amigo recebe, não aparece na tela): "Bora fazer uma aula experimental de <esporte> comigo? É de graça para nós dois, no <local> (<cidade>). Peguei um Buddy Ticket no Sportify — o convite está aqui: <link>". O link abre a página do convite, com o título "Te chamaram para uma aula de <esporte>."
- Grupos, com grupos: "Grupos de <esporte>" com "1 grupo" ou "<N> grupos" (novo, D14)
- Grupos, sem nenhum: "Nenhum grupo de <esporte> ainda · Criar o primeiro" (D14)
- "Conhecer <esporte>" (D29)

**Bloco 5 e 6**

- "Resultado de <data>", ex.: "Resultado de 3 de setembro" (D28)
- "Seus resultados" (D27)
- "Refazer o quiz"
- Linha junto de Refazer: "Refazer não apaga este resultado. Ele continua em Seus resultados." (novo, D28; hoje diz "cada tentativa vira uma linha do seu histórico")
- Título do bloco 6: "Outros esportes" (D23). Link: "Ver os 20 esportes" (novo, D23)

## Estados para desenhar

1. **Primeira visita, vinda do resultado.** Esporte ativo = 1º lugar. Linha "Seu esporte, pelo quiz, é <esporte>. Veja por onde começar." Os grupos provavelmente estão vazios (o produto começa sem usuários): desenhe com o convite "Criar o primeiro". "Seus resultados" aparece mesmo com um resultado só.
2. **Volta dias depois.** Mesma tela, mesmas posições. Linha "Seu esporte continua sendo <esporte>." O esporte ativo é o que ficou da última visita, inclusive se a pessoa tinha trocado.
3. **Esporte ativo trocado pela pessoa.** Ex.: 1º lugar Corrida, ativo Yoga. Blocos 3 e 4 mostram Yoga (porcentagem, "<N>º no seu resultado", "Grupos de Yoga", "Conhecer Yoga", o local do Buddy Ticket de Yoga). O bloco 5 continua mostrando o pódio do quiz, sem mudar. Desenhe também a lista de "Trocar esporte" aberta.
4. **Depois de refazer o quiz.** O esporte ativo volta a ser o novo 1º lugar, mesmo que a pessoa tivesse trocado, e a linha de contexto diz isso.
5. **Esporte sem nenhum grupo.** O atalho vira "Nenhum grupo de <esporte> ainda · Criar o primeiro" e continua levando à comunidade filtrada.
6. **Carregando.** A moldura e a saudação aparecem logo; os blocos 3 a 6 mostram a forma deles no lugar certo, para nada pular quando o conteúdo chegar.
7. **Erro em um bloco, sem derrubar a tela.** Cada bloco falha sozinho:
   - Contagem de grupos falhou: o atalho mostra só "Grupos de <esporte>", sem número, e continua funcionando.
   - Escolha de esporte ativo não carregou: usa o 1º lugar do quiz, sem alarme; "Trocar esporte" continua disponível.
   - Resultado não carregou (sem ele não há porcentagem nem pódio): moldura e saudação ficam, e no lugar dos blocos 3 a 6 aparece "Não conseguimos carregar seu resultado agora. Ele continua guardado." com "Tentar de novo" e o link "Seus resultados" (novo). Nunca "Você ainda não respondeu o quiz": a pessoa tem resultado, ou não estaria na home.
   - Falha ao salvar a troca de esporte: "Não conseguimos trocar agora. Tente de novo." (novo), e o esporte anterior continua ativo.

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela:

- **Bloco do esporte ativo** com imagem, nome, porcentagem, linha de porquê e "Trocar esporte". Hoje cada esporte tem só um emoji e uma cor (ex.: Yoga, 🧘); a imagem é conteúdo novo, então desenhe com emoji e cor como alternativa. A cor do esporte é acento, nunca fundo de texto.
- **Lista de troca de esporte**, com o top 3 separado do resto, porcentagem em cada item e o ativo marcado.
- **Item de ação**, na versão principal (só "Onde praticar") e na secundária.
- **Buddy Ticket.** Hoje ele tem cara de ingresso: borda tracejada em verde translúcido e uma linha picotada separando a promessa do local. Pode manter a ideia, desde que não pareça uma segunda ação principal.
- **Pódio compacto**, três linhas com posição, nome e porcentagem.

## Restrições

- Celular primeiro (360 a 430 px). Na primeira dobra: moldura, saudação, esporte ativo e "Onde praticar perto de você".
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- Uma só ação com destaque de ação principal: "Onde praticar perto de você" (D18). "Chamar dupla" é secundário.
- Ordem fixa dos seis blocos (D11). Nada entra entre eles, e trocar o esporte nunca reordena.
- Só conteúdo real (D08): nada de grupos, pessoas, depoimentos ou números de exemplo apresentados como reais. Porcentagens como "<N>%" e esportes do catálogo real.
- A lista de troca tem de funcionar por toque e teclado, e o leitor de tela anuncia o esporte ativo novo depois da troca.

## Evite

- **Dois botões principais lado a lado**, como "Onde praticar" e "Chamar dupla" com o mesmo peso. O resultado atual já sofre com ações concorrendo.
- **Blocos vazios ou inventados logo depois do pico**: lista de grupos vazia sem convite, locais fictícios como se fossem reais, contadores zerados sem ação.
- **Deixar o nome "Buddy Ticket" sozinho.** Sem a frase ao lado, quem não conhece não sabe que é um convite de aula grátis para dois.
- **Mudar a ordem ou esconder blocos conforme o esporte.** A pessoa decora onde as coisas ficam.
- **Mudar o esporte ativo sem a pessoa pedir**, por exemplo quando ela filtra outro esporte na comunidade.
- **Pedir CEP ou endereço na home.** O CEP é pedido na busca de locais, onde tem uso visível.
- **Prometer comparar resultados de datas diferentes** (D34). "Seus resultados" lista cada data com o 1º lugar, nada mais.
