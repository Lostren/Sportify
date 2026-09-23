# Comunidade · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta tela é a comunidade: a lista dos grupos de treino da Grande Vitória. Um grupo pertence a um esporte e a uma cidade, pode estar ligado a um local real, e é aberto: quem tem conta entra sozinho, sem pedir autorização. A tela exige conta.

A pessoa chega aqui pela home, tocando em "Grupos de <esporte>", o atalho do esporte ativo (o 1º lugar do quiz ou outro que ela escolheu na home). A comunidade abre **já filtrada por esse esporte** (D14). Também se chega pela tela de locais ("Grupos de <esporte>") e pelo endereço `/comunidade`, sem filtro.

O produto está sendo lançado agora e não tem usuários. No começo, quase todo filtro vai estar vazio. É por isso que esta tela precisa tratar o vazio como convite: sem isso, ela vira uma decepção logo depois do melhor momento do produto, o resultado do quiz.

Criar um grupo é outra tela (o formulário "Criar um grupo"). Aqui só se desenha a entrada para ela.

## Objetivo da tela

Achar um grupo do esporte para treinar junto, ou criar o primeiro quando ainda não há. A ação principal é **abrir um grupo**; no filtro vazio, passa a ser **"Criar o primeiro grupo de <esporte>"**.

## O que a pessoa precisa sentir

**Bem-vinda, e não sozinha.** Com grupos, a pessoa precisa ver em segundos se algum cabe na rotina dela (dia, hora, onde). Sem grupos, ela precisa sentir que chegou cedo, não que chegou num lugar abandonado: o vazio vira a chance de ser a primeira, e sempre há um próximo passo.

A foto do esporte no topo é o que faz a tela parecer um lugar com gente mesmo quando a lista está vazia.

## Hierarquia de conteúdo

1. **Topo com foto** (D43). Uma foto do esporte filtrado cobre o título "Comunidade", a frase que explica que os grupos são abertos e o filtro. Cantos arredondados embaixo, no máximo 300 px de altura, para o começo do primeiro card caber na primeira dobra. Uma camada escura, mais forte embaixo, onde ficam as pílulas, garante o contraste. A foto muda quando o filtro de esporte muda; em "Todos", uma foto genérica de um grupo treinando. No canto superior direito, um botão redondo "+" para "Criar um grupo". Ao rolar, a foto sai e a linha de pílulas fica presa no topo da tela.
2. **Filtro: três pílulas numa linha** (D44). "Esporte", "Cidade" e "Nível". Cada pílula abre uma folha que sobe de baixo com as opções (o mesmo componente nas três). A pílula com filtro aplicado fica preenchida e sólida e mostra o valor ("Surf", "Vitória", "Iniciante"); sem filtro, fica só com contorno e mostra o nome do campo. Escolher uma opção aplica o filtro na hora e fecha a folha, sem botão "Aplicar". A primeira opção de cada lista limpa o filtro. Na folha de esporte, o esporte ativo vem primeiro, com a marca "seu esporte", depois "Todos" e depois os outros esportes na ordem do resultado do quiz da pessoa. Trocar o esporte aqui vale só para esta tela: não muda o esporte da home (D15).
3. **Grupos do filtro** (D45), com o título "Grupos de <esporte>" (ou "Grupos de todos os esportes", sem filtro de esporte). Uma lista só. Os grupos de que a pessoa participa naquele esporte vêm primeiro, marcados; depois, os outros. Não existe uma seção separada "Seus grupos".
4. **Linha dos grupos da pessoa em outros esportes** (D45), só quando ela participa de algum: "Você também participa de grupos de <esporte>, <esporte>." Tocar troca o filtro de esporte para "Todos", onde os grupos dela aparecem no topo.

### O card de grupo (D46)

Três níveis, sem pílulas, sem seta e sem ícone ou emoji do esporte:

```
[Nome do grupo]                      Surf   ← esporte só no filtro "Todos"
Para quem está começando                    ← nível, em cinza

Sábados e domingos        Vila Velha
6h                        Nome do local     ← em cinza
────────────────────────────────────────
● Você administra              <N> pessoas
```

