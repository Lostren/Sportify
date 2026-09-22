# Onde praticar · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta tela lista os locais reais de um esporte, do mais perto ao mais longe de onde a pessoa está. Ela chega aqui pela home, tocando em "Onde praticar perto de você", a ação principal do bloco do esporte ativo. O esporte ativo é o 1º lugar do quiz, ou outro que a pessoa escolheu na home. A tela vale para um esporte por vez (a rota é `/locais/<esporte>`) e também pode ser aberta sem conta, por um link compartilhado.

A pessoa já tem conta, mas o cadastro não pede mais endereço: pede só nome, e-mail e senha. O ponto de partida é pedido aqui, e só aqui, porque é aqui que ele tem um uso visível: calcular a distância (D03). Há dois jeitos de dar esse ponto (D42): **a localização atual do aparelho**, com um toque, ou **o CEP**, que fica guardado na conta para as próximas buscas. A cidade não é perguntada; ela sai do CEP ou da localização (D05).

## Objetivo da tela

Mostrar os locais do esporte perto da pessoa, a partir da localização atual ou do CEP. A ação principal é **"Ver perto de mim"**, que usa a localização atual.

## O que a pessoa precisa sentir

**Confiante: "é real e é perto de mim".** Ela acabou de sair da home com um esporte escolhido, e esta é a primeira vez que o produto passa da descoberta para a vida real. Dois riscos derrubam essa confiança: um local que parece inventado e uma lista vazia sem explicação. Por isso a tela diz de onde vêm os locais, mostra a distância em número e explica todo vazio.

Nem o CEP nem a localização podem parecer um pedágio. A pessoa precisa entender, antes de tocar ou digitar, que eles servem só para medir a distância, e que a localização não fica guardada.

## Hierarquia de conteúdo

1. **Título e origem dos dados.** "Onde praticar <Esporte>" e a frase que diz que os locais são reais e verificados. Vem primeiro porque responde à dúvida de confiança antes de pedir qualquer dado.
2. **Ponto de partida.** Na primeira dobra do celular, sempre, nesta ordem:
   - o botão **"Ver perto de mim"** (ação principal), que pede a localização atual ao navegador, com a linha que diz que ela não fica guardada;
   - logo abaixo, a alternativa **"ou busque pelo CEP"**: um campo e o botão secundário "Buscar", com a dica que diz que o CEP fica guardado.
   A localização vem primeiro porque, no celular, é um toque só. O CEP é o caminho de quem negou a permissão, está longe de onde vai treinar ou prefere não compartilhar a localização.
3. **Resumo da busca.** Quantos locais, em que raio e a partir de onde ("A partir de <bairro>, <cidade>." ou "A partir da sua localização atual."). É aqui que a pessoa confere que o ponto de partida está certo.
4. **Aviso de cobertura**, quando houver: diz que a pesquisa daquele esporte naquela cidade ainda está incompleta ou que não achou nada. Fica acima da lista porque muda a leitura dela.
5. **Mapa** com o ponto da pessoa e os locais. É complemento: responde "qual fica do meu lado da cidade", mas a lista é a informação.
6. **Lista de locais**, do mais perto ao mais longe. Cada local mostra:
   - nome e distância em texto ("240 m", "1,2 km");
   - se é público ou estabelecimento, em texto e não só em cor, porque responde "vou ter que pagar?";
   - endereço e horário, quando existem;
   - "Site do local" (quando existe) e "Criar grupo aqui", que abre a criação de grupo já com o local, o esporte e a cidade preenchidos.
7. **Ampliar o raio.** O link para buscar a até 15 km (ou voltar a 5 km).
8. **Saídas para o mesmo esporte.** "Grupos de <esporte>" e "Conhecer <esporte>", que levam à comunidade filtrada e à lista de esportes com este esporte aberto. Ficam no fim porque são o passo seguinte, não uma alternativa à busca.

**Antes do ponto de partida não existe lista.** A busca dos locais precisa de um ponto: ela ordena por distância a partir de uma latitude e longitude (vindas do CEP ou da localização) e corta nos 50 mais perto. Sem esse ponto, o código não tem o que listar nem em que ordem. Por isso, antes dele, a tela mostra só os blocos 1, 2 e 8, com a frase que explica o que vai aparecer. Mostrar uma lista sem distância exigiria outra consulta e deixaria o mais importante (o que é perto) de fora.

## Textos reais

Copiados do produto, salvo os marcados como novos.

