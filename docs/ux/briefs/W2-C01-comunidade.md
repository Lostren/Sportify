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

Quem já participa de grupos chega aqui para achá-los. Eles saíram do perfil (D21), então ficam no topo.

## Hierarquia de conteúdo

1. **Título "Comunidade" e a frase que explica que os grupos são abertos.** É o que tira o medo de "entrar num grupo de desconhecidos".
2. **Seus grupos**, quando a pessoa participa de algum. Todos os grupos dela, de qualquer esporte, sem filtro, com o papel dela em cada um ("Você participa" ou "Você administra"). Vêm antes da busca porque são compromisso marcado ("sábados, 7h") e porque é aqui que a pessoa vai procurá-los (D21). Sem grupos, a seção não aparece: nada de convite vazio no topo.
3. **Filtro.** Esporte (já com o esporte ativo escolhido), Cidade e Nível. No seletor de esporte, o esporte ativo tem a marca "seu esporte", para a pessoa voltar a ele. Trocar o esporte aqui vale só para esta tela: não muda o esporte da home (D15). Da home, "Grupos de <esporte>" abre sempre com o esporte ativo.
4. **Grupos do filtro**, com o título "Grupos de <esporte>" (ou "Grupos de todos os esportes", sem filtro de esporte). Cada grupo é um card:
   - o nome, que é o link para a página do grupo;
   - quantas pessoas participam;
   - o emoji e o nome do esporte;
   - onde treina ("<local> · <cidade>" ou só a cidade);
   - quando se encontra ("Terças e quintas, 6h"), antes do nível, porque é o que decide se o grupo cabe na rotina;
   - o nível, numa pílula.
   Os grupos da própria pessoa não se repetem aqui: já estão no bloco 2.
5. **Criar um grupo.** Com grupos na lista, é um botão secundário no fim (ou no topo, discreto), porque a ação principal é entrar num que já existe. No filtro vazio, sobe e vira o botão verde (ver estados).

## Textos reais

Copiados do produto, salvo os marcados como novos.

- Título: "Comunidade".
- Apoio: "Grupos de treino na Grande Vitória. Todos são abertos: dá para entrar sozinho, sem pedir autorização a ninguém."
- Seção: "Seus grupos". Papel: "Você participa" ou "Você administra".
- Seção da busca: "Grupos de <esporte>" (novo, D14 e D28; hoje "Grupos que combinam com o filtro") e "Grupos de todos os esportes" (novo; hoje "Descobrir grupos").
- Filtro: "Esporte" (vazio: "Todos"), "Cidade" (vazio: "Todas"; opções como "Vitória — ES"), "Nível" (vazio: "Qualquer"), botão "Filtrar". Marca no seletor: "seu esporte" (novo, D15).
- Card de grupo:
  - membros: "1 pessoa", "<N> pessoas" ou "Sem ninguém ainda";
  - quando: "Terças e quintas, 6h", "De segunda a sexta, 7h30", "Todo dia, 6h" (formatos do produto);
  - nível: "Para quem está começando", "Nível intermediário", "Nível avançado", "Todos os níveis" ou "Nível não informado".
- Botão de criação, com grupos: "Criar um grupo".
- Filtro vazio (novo, D14): "Nenhum grupo de <esporte> ainda." e "O primeiro pode ser o seu. Quem cria vira administrador, e qualquer pessoa com conta entra depois, sem pedir autorização."
- Saídas do filtro vazio (novo, D14): botão verde "Criar o primeiro grupo de <esporte>" e link "Ver grupos de outros esportes".
- Vazio com outros filtros além do esporte (cidade ou nível): "Nenhum grupo com esses filtros. Tente afrouxar um deles, ou crie o primeiro."
- Só os grupos da própria pessoa no esporte (novo): "Além dos seus, ainda não há outros grupos de <esporte>."
- Nenhum grupo em lugar nenhum: "Ainda não há nenhum grupo. O primeiro pode ser o seu."
- Criação (outra tela, só para referência do destino): título "Criar um grupo", apoio "Você entra como administrador e qualquer pessoa com conta pode entrar depois, sem pedir autorização."

