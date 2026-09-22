# Seus resultados · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta tela é nova. Cada vez que a pessoa faz o quiz, o produto guarda um resultado novo, e nenhum é apagado. "Seus resultados" é a lista desses resultados. Antes, ela ficava no fim do perfil, abaixo dos grupos, e era o único caminho de volta ao resultado; quem voltava ao produto não a encontrava (D21, D27).

A pessoa chega aqui por dois links fixos, sempre visíveis, com o mesmo nome:

- **na home**, no bloco do resultado (o quinto bloco, abaixo das ações do esporte ativo);
- **no perfil**, que agora guarda só os dados da conta.

Quem chega já fez o quiz pelo menos uma vez. Muita gente vai ter um resultado só.

## Objetivo da tela

Reencontrar um resultado pela data e abri-lo. A ação principal é **abrir um "Resultado de <data>"**.

## O que a pessoa precisa sentir

**No controle, com alívio.** A pior experiência de quem volta ao produto hoje é achar que perdeu o resultado. O melhor momento da volta é o contrário: ver o próprio esporte, com a porcentagem, direto na lista, sem abrir outra tela. Por isso cada item já mostra o 1º lugar.

Com um resultado só, a tela não pode parecer vazia nem um aviso de "falta algo". Ela vira um convite com curiosidade: o gosto por esporte muda, e refazer o quiz daqui a um tempo mostra se mudou.

## Hierarquia de conteúdo

1. **Título "Seus resultados"** e uma linha que diz que cada quiz vira um resultado novo e que nenhum some. É a garantia que a pessoa veio buscar.
2. **A lista, do mais recente para o mais antigo.** Cada item é um toque só e mostra:
   - "Resultado de <data>";
   - o 1º lugar daquele dia: emoji (ou imagem, se a home e o Resultado usam imagem), nome do esporte e porcentagem;
   - no primeiro item, a marca "Mais recente".
   O item inteiro abre o "Resultado de <data>" (a tela do resultado daquele dia, `/resultado/<id>`). O mais recente vem primeiro porque é o que manda na home.
3. **Refazer o quiz.** Botão secundário no fim da lista. Quando a pessoa trocou o esporte ativo da home por outro que não é o 1º lugar, uma linha junto do botão avisa que refazer o quiz devolve o esporte ativo ao novo 1º lugar (D16). O aviso fica colado ao botão porque é ali que a consequência acontece.

Com **um resultado só**, a ordem é a mesma, mas o bloco 3 muda: a mensagem de curiosidade vem logo abaixo do único item, com "Refazer o quiz".

## Textos reais

- Título: "Seus resultados" (nome fixo, D28).
- Linha de apoio, com vários resultados: "Cada vez que você refaz o quiz, um resultado novo entra aqui. Nenhum some." (novo, D28 e D34; substitui a frase atual do perfil, que prometia mostrar se as respostas ou o modelo mudaram, o que nenhuma tela faz)
- Item: "Resultado de <data>", com a data por extenso sem o ano quando é o ano corrente (ex.: "Resultado de 3 de setembro") e com o ano nos demais (ex.: "Resultado de 3 de setembro de 2025"). (novo, D28)
- Marca do primeiro item: "Mais recente" (novo; substitui "resultado atual").
- 1º lugar no item: "<emoji> <Esporte> · <porcentagem>%". Exemplo com esporte real do catálogo, porcentagem como marcador: "🏐 Vôlei · <porcentagem>%".
- Mensagem com um resultado só (D27): "Seu gosto por esporte muda com o tempo. Refaça o quiz daqui a alguns meses e veja se o seu esporte continua o mesmo."
- Botão: "Refazer o quiz".
- Aviso de D16, só quando o esporte ativo foi trocado: "Ao refazer, o esporte da sua home volta a ser o novo 1º lugar. Hoje ele é <esporte escolhido>." (novo, D16)
- Sem nenhum resultado (caso raro, ver estados): "Você ainda não respondeu o quiz. São dez perguntas e três minutos." e o botão "Fazer o quiz" (textos atuais do perfil).

## Estados para desenhar

1. **Um resultado.** Título, o único item ("Resultado de <data>", com a marca "Mais recente" e o 1º lugar), a mensagem de curiosidade e "Refazer o quiz". Não mostre a linha "Cada vez que você refaz…", que só faz sentido com mais de um. Tudo na primeira dobra do celular.
2. **Vários resultados.** Título, linha de apoio, a lista com três a cinco itens e "Refazer o quiz" no fim. Mostre um caso em que o 1º lugar mudou de um resultado para outro e um em que se repetiu: a lista não comenta a diferença, só mostra.
3. **Esporte ativo trocado.** Variante de 1 ou 2 com o aviso de D16 junto de "Refazer o quiz".
4. **Carregando.** Esqueleto com a marca: o título já aparece e os itens viram blocos com o lugar da data e do esporte.
5. **Erro ao ler os resultados.** Precisa ser diferente de "não há resultados", porque a pessoa acharia que perdeu o que tinha (hoje, no perfil, uma falha de leitura aparece como "Você ainda não respondeu o quiz"). Texto: "Não conseguimos carregar seus resultados agora. Eles continuam guardados na sua conta. Tente de novo em instantes." com "Tentar de novo" (novo).
6. **Nenhum resultado.** Só acontece se alguém sem quiz abrir o link do perfil. Mostra a frase de "Você ainda não respondeu o quiz…" e "Fazer o quiz", que aqui é o botão principal.

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componente novo desta tela:

- Item de resultado: um card inteiro clicável com a data, a marca opcional "Mais recente" e o 1º lugar (emoji ou imagem, nome, porcentagem). Se a home já desenhou o pódio compacto do bloco 5, use a mesma linguagem para o 1º lugar.

## Restrições

- Celular primeiro (360 a 430 px).
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- A lista mostra todos os resultados. Hoje a leitura do banco para nos 20 mais recentes; se isso continuar, a tela diz "Mostrando os 20 mais recentes." no fim da lista.
- Cada item é um link só (o card inteiro), com um nome acessível que diz a data e o esporte, e não um card com vários links dentro.
- Ordem sempre do mais recente para o mais antigo. Sem filtros nem ordenação alternativa.

## Evite

- Prometer comparar resultados ao longo do tempo: nada de "veja o que mudou", gráfico de evolução ou diferença entre respostas (D34).
- As palavras "tentativa" e "histórico", em qualquer lugar (D28).
- O ranking inteiro em cada item: o item mostra a data e o 1º lugar. O resto está a um toque, no próprio resultado.
- Botão verde em "Refazer o quiz" quando há resultado: a ação principal é abrir um resultado, e o convite a refazer é para daqui a meses, não agora.
- Tratar o estado de um resultado só como vazio ou erro (ilustração de "nada aqui", tom de falta).
