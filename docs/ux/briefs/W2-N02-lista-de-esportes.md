# Lista de esportes · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta tela é nova. Ela mostra os 20 esportes do catálogo na ordem do resultado mais recente da pessoa, e cada um se abre ali mesmo para contar por que combina (ou não) com ela e como ele é. A pessoa já fez o quiz pelo menos uma vez: sem resultado, a home não existe e a pessoa vai direto ao quiz.

Ela chega por dois caminhos, os dois na home:

- **"Outros esportes"** (último bloco da home): a tela abre com tudo fechado, do topo.
- **"Conhecer <esporte>"** (ações do esporte ativo): a tela abre já rolada até o esporte ativo, com ele aberto (D29).

Esta tela substitui a página de cada esporte, que saiu do produto (D26). O conteúdo de cada esporte aberto é o mesmo do card aberto da tela de Resultado (D04). Se o card do Resultado já foi desenhado, reaproveite o mesmo bloco de conteúdo aqui.

## Objetivo da tela

Deixar a pessoa conhecer qualquer esporte do catálogo, na ordem do que mais combina com ela. A ação principal é **abrir um esporte**.

## O que a pessoa precisa sentir

**Curiosa, e com o próprio resultado ainda por perto.** Quem abre "Outros esportes" quer saber o que mais existe além do pódio, ou onde ficou o esporte que tinha em mente. A porcentagem ao lado de cada nome mantém a lista ligada ao que ela respondeu, e o "por que combina" transforma um número baixo em informação, não em rejeição. A tela não pode parecer um catálogo genérico: ela é a continuação do resultado.

## Hierarquia de conteúdo

1. **Título e uma linha de contexto.** Diz que são todos os esportes, na ordem do resultado mais recente. Sem isso, uma lista começando pelo pódio parece repetida.
2. **A lista dos 20, na ordem do ranking do quiz.** Cada linha fechada mostra:
   - a posição (1 a 20);
   - o emoji do esporte (ou imagem, se o Resultado e a home já usam imagem);
   - o nome e a frase curta do esporte (ex.: Vôlei, "Leveza, timing e força de grupo");
   - a porcentagem, com o mesmo peso visual que ela tem no Resultado;
   - uma marca "Seu esporte" no esporte ativo da home, para a pessoa se localizar;
   - um sinal de que a linha se abre.
   Os três primeiros podem ter mais presença que os outros, porque são o pódio, mas a lista é uma só.
3. **Os esportes que ficaram de fora do resultado**, no fim da mesma lista. O quiz não calcula porcentagem para esporte que a pessoa não pode praticar (hoje, os que precisam de mar: kitesurf, skimboard, stand up paddle e surf, quando ela responde no quiz que praia ou mar não fazem parte da rotina). Eles aparecem sem porcentagem, com o motivo em uma linha. Esconder esses esportes faria a lista ter menos de 20 sem explicação.
4. **Um esporte aberto** (só um por vez). Ao abrir, a tela rola até o topo do esporte aberto; o que estava aberto fecha. Conteúdo, de cima para baixo:
   1. **Por que combina com você.** A linha que o Resultado já calcula, a partir dos eixos em que a pessoa e o esporte mais se aproximam. É o primeiro porque é o que liga o esporte à pessoa.
   2. **Sobre o esporte.** A descrição e a história completa (como surgiu, como se popularizou no mundo e no Brasil, nomes relevantes). Logo depois, "No Espírito Santo".
   3. **Características.** "Como é na prática" (os seis eixos do esporte em barras), "O que ele te dá" (benefícios) e a curiosidade.
   4. **Para quem vai começar.** "Sua primeira vez" (antes "Como começar"), a orientação para iniciante, com o autor, e as dúvidas de quem começa, em pergunta e resposta. Por fim, o custo de entrada.
   5. **Onde praticar.** Um link "Onde praticar <esporte>" para a tela de locais desse esporte. Não troca o esporte ativo; só mostra os locais.

   *Atualizado em 24/09/2026.* A apresentação é centrada em "Sua primeira vez" e nas dúvidas de quem começa; a história é complemento. Todo bloco que vem da pesquisa editorial (`data/esportes/`) é omitido, com o título, quando ela não trouxe texto com fonte: o do Espírito Santo só aparece quando há fonte, o custo de entrada não cita estabelecimento, e o app não mostra fontes.

**Não há ação de "tornar este o meu esporte" na lista.** O esporte ativo só muda pelo controle "Trocar esporte" da home (D12, D15). Duas formas de trocar, em telas diferentes, criariam duas fontes para a mesma escolha e poriam uma segunda ação principal dentro de cada esporte aberto. Quem gostar de um esporte aqui tem o link de locais dele sem trocar nada, e a troca continua a um toque, na home. Se a pessoa responsável pelo produto quiser a troca também aqui, é uma decisão nova, fora deste brief.

## O que existe e o que falta de conteúdo por esporte

O catálogo (`src/features/sports/catalog/*.ts`) já tem, para os 20 esportes: nome, emoji, cor, frase curta, descrição, os seis eixos, os requisitos (mar), de três a cinco benefícios, uma curiosidade, "como começar" (hoje "Sua primeira vez") e os tipos de lugar onde se pratica.

**Falta**, e é conteúdo editorial novo (risco de D04 e D26):

- **História resumida**, como se popularizou no mundo e no Brasil, e nomes relevantes. Nenhum campo existe hoje, para nenhum dos 20.
- **Imagem** de cada esporte, se a direção visual usar imagem no lugar do emoji.
- **"Por que combina" para quem combina pouco.** O Resultado só escreve a linha quando há eixos próximos ("Bate com você em convívio e intensidade."). Nos esportes do meio e do fim da lista, esse motivo muitas vezes não existe. Precisa de uma regra e de um texto para o caso contrário (proposta abaixo).

