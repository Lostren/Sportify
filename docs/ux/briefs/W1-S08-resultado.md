# Resultado · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta é a tela do resultado do quiz, com duas rotas: `/resultado` (o mais recente) e `/resultado/<id>` (um resultado de uma data específica). A pessoa já tem conta e chega de três lugares:

- **Do quiz**, logo depois de tocar em "Ver meu resultado" na décima pergunta. É a primeira vez que ela vê o resultado, e é o momento mais forte do produto inteiro.
- **Da home**, tocando no pódio compacto do bloco "resultado".
- **De "Seus resultados"**, a lista de todos os resultados por data.

O resultado é o pico da experiência e não divide a tela com mais nada. Os próximos passos (onde praticar, Buddy Ticket, grupos, refazer o quiz) moram na home, e a tela só aponta para lá no fim.

## Objetivo da tela

Mostrar os três esportes que mais combinam com a pessoa e deixar que ela entenda por que cada um combinou, no ritmo dela. A única saída é um botão no fim que leva à home (D09).

## O que a pessoa precisa sentir

**Realizada.** O pensamento que a tela precisa provocar é "Faz sentido. E ele diz por quê." Este é o único momento de nota máxima em toda a jornada mapeada: o objetivo de quem fez o quiz se cumpre com um número que se explica. Pela regra do pico e do fim, é o que a pessoa vai lembrar do Sportify. Por isso nada na tela pode competir com os cards: sem convite, sem lista longa, sem botão principal antes de ela terminar de explorar.

Quando o resultado é reaberto dias depois, o sentimento é outro: **alívio e controle** ("Achei. Era isso."). A pessoa reencontra o que tinha visto e sabe voltar para onde estava.

## Hierarquia de conteúdo

1. **Moldura do app.** Logo, que leva à home, e "Perfil". É a mesma moldura das outras telas com sessão.
2. **Sobretítulo e título.** O sobretítulo diz de quando é o resultado. O título dá o 1º lugar em uma frase. Logo abaixo, uma linha curta diz como ler a porcentagem e **nomeia os seis pontos** que o quiz mede. Essa linha substitui o bloco "Seu perfil", que saiu (D37). Sem ela, a pessoa perde a noção do que foi medido.
3. **Os três cards (D04).** É o coração da tela e precisa estar inteiro na primeira dobra do celular.
   - Três cards sobrepostos, o 1º lugar no centro e em destaque, o 2º e o 3º nas laterais, parcialmente visíveis.
   - **Card fechado:** imagem do esporte, posição (1º, 2º, 3º), nome, porcentagem e um controle visível para abrir o detalhe.
   - **Arrastar** para os lados troca o card ativo (o que fica no centro). **Tocar** no card ativo, ou no controle de abrir, expande o detalhe.
   - **Card aberto:** sobe para o topo da área de leitura e mostra, nesta ordem:
     1. Nome, porcentagem e a frase curta do esporte (ex.: Surf, "Dançar com o oceano").
     2. **Por que combina com você.** A explicação usa as palavras do quiz, não números. Primeiro os pontos em que a pessoa e o esporte se encontram (o sistema já calcula até dois por esporte). Depois, com honestidade, o ponto em que mais se afastam. Cada frase liga o que a pessoa respondeu ao jeito do esporte. Exemplo de formato, com o surf: "Ambiente: você quer ar livre e natureza, e o surf acontece no mar." É isso que devolve à pessoa a visão do próprio perfil de treino que o bloco dos eixos dava.
     3. **Conheça o esporte.** A história em poucas linhas, como ele se popularizou no mundo e no Brasil, nomes relevantes e as características. Esse texto ainda vai ser escrito para os 20 esportes; desenhe para textos de tamanho variável. Hoje existem, por esporte, uma descrição, uma lista de benefícios e uma curiosidade, que servem de exemplo de tom. Fotos ou prévias de vídeo são possíveis, sem formato definido.
     4. Um controle para fechar, que volta aos três cards com o mesmo card no centro.
   - Com o card aberto, a pessoa ainda consegue passar para o 2º e o 3º sem fechar (arrastando ou pelos controles alternativos), e a leitura recomeça do topo do novo card.
4. **Avaliação.** "Esse resultado faz sentido pra você?" com três respostas. Fica depois dos cards, discreta: é a única medida de qualidade do match e não é uma saída da tela.
5. **Saída para a home (D09).** Um botão no fim, o único botão principal da tela. Acima dele, uma linha diz o que vem a seguir e que o resultado fica guardado. Não há redirecionamento automático: a pessoa explora os cards e decide quando seguir.