- Título: "Onde praticar <Esporte>" (ex.: "Onde praticar Vôlei").
- Apoio: "Locais reais em Vitória, Vila Velha, Cariacica e Serra. Cada um entrou com prova de que existe e está aberto — nenhum veio de palpite."
- Botão principal: "Ver perto de mim". Linha sob ele: "Usa sua localização só para esta busca. Ela não fica guardada." (novo, D42)
- Separador: "ou busque pelo CEP" (novo, D42). Botão do CEP: "Buscar" (novo, D42).
- Campo: rótulo "Seu CEP", exemplo no campo "29060-900", só números, até 9 caracteres.
- Dica do campo, sem CEP guardado: "Só para medir a distância. Guardamos na sua conta para as próximas buscas." (novo, D42)
- Dica do campo, com CEP guardado: "O último CEP que você buscou. Troque quando quiser." (novo, D42)
- Antes do ponto de partida: "Use sua localização ou digite o CEP para ver os locais mais perto de você, do mais próximo ao mais distante." (novo, D42)
- Ajuda para quem não sabe o CEP: "Não sabe o seu CEP? Use o de um lugar por perto, como o do trabalho ou da faculdade." (novo, D03)
- Resumo: "<N> locais a até <5|15> km" ou "1 local a até 5 km"; com 50 resultados, "Os 50 locais mais perto, a até <raio> km" (a busca corta em 50, e o texto não pode passar isso por total).
- Origem: "A partir de <bairro>, <cidade>." (CEP) ou "A partir da sua localização atual." (novo, D42)
- Raio: "Procurar a até 15 km" ou "Procurar a até 5 km".
- Tipo do local: pílula "Público" + "equipamento ou programa público, de graça"; pílula "Estabelecimento" + "empresa, em geral paga".
- Links do local: "Site do local", "Criar grupo aqui".
- Mapa carregando: "Carregando o mapa…". Mapa com falha: "Não foi possível carregar o mapa. A lista de locais abaixo continua completa."
- Saídas: "Grupos de <esporte>" (novo, D28; hoje "Ver grupos de <esporte>") e "Conhecer <esporte>" (novo, D29; hoje "Ver como é praticar <esporte>", que levava à página do esporte, removida em D26).

## Estados para desenhar