Exemplo de card, com esporte real do catálogo e o resto como marcador: "Nome do grupo" · "<N> pessoas" · 🏐 Vôlei · "Nome do local · Vitória" · "Sábados, 7h" · "Todos os níveis".

## Estados para desenhar

1. **Com grupos, e com os da pessoa em cima.** "Seus grupos" com dois grupos (um com "Você administra"), o filtro no esporte ativo e a lista "Grupos de <esporte>" com três grupos. "Criar um grupo" como secundário.
2. **Com grupos, pessoa sem grupos.** Sem a seção "Seus grupos": o filtro e a lista sobem. Na primeira dobra do celular: título, filtro e o começo do primeiro card.
3. **Filtro vazio** (o esporte ativo não tem grupo, mas outros esportes têm). A mensagem "Nenhum grupo de <esporte> ainda.", o botão verde "Criar o primeiro grupo de <esporte>", que abre a criação já com o esporte escolhido (novo: hoje o formulário só vem preenchido quando se chega de um local), e o link "Ver grupos de outros esportes", que tira o filtro de esporte e mostra todos. As duas saídas na primeira dobra.
4. **Só os grupos da pessoa no esporte.** Ela está no único grupo do esporte. A lista do filtro não pode dizer "Nenhum grupo de <esporte> ainda", porque o grupo dela existe e aparece logo acima. Use "Além dos seus, ainda não há outros grupos de <esporte>." com "Ver grupos de outros esportes"; "Criar um grupo" fica secundário.
5. **Nenhum grupo em nenhum esporte** (o lançamento). Sem filtro (não há o que filtrar) e sem "Ver grupos de outros esportes" (levaria a outro vazio). Só a mensagem "Ainda não há nenhum grupo. O primeiro pode ser o seu.", a explicação de que o grupo é aberto e o botão verde "Criar o primeiro grupo de <esporte>". Este é o estado que a maioria vai ver nas primeiras semanas: desenhe-o com cuidado, como um começo e não como uma falha. Para saber que não há grupo nenhum, a tela precisa de uma contagem sem filtro que o código ainda não faz.
6. **Carregando.** Esqueleto com a marca: título e filtro visíveis, cards com o lugar do nome, do horário e da pílula.
7. **Erro ao carregar os grupos.** Diferente do vazio, porque "não há grupos" seria mentira: "Não conseguimos carregar os grupos agora. Tente de novo em instantes." com "Tentar de novo" (novo). Nesse estado, não ofereça "Criar o primeiro".

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela:

- Card de grupo: nome como link, contagem de pessoas, esporte, onde, quando e pílulas de nível e de papel.
- Filtro de três campos, que no celular pode virar um controle compacto (o esporte à vista, cidade e nível recolhidos), desde que o esporte filtrado fique sempre visível.
- Bloco de estado vazio com mensagem, botão verde e link secundário.

## Restrições

- Celular primeiro (360 a 430 px).
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- O filtro de esporte daqui nunca muda o esporte ativo da home (D15). Não use o mesmo controle visual do "Trocar esporte" da home, para não sugerir que é a mesma coisa.
- O filtro vive no endereço da página (`?esporte=`, `?cidadeId=`, `?nivel=`): o link pode ser compartilhado e o "voltar" do navegador desfaz o filtro.
- No card, só o nome é link. O card inteiro não é clicável, para o leitor de tela não ler quatro linhas como um único link.
- A contagem de pessoas aparece antes de entrar; os nomes dos membros, não. Não desenhe avatares de membros no card.

## Evite

- Dois botões verdes: "Criar um grupo" e "Criar o primeiro" nunca aparecem juntos como principais.
- Vazio sem saída, ou com uma saída que leva a outro vazio ("Ver grupos de outros esportes" quando não há grupo nenhum).
- Grupos, pessoas ou contagens de exemplo que pareçam reais (nomes de pessoas, fotos, "12 pessoas"). Use marcadores.
- Um convite vazio "Você ainda não entrou em nenhum grupo" no topo, empurrando a lista: sem grupos da pessoa, a seção some.
- Chamar a tela ou o atalho por outros nomes ("Descobrir grupos", "Ver a comunidade"). O destino se chama Comunidade, e a lista filtrada, "Grupos de <esporte>".