**O que sai da tela atual e por quê:**

- O **Buddy Ticket** e o botão "Chamar dupla" (D19). Hoje ele é o único botão principal e leva para fora do produto, no meio do pico. Ele passa a morar na home.
- O bloco **"Seu perfil"** com as barras dos seis eixos (D37). Os cards abertos explicam o match, e o nome "Seu perfil" se confundia com a conta.
- **"Também combinam"** (4º ao 8º lugar) e **"Ficaram de fora"** (esportes excluídos por exigirem mar). Os links deles levavam à página de cada esporte, que deixou de existir (D26). O ranking completo fica na home, em "Trocar esporte" e em "Outros esportes".
- **"Refazer o quiz"** e a frase sobre o histórico (D19, D28). Refazer mora na home.

## Textos reais

Copiados do produto, salvo quando marcados como novos.

- Sobretítulo, primeira vez: "Seu resultado"
- Sobretítulo, resultado reaberto: "Resultado de <data>", ex.: "Resultado de 3 de setembro" (novo, D28; hoje é "Tentativa de <data>")
- Título: "<Esporte> é o que mais combina com você."
- Como ler a porcentagem: "A porcentagem mede o quanto as suas respostas se aproximam do jeito de cada esporte, em seis pontos: convívio, intensidade, curva de aprendizado, ambiente, estrutura e duração. Nenhum esporte chega a 100%, e isso é honesto." (novo, D37; hoje fala em "seu perfil" e "seis eixos")
- Frase curta de hoje para o porquê do match: "Bate com você em <ponto> e <ponto>." (ex.: "Bate com você em convívio e ambiente."). No card aberto ela vira a abertura do "Por que combina com você".
- Vocabulário dos seis pontos, para as frases do card aberto (é o mesmo do quiz):
  - Convívio: "sozinho, no meu ritmo" a "quanto mais gente, melhor"
  - Intensidade: "leve e constante" a "explosivo e exaustivo"
  - Curva de aprendizado: "quero participar hoje" a "topo meses até fluir"
  - Ambiente: "espaço fechado" a "ao ar livre e natureza"
  - Estrutura: "livre, sem plano" a "programa e progressão"
  - Duração: "até 40 minutos" a "mais de 2 horas"
- Controle de abrir o card: "Por que combina" (novo, D04). Fechar: "Fechar" (novo).
- Empate de porcentagem entre dois cards: "Empate com <esporte>" (novo, D04)
- Avaliação: "Esse resultado faz sentido pra você?" · "É com isso que a gente corrige o modelo. Dá para mudar de ideia depois." · botões "👍 Faz sentido", "🤔 Mais ou menos", "👎 Não combina" · confirmação "Anotado. Obrigado — isso muda o modelo de verdade."
- Avaliação que falhou: "Não salvamos sua avaliação. Tente de novo." (novo)
- Linha acima do botão, primeira vez: "Seu resultado fica guardado. A seguir: onde praticar <1º lugar>, o Buddy Ticket e os grupos." (novo, D09)
- Linha acima do botão, depois de refazer o quiz: "Seu esporte na home passa a ser <novo 1º lugar>." (novo, D16)
- Botão de saída, primeira vez: "Continuar" (novo, D09)
- Botão de saída, resultado reaberto: "Voltar para a home" ou "Voltar para Seus resultados", conforme a origem (novo)
- Aviso de resultado antigo: "Este não é o seu resultado mais recente. As respostas eram as daquele dia." com o link "Ver o resultado mais recente" (novo, D28; hoje diz "tentativa" e "resultado atual")

## Estados para desenhar

