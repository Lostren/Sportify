# Perfil · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta tela é para quem já tem conta e quer conferir ou corrigir os próprios dados. A pessoa chega pelo item "Perfil" da moldura, que aparece em todas as telas com sessão, inclusive na home e no quiz. São duas rotas: `/perfil` (ver) e `/perfil/editar` (editar).

Até agora o perfil era o único caminho até o resultado do quiz, e a lista de resultados ficava abaixo de "Seus grupos". Com a home, isso muda: **o perfil passa a ter só os dados da conta** (D21). Os resultados moram na home e na tela "Seus resultados"; os grupos da pessoa, na comunidade. O perfil guarda só um link, "Seus resultados", para quem procurar ali por hábito (D27).

## Objetivo da tela

Ver os dados da conta e corrigi-los em "Editar perfil", com a confirmação de que salvou.

## O que a pessoa precisa sentir

**No controle.** A pessoa abre o perfil para conferir o que o Sportify sabe dela e mudar alguma coisa. A tela mostra pouco, e cada dado tem motivo para estar ali: o nome aparece na saudação da home, o CEP abre a tela Onde praticar já com os locais mais próximos. Salvar termina com uma confirmação na própria tela, sem precisar procurar o dado novo para deduzir que deu certo.

## Hierarquia de conteúdo

### O que muda nos campos

Hoje o perfil mostra nome, bairro, cidade, "nascido em <ano>" e "Por aqui desde <data>", e a edição tem nome, ano de nascimento, cidade e o bloco "De onde você sai" (CEP ou, em "Não sei meu CEP", o bairro). Com o cadastro reduzido a nome, e-mail e senha (D02) e o CEP pedido na tela de locais (D03, D05):

| Dado | Hoje | Agora |
|---|---|---|
| Nome | ver e editar, obrigatório | **fica**, obrigatório |
| E-mail | não aparece em lugar nenhum | **aparece**, só para leitura (novo) |
| Ano de nascimento | ver ("nascido em …") e editar, obrigatório | **some** da tela e da edição; nada no produto usa |
| Cidade | ver e editar (lista de 4 cidades), obrigatória | **some** como campo; a cidade passa a ser deduzida do CEP e aparece junto dele |
| CEP | editar, obrigatório (ou bairro no lugar) | **fica opcional**, só o CEP; é o mesmo que a tela Onde praticar usa |
| Bairro ("Não sei meu CEP") | caminho alternativo ao CEP | **sai**; o bairro é deduzido do CEP e só aparece na visualização |
| "Por aqui desde <data>" | ver | **fica** |
| Seus grupos | seção inteira | **sai** para a comunidade |
| Seus resultados | lista completa com pódio | **sai**; fica só o link "Seus resultados" |

### Blocos, de cima para baixo

**Ver (`/perfil`)**

1. **Moldura** com o logo e "Perfil", marcado como a tela atual.
2. **Cabeçalho.** "Perfil" e o nome da pessoa em destaque, com "Por aqui desde <data>." abaixo. O nome vem primeiro porque é o dado que a pessoa mais reconhece como dela.
3. **Seus dados.** E-mail da conta e o CEP com bairro e cidade ("<bairro> · <cidade>"), ou a indicação de que não há CEP. Depois, "Editar perfil".
4. **Seus resultados.** Uma linha com link para a tela "Seus resultados", sempre visível, tenha a pessoa resultado ou não (D27). Quem ainda não fez o quiz encontra o convite para ele na própria tela "Seus resultados".
5. **Sair**, no fim da tela, sem destaque. A moldura nova tem só o logo e "Perfil", então sair da conta passa a morar aqui.

Tudo cabe numa tela de celular, sem rolagem ou quase.

**Editar (`/perfil/editar`)**

1. **Moldura.**
2. **Título** "Editar perfil", o mesmo texto do link que leva até aqui.
3. **Confirmação ou erro**, no topo, depois de salvar.
4. **Nome.**
5. **CEP (opcional)**, com a dica de para que serve.
6. **E-mail**, visível e não editável, com a linha sobre senha.
7. **"Salvar"** (ação principal) e **"Cancelar"** (link).

## Textos reais

Copiados de `src/app/(app)/perfil/page.tsx`, `src/app/(app)/perfil/editar/page.tsx`, `src/features/auth/components/formulario-perfil.tsx`, `src/features/auth/components/campo-de-endereco.tsx`, `src/features/auth/actions.ts`, `src/features/auth/schemas.ts` e `src/features/locations/endereco.ts`. Os textos de ano de nascimento, cidade e bairro saíram, junto com os campos.

**Ver**