- **Topo:** o nome do grupo, que é o único link do card, e abaixo dele o nível em cinza.
- **Canto superior direito:** o nome do esporte em texto pequeno e cinza, **só no filtro "Todos"**. Em "Grupos de <esporte>" o canto fica vazio.
- **Meio, em duas colunas:** quando à esquerda (dias em cima, hora embaixo) e onde à direita (cidade ou bairro em cima, nome do local em cinza embaixo, quando houver). É o que decide se o grupo cabe na rotina.
- **Rodapé, depois de uma linha divisória:** à esquerda, só nos grupos da pessoa, um ponto de cor com "Você participa" ou "Você administra"; à direita, a contagem de pessoas.

## Textos reais

Copiados do produto, salvo os marcados como novos.

- Título: "Comunidade".
- Apoio: "Grupos de treino na Grande Vitória. Todos são abertos: dá para entrar sozinho, sem pedir autorização a ninguém."
- Botão "+" do topo: nome acessível "Criar um grupo".
- Pílulas sem filtro: "Esporte", "Cidade", "Nível". Primeira opção de cada folha: "Todos os esportes", "Todas as cidades" (opções como "Vitória — ES"), "Qualquer nível". Marca na folha de esporte: "seu esporte" (novo, D15).
- Título da lista: "Grupos de <esporte>" (novo, D14 e D28; hoje "Grupos que combinam com o filtro") e "Grupos de todos os esportes" (novo; hoje "Descobrir grupos").
- Papel no card: "Você participa" ou "Você administra".
- Linha do fim (novo, D45): "Você também participa de grupos de <esporte>." ou "Você também participa de grupos de <esporte> e <esporte>."
- Card de grupo:
  - membros: "1 pessoa", "<N> pessoas" ou "Sem ninguém ainda";
  - quando: "Terças e quintas" / "6h", "De segunda a sexta" / "7h30", "Todo dia" / "6h" (formatos do produto, com dias e hora em linhas separadas);
  - nível: "Para quem está começando", "Nível intermediário", "Nível avançado", "Todos os níveis" ou "Nível não informado".
- Filtro vazio (novo, D14): "Nenhum grupo de <esporte> ainda." e "O primeiro pode ser o seu. Quem cria vira administrador, e qualquer pessoa com conta entra depois, sem pedir autorização."
- Saídas do filtro vazio (novo, D14): botão verde "Criar o primeiro grupo de <esporte>" e link "Ver grupos de outros esportes".
- Vazio com outros filtros além do esporte (cidade ou nível): "Nenhum grupo com esses filtros. Tente afrouxar um deles, ou crie o primeiro."
- Só os grupos da própria pessoa no esporte (novo): "Ainda não há outros grupos de <esporte>."
- Nenhum grupo em lugar nenhum: "Ainda não há nenhum grupo. O primeiro pode ser o seu."
- Criação (outra tela, só para referência do destino): título "Criar um grupo", apoio "Você entra como administrador e qualquer pessoa com conta pode entrar depois, sem pedir autorização."

## Estados para desenhar