Desenhe o bloco da história com um texto de marcação ("História de <esporte>, a escrever"), sem inventar fatos.

*Atualizado em 24/09/2026:* a história e o resto do conteúdo editorial chegaram pela pesquisa em `data/esportes/`, convertida por `npm run esportes:textos`. Na tela, não há mais marcação: o bloco sem texto some.

## Textos reais

Copiados do produto, salvo os marcados como novos.

- Título: "Todos os esportes" (novo).
- Contexto: "Na ordem do seu resultado mais recente, do que mais combina com você ao que menos combina." (novo)
- Marca do esporte ativo: "Seu esporte" (novo).
- Por que combina, quando há eixos próximos: "Bate com você em <eixo> e <eixo>." Os eixos têm estes nomes: convívio, intensidade, curva de aprendizado, ambiente, estrutura, duração.
- Por que combina, quando não há: "Combina menos com você: fica longe do que você respondeu em <eixo> e <eixo>." (novo, exige calcular os eixos mais distantes)
- Ficou de fora: "Ficou de fora do seu resultado. Precisa de praia ou mar por perto, o que não encaixa na sua rotina hoje." (a segunda frase é a do produto; a primeira é nova)
- Seções do esporte aberto: "Como é na prática", com a linha "Os mesmos seis eixos que descrevem você no quiz. É por isso que a porcentagem do resultado dá para conferir a olho."; "O que ele te dá"; "Sua primeira vez" (antes "Como começar"); "Orientação para iniciante"; "Dúvidas de quem começa"; "No Espírito Santo"; "Custo de entrada".
- Link: "Onde praticar <esporte>" (novo, mesmo nome do título da tela de locais).
- Exemplo real do catálogo, para preencher um esporte aberto (marque como exemplo): Vôlei, 🏐, "Leveza, timing e força de grupo"; curiosidade "O vôlei é o esporte coletivo com mais medalhas olímpicas na história do Brasil."; como começar "Procure grupos que jogam em praças, quadras públicas e praias. O vôlei de praia para iniciantes é um ótimo ponto de entrada — o ambiente é mais descontraído." Use "<porcentagem>" no lugar do número.

## Estados para desenhar

1. **Fechada** (chegada por "Outros esportes"). Título, contexto e os 20 esportes fechados, do 1º ao último, com os que ficaram de fora no fim. Na primeira dobra do celular: título e pelo menos os três primeiros.
2. **Um esporte aberto.** Um esporte do meio da lista aberto, com a tela rolada até o topo dele e o conteúdo completo. Mostre também a transição de trocar: tocar noutro fecha o atual e abre o novo. Desenhe um esporte aberto com motivo ("Bate com você em…") e um sem ("Combina menos com você…").
3. **Chegada com o esporte ativo aberto** (por "Conhecer <esporte>"). A tela já chega rolada até o esporte ativo, aberto, com a marca "Seu esporte". O título da tela pode ficar fora da vista; o esporte aberto é o que importa.
4. **Esporte que ficou de fora, aberto.** Sem porcentagem e sem "por que combina"; no lugar, o motivo de ter ficado de fora. O resto do conteúdo é igual.
5. **Carregando.** A ordem depende do resultado da pessoa, lido do banco. Esqueleto da lista com a marca (linhas com o lugar do nome e da porcentagem), sem piscar a lista em outra ordem.
6. **Erro ao ler o resultado.** O catálogo não depende do banco, então a tela não fica vazia: mostra no topo "Não conseguimos carregar o seu resultado agora. Os esportes aparecem em ordem alfabética, sem a sua porcentagem." com "Tentar de novo" (novo), e a lista em ordem alfabética. Os esportes abrem normalmente, sem o "por que combina".

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela:

- Linha de esporte que se expande (acordeão de um item aberto por vez), com posição, emoji ou imagem, nome, frase curta e porcentagem.
- O bloco de conteúdo do esporte aberto, o mesmo do card aberto do Resultado.
- Barras dos seis eixos do esporte. Cada esporte tem uma cor própria no catálogo; hoje ela entra só como acento fino (borda ou barra), nunca como fundo de texto, porque algumas cores não têm contraste.

## Restrições

- Celular primeiro (360 a 430 px).
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- Os 20 esportes, sempre. A ordem é a do ranking do resultado mais recente; empates saem na mesma ordem toda vez.
- Só um esporte aberto por vez. Abrir rola a tela até o topo do esporte aberto (D23); com "reduzir movimento" ligado, o salto é imediato.
- Cada linha é um botão que diz se está aberta ou fechada ao leitor de tela, e funciona por teclado. Ao abrir, o foco vai para o topo do conteúdo aberto.
- A porcentagem mede a proximidade entre o perfil da pessoa e o do esporte nos seis eixos. Nenhum esporte chega a 100%.

## Evite

- Um botão "Escolher este esporte" ou "Tornar meu esporte" dentro do esporte aberto (ver a justificativa na hierarquia).
- Botão verde em cada esporte aberto. Esta tela não precisa de botão verde: a ação principal é abrir um esporte.
- Separar a lista em "pódio" e "resto" com cabeçalhos: é uma lista só, na ordem do ranking.
- Esconder os esportes que ficaram de fora ou dar a eles uma porcentagem que o quiz não calculou.
- Inventar história, recordes ou nomes de atletas para preencher o bloco de história.
- Levar a uma página própria do esporte: ela não existe mais (D26).