- Título (novo, D11): "Perfil"; abaixo, o nome da pessoa
- "Por aqui desde <data>." (data por extenso, por exemplo "3 de setembro de 2026")
- Rótulo "E-mail" (novo) e o endereço da conta
- CEP (novo): "<bairro> · <cidade>" derivados do CEP; sem CEP, "Nenhum CEP informado."
- Link: "Editar perfil"
- Link (D27): "Seus resultados"
- Botão: "Sair"; durante a saída, "Saindo…"

**Editar**

- Título: "Editar perfil"
- O texto de abertura atual ("A cidade não entra na conta do quiz… para o dia em que o Sportify indicar onde praticar…") sai: fala de um campo que não existe mais e diz que os locais ainda não existem.
- Campo "Nome", placeholder "Como quer ser chamado"; erros "Use pelo menos 2 caracteres." e "No máximo 40 caracteres."
- Campo "Seu CEP (opcional)" (novo: o "opcional"), placeholder "29060-900", dica "Serve para medir a distância até os locais de esporte. É o mesmo CEP da busca em Onde praticar: muda quando você busca por outro lá." (novo, D42); erros "Escreva os oito números do CEP, como 29060-900." e "Não encontramos esse CEP em Vitória, Vila Velha, Cariacica ou Serra, as cidades que pesquisamos." (novo, D03)
- E-mail só para leitura, com a linha (novo, D32): "O e-mail não é editado aqui. Para trocar a senha, saia da conta e use "Esqueci minha senha" em Entrar." Hoje a linha manda para "recuperar senha", e esse link leva quem está logado ao quiz.
- Botão: "Salvar"; durante o envio, "Salvando…"
- Link: "Cancelar"

**Mensagens da edição**

- Salvo: "Perfil salvo. Voltar ao perfil." ("Voltar ao perfil" é link)
- Campo inválido: "Confira os campos destacados."
- Falha do serviço: "Não foi possível salvar agora. Tente de novo em instantes."
- Sessão expirada. Hoje: "Sua sessão expirou. Entre de novo para salvar as mudanças.", sem link, e a tela reabre com os dados antigos. Texto novo (novo, D31): "Sua sessão expirou. Entre de novo e você volta para esta tela com o que digitou." com o botão "Entrar".
- Falha ao carregar o perfil (novo): "Não foi possível carregar seu perfil agora." com "Tentar de novo". Hoje a pessoa é mandada para a página inicial sem aviso.

## Estados para desenhar

1. **Carregando.** O esqueleto da tela com a moldura, não uma página em branco.
2. **Visualizar, com CEP e com resultado.** Nome, "Por aqui desde", e-mail, "<bairro> · <cidade>", "Editar perfil", "Seus resultados" e "Sair".
3. **Visualizar, sem CEP.** "Nenhum CEP informado." no lugar de bairro e cidade; o resto igual.
4. **Editar.** Nome e CEP preenchidos com o que está gravado, e-mail visível e travado, "Salvar" e "Cancelar".
5. **Validação.** "Confira os campos destacados." no topo e o erro embaixo do campo; os valores digitados continuam nos campos.
6. **Salvando.** "Salvando…" no botão, desabilitado.
7. **Salvo.** "Perfil salvo. Voltar ao perfil." no topo, na mesma tela, com os valores novos nos campos. Anunciado a quem usa leitor de tela sem interromper.
8. **Erro do serviço.** A frase no topo, valores mantidos, "Salvar" habilitado.
9. **Sessão expirada ao salvar.** A mensagem nova com "Entrar"; depois de entrar, a pessoa volta à edição com o que tinha digitado (D31).
10. **Falha ao carregar.** A mensagem com "Tentar de novo", diferente de um perfil vazio.

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela: linha de dado só para leitura (rótulo e valor); linha de link com seta ("Seus resultados"); mensagem de confirmação (informativa, não de erro).

## Restrições

- Celular primeiro.
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- O link "Seus resultados" fica sempre visível no perfil (D27).
- Na visualização, nada compete com a home: se houver uma ação principal, é "Editar perfil". Na edição, a ação principal é "Salvar".
- "Sair" nunca com destaque de ação principal.

## Evite

- Desenhar a troca de senha com sessão ou qualquer caminho para apagar a conta ou os resultados. Os dois estão fora desta rodada (D32, D35). Não inclua campos de senha, botão "Alterar senha", "Excluir conta" nem zona de perigo.
- Trazer de volta a lista de resultados, o pódio, a avaliação ou os grupos para o perfil. Eles têm lugar próprio (D21).
- Pedir ano de nascimento ou cidade, ou o caminho "Não sei meu CEP" com a lista de bairros.
- Texto que prometa comparar resultados ao longo do tempo (D34).
- Uma tela de sucesso separada depois de salvar: a confirmação fica na própria edição.