1. **Com grupos, e a pessoa participa de dois.** Filtro no esporte ativo (Surf). A lista "Grupos de Surf" começa com o grupo de Surf da pessoa ("Você administra") e segue com três grupos dos outros. No fim, "Você também participa de grupos de Corrida."
2. **Com grupos, pessoa sem grupos.** A lista começa direto nos grupos dos outros, sem rodapé de papel e sem a linha do fim. Na primeira dobra do celular: o topo com foto e o começo do primeiro card.
3. **Filtro vazio** (o esporte ativo não tem grupo, mas outros esportes têm). A mensagem "Nenhum grupo de <esporte> ainda.", o botão verde "Criar o primeiro grupo de <esporte>", que abre a criação já com o esporte escolhido (novo: hoje o formulário só vem preenchido quando se chega de um local), e o link "Ver grupos de outros esportes", que troca o filtro para "Todos". As duas saídas na primeira dobra. O "+" do topo some, para não haver duas ações de criar.
4. **Só o grupo da pessoa no esporte.** Ela está no único grupo do esporte. A lista mostra o grupo dela e, abaixo, "Ainda não há outros grupos de <esporte>." com "Ver grupos de outros esportes". O "+" do topo continua sendo a forma de criar.
5. **Nenhum grupo em nenhum esporte** (o lançamento). Topo com foto, mas sem pílulas (não há o que filtrar) e sem "+". Só a mensagem "Ainda não há nenhum grupo. O primeiro pode ser o seu.", a explicação de que o grupo é aberto e o botão verde "Criar o primeiro grupo de <esporte>". Sem "Ver grupos de outros esportes" (levaria a outro vazio). Este é o estado que a maioria vai ver nas primeiras semanas: desenhe-o com cuidado, como um começo e não como uma falha. Para saber que não há grupo nenhum, a tela precisa de uma contagem sem filtro que o código ainda não faz.
6. **Filtro "Todos".** Foto genérica no topo, título "Grupos de todos os esportes", os grupos da pessoa no topo e o nome do esporte no canto de cada card.
7. **Folha de esporte aberta.** A folha que sobe de baixo, com o esporte ativo e a marca "seu esporte" em primeiro, depois "Todos os esportes" e os outros na ordem do quiz. A opção atual marcada.
8. **Rolado.** A foto saiu e a linha de pílulas está presa no topo, sobre a lista.
9. **Carregando.** Topo com foto e pílulas visíveis; cards em esqueleto com o lugar do nome, do quando e do onde.
10. **Erro ao carregar os grupos.** Diferente do vazio, porque "não há grupos" seria mentira: "Não conseguimos carregar os grupos agora. Tente de novo em instantes." com "Tentar de novo" (novo). Nesse estado, não ofereça "Criar o primeiro" e esconda o "+".

## Identidade visual

Siga a direção visual já definida nas telas anteriores deste produto no Claude Design (D39). Os tokens atuais de `src/app/globals.css` ficam só como referência:

- Tema escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.

Componentes novos desta tela:

- Topo com foto, camada escura, título, apoio, "+" e a linha de pílulas.
- Pílula de filtro com dois estados (sem filtro, com contorno; com filtro, sólida com o valor) e a folha de opções que sobe de baixo.
- Card de grupo de três níveis, com as duas colunas e o rodapé separado por linha.
- Bloco de estado vazio com mensagem, botão verde e link secundário.

## Restrições

- Celular primeiro (360 a 430 px).
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px. Texto e pílulas sobre a foto também passam no contraste, com qualquer foto.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- O filtro de esporte daqui nunca muda o esporte ativo da home (D15). Não use o mesmo controle visual do "Trocar esporte" da home, para não sugerir que é a mesma coisa.
- O filtro vive no endereço da página (`?esporte=`, `?cidadeId=`, `?nivel=`): o link pode ser compartilhado e o "voltar" do navegador desfaz o filtro.
- No card, só o nome é link. O card inteiro não é clicável, para o leitor de tela não ler quatro linhas como um único link.
- A contagem de pessoas aparece antes de entrar; os nomes dos membros, não. Não desenhe avatares de membros no card nem no topo.
- A foto do topo é do esporte, nunca de um grupo ou local específico, e não pode sugerir que mostra as pessoas daquele grupo.

## Evite

- Dois botões verdes: "Criar o primeiro" é o único verde, e só aparece no vazio.
- Uma seção "Seus grupos" separada no topo, antes do filtro: os grupos da pessoa ficam dentro da lista (D45).
- Pílula para cada esporte: são 20. O esporte é uma pílula só, que abre a folha.
- Ícone, emoji ou pílula de esporte no card, e seta de "abrir" no card.
- Vazio sem saída, ou com uma saída que leva a outro vazio ("Ver grupos de outros esportes" quando não há grupo nenhum).
- Grupos, pessoas ou contagens de exemplo que pareçam reais (nomes de pessoas, fotos de pessoas, "12 pessoas"). Use marcadores.
- Número de participantes da comunidade inteira no topo: no lançamento seria zero.
- Chamar a tela ou o atalho por outros nomes ("Descobrir grupos", "Ver a comunidade"). O destino se chama Comunidade, e a lista filtrada, "Grupos de <esporte>".