1. **Primeira visita, sem ponto de partida.** Título, apoio, "Ver perto de mim" com a linha sobre a localização, o separador, o campo de CEP vazio com a dica, a frase "Use sua localização ou digite o CEP…", a ajuda para quem não sabe o CEP e as saídas. Nada de lista, mapa ou contagem.
2. **Chega com CEP guardado.** Se a conta já tem um CEP (o último buscado aqui ou o do perfil), a tela abre direto listando a partir dele. O campo vem preenchido, com a dica "O último CEP que você buscou…", e "Ver perto de mim" continua lá para trocar de origem.
3. **Pedindo a localização.** Depois de tocar em "Ver perto de mim", o navegador mostra o pedido de permissão dele. Enquanto isso, o botão mostra que está esperando ("Procurando você…", novo) e o campo de CEP continua usável.
4. **Localização negada ou indisponível.** Sem alarme e sem culpa: "Não conseguimos usar sua localização. Busque pelo CEP." (novo, D42), e o foco vai para o campo de CEP. Se a permissão estiver bloqueada no navegador, a mesma frase, sem ensinar a mexer nas configurações.
5. **Localização fora da área atendida.** "Você está fora de Vitória, Vila Velha, Cariacica e Serra, as cidades que pesquisamos. Se vai treinar numa delas, busque pelo CEP de lá." (novo, D42), com o foco no campo de CEP.
6. **Com locais (CEP ou localização).** Resumo, origem, aviso de cobertura se houver, mapa, lista por distância e o link de raio. Desenhe um card de local completo (com endereço, horário e site) e um mínimo (só nome, distância e tipo).
7. **Nenhum local no raio.** Resumo "Nenhum local a até 5 km", o aviso e o link "Procurar a até 15 km" em destaque de leitura, porque é a saída. Aviso do caso mapeado: "Mapeamos <esporte> em <cidade> e nenhum local ficou dentro deste raio. Tente aumentá-lo."
8. **Cobertura incompleta.** Com locais: "A lista de <esporte> em <cidade> ainda está incompleta: seguimos procurando." Sem locais: "Ainda não terminamos de mapear <esporte> em <cidade>, então pode haver local que não está aqui." Nunca pesquisado: "Ainda não pesquisamos <esporte> em <cidade>. O que aparece aqui pode estar incompleto." Pesquisado e vazio: "Procuramos <esporte> em <cidade> e não encontramos nenhum local. Se você conhece um, escreva para a gente."
9. **CEP inválido** (menos de oito números ou com letras). Erro sob o campo, em vermelho, com o valor mantido: "Escreva os oito números do CEP, como 29060-900."
10. **CEP fora da área atendida** (ou que a base não reconhece). Erro sob o campo, sem culpar a pessoa: "Não encontramos esse CEP em Vitória, Vila Velha, Cariacica ou Serra, as cidades que pesquisamos." (novo, D03; hoje "Esse CEP não é de Vitória, Vila Velha, Cariacica ou Serra — as cidades que pesquisamos."). Logo abaixo, a orientação: "Por enquanto só temos locais nessas quatro cidades. Se você vai treinar numa delas, busque pelo CEP de lá, como o do trabalho ou da faculdade." (novo, D03). O texto novo não afirma que o CEP é de fora, porque um CEP das quatro cidades que falta na base cai no mesmo caso.
11. **Esporte sem nenhum local cadastrado.** Hoje, pelos dados do repositório, escalada, kitesurf, skimboard, stand up paddle e surf não têm nenhum local. Em vez de pedir o CEP para depois dizer que não há nada, a tela diz antes (novo, precisa de uma contagem por esporte que o código ainda não faz): "Ainda não temos locais de <esporte> cadastrados na Grande Vitória. Cada local entra com prova de que existe e está aberto, e a pesquisa de <esporte> ainda não terminou." Sem "Ver perto de mim" nem campo de CEP. As duas saídas ("Grupos de <esporte>", "Conhecer <esporte>") sobem e viram o conteúdo da tela. Este estado importa porque o esporte ativo pode ser qualquer um dos 20, e "Onde praticar" é a ação principal da home.
12. **Carregando.** Depois de "Ver perto de mim" ou "Buscar", o botão mostra que está buscando e a área do resumo e da lista vira um esqueleto com a marca. O mapa tem o próprio carregamento, e a lista não espera por ele.
13. **Erro do sistema.** A busca falhou (não é "não há locais"): "Não conseguimos buscar os locais agora. Tente de novo em instantes." com o botão "Tentar de novo" (novo). O campo continua com o CEP digitado. Esse estado precisa parecer diferente do vazio, porque uma lista vazia aqui significa "não existe local".

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela:

- Card de local: nome, distância, pílula de tipo com a descrição ao lado, endereço, horário e dois links.
- Mapa com o ponto da pessoa maior e de outra cor, e os locais em duas cores (público e estabelecimento), as mesmas que a pílula de tipo usa na lista. Hoje o mapa usa um estilo claro; ajuste ao tema escuro se a direção pedir.
- Caixa de aviso de cobertura, discreta (borda tracejada hoje), distinta do erro.

## Restrições

- Celular primeiro (360 a 430 px). Título, "Ver perto de mim" e o campo de CEP na primeira dobra.
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- Só localização ou CEP. Nada de campo de cidade ou bairro: a cidade sai do CEP ou da localização (D05).
- A localização é pedida só quando a pessoa toca em "Ver perto de mim", nunca ao abrir a tela, e não é guardada (D42).
- A distância aparece em texto em cada local, não só na ordem. O tipo (público ou estabelecimento) aparece em texto, não só em cor.
- A lista funciona sem o mapa e é o que o leitor de tela lê. O mapa nunca a substitui nem vem antes dela na ordem de leitura por teclado.
- A busca por CEP vive no endereço da página (`?cep=` e `?raio=`): o link pode ser compartilhado e o "voltar" do navegador desfaz a busca. A localização exata não vai para o endereço, para não vazar num link compartilhado (D42).

## Evite

- Pedir o CEP ou a localização em modal, ou antes de mostrar o título: a pessoa precisa ver para que servem antes de entregá-los.
- Pedir a permissão de localização assim que a tela abre.
- Lista vazia sem frase. Toda ausência de local diz por quê (raio, cobertura, CEP, esporte sem locais).
- Mensagem de CEP que culpa a pessoa ou que afirma que o CEP é de outra cidade quando a base só não o encontrou.
- Local de exemplo com nome inventado. Se precisar de exemplo, use "Nome do local" como marcador.
- Dar ao mapa o peso da tela: ele é pesado, pode falhar e não diz endereço nem horário.
- Um segundo botão verde (por exemplo em "Buscar" do CEP, "Criar grupo aqui" ou no raio): a ação principal é "Ver perto de mim".