1. **Primeira vez, logo depois do quiz (o pico).** Sobretítulo "Seu resultado", o 1º lugar no centro, cards fechados. A pessoa vê os três na primeira dobra sem rolar. O botão "Continuar" fica no fim, fora da primeira dobra. Desenhe também o card aberto de cada posição e a passagem do 1º para o 2º com um card aberto.
2. **Primeira vez depois de refazer o quiz.** Igual ao anterior, com a linha "Seu esporte na home passa a ser <novo 1º lugar>." acima do botão.
3. **Reaberto a partir da home ou de Seus resultados.** Sobretítulo "Resultado de <data>". Um caminho de volta visível no topo e o botão de volta no fim, sempre para a tela de origem. Se a pessoa tocou num esporte específico do pódio compacto da home, esse card já abre no centro. A avaliação mostra a resposta dada antes, marcada.
4. **Reaberto, resultado antigo.** Como o anterior, com o aviso de que não é o mais recente **acima do título**, para ninguém ler o 1º lugar daquele dia como o de hoje.
5. **Carregando.** Com a marca do Sportify e a forma dos três cards ocupando o lugar deles, para a tela não pular quando o conteúdo chegar. Texto: "Carregando seu resultado…" (novo).
6. **Erro ao carregar.** Tem de ser diferente de "você nunca respondeu": hoje uma falha do banco leva ao quiz em branco, e a pessoa acha que perdeu tudo. Texto: "Não conseguimos abrir seu resultado agora. Ele continua guardado." com o botão "Tentar de novo" e o link "Voltar para a home" (novo).
7. **Resultado que não existe ou não é da pessoa** (`/resultado/<id>`). "Não encontramos esse resultado." com o link "Ver Seus resultados" (novo).
8. **Avaliação.** Nenhuma resposta, enviando (o botão mostra que está gravando e não aceita um segundo toque), gravada ("Anotado…") e falhou.
9. **Acessibilidade do arrasto (D04, risco).** O arrasto nunca é o único jeito de trocar de card. Desenhe as alternativas:
   - Tocar num card lateral o traz para o centro, sem abrir.
   - Controles visíveis de anterior e próximo, ou três marcadores de posição (1º, 2º, 3º) que dizem qual está ativo.
   - Teclado: cada card recebe foco; setas trocam o ativo; Enter ou Espaço abrem o detalhe; Esc fecha.
   - Leitor de tela: os três são lidos como uma lista ("1º lugar, Surf, <N>%"), e o card ativo é anunciado ao trocar.
   - Com "reduzir movimento" ligado no aparelho, a troca e a abertura acontecem sem animação de deslizar.
   - **Selecionar e abrir são gestos diferentes e precisam parecer diferentes.** Tocar num card lateral seleciona; tocar no card ativo, ou em "Por que combina", abre. O controle de abrir fica sempre visível no card ativo.

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela:

- **Card de esporte sobreposto**, fechado e aberto, com imagem, posição, nome e porcentagem. Hoje cada esporte tem só um emoji e uma cor própria (ex.: Surf, 🏄, `#1ABC9C`); a imagem é conteúdo novo. Desenhe com espaço para foto e com emoji e cor como alternativa enquanto não houver foto. A cor do esporte funciona como acento (borda, detalhe), nunca como fundo de texto: em algumas das 20 cores o texto não teria contraste.
- **Indicador de posição e seleção** dos três cards, que também serve de controle alternativo ao arrasto.
- **Bloco de avaliação** com três respostas em pílula, uma marcada.

## Restrições

- Celular primeiro (360 a 430 px). Os três cards cabem inteiros na primeira dobra.
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- Uma só ação principal, o botão de saída no fim (D09). Nenhum outro botão verde.
- A porcentagem é a proximidade real entre as respostas e o esporte, não a chance de gostar dele. Mostre o número como ele é: sem arredondar para cima, sem barras de "vitória" que exagerem a distância entre o 1º e o 2º quando ela é pequena.
- A troca por arrasto sempre tem alternativa por toque simples e por teclado.
- Nenhum dado inventado nos exemplos: porcentagens como "<N>%" e esportes do catálogo real (Basquete, Beach Tennis, Ciclismo, Corrida, CrossFit, Dança, Escalada, Futebol, Jiu-Jitsu, Judô, Kitesurf, Musculação, Natação, Skate, Skimboard, Stand Up Paddle, Surf, Tênis, Vôlei, Yoga).

## Evite

- **Qualquer coisa que dispute atenção com os cards**: Buddy Ticket, compartilhar, "Refazer o quiz", lista de outros esportes, links para fora da tela. Hoje três caminhos concorrem logo depois do pódio, e o único botão principal sai do produto.
- **Redirecionar para a home sozinho** ou mostrar o botão de saída antes dos cards. O primeiro uso não deve terminar interrompendo a descoberta.
- **Explicar o match com números ou barras.** A explicação é em palavras do quiz; o bloco de barras saiu por isso.
- **Chamar os pontos do quiz de "Seu perfil".** "Perfil" é a conta da pessoa.
- **Prometer comparar resultados de datas diferentes** (D34). Nenhuma tela faz essa comparação.
- **Tratar falha de leitura como "você ainda não respondeu".** Erro e vazio são mensagens diferentes.
- **Confirmar a avaliação antes de ela ser gravada.** "Anotado" só depois de salvar.
