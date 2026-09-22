# Entrar · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta tela é para quem já tem conta e está sem sessão. Quem chega aqui:

- **quem volta dias depois**, num aparelho novo ou depois de sair, para rever o esporte que o resultado indicou. É o caso principal;
- **quem teve a sessão derrubada no meio de algo**: no envio do quiz, ao salvar o perfil, ao abrir uma tela privada por um link. Essa pessoa vai voltar exatamente para onde estava, com o que já tinha feito (D31);
- **quem abriu um link de e-mail vencido** (recuperação de senha): chega com um aviso de link;
- **quem estava em Criar conta** e tocou em "Entrar".

Quem vem de uma página pública sem conta cai em Criar conta, não aqui (D06); esta tela oferece o caminho inverso, "Criar conta", sem destaque.

**Para onde a pessoa vai depois de entrar** (D08, D10, D31): se veio de um desvio, volta à tela de origem; se não, vai para a própria página inicial, que é a home, se ela já tem pelo menos um resultado, ou o quiz, se ainda não tem. Hoje todo mundo vai para a pergunta 1 do quiz em branco, e isso é o pior momento da volta.

Este brief cobre também **Recuperar senha** (`/recuperar-senha`), a tela aberta por "Esqueci minha senha". É um passo separado, mas é o caminho natural a partir daqui.

## Objetivo da tela

Entrar com e-mail e senha e chegar ao que a pessoa veio buscar: o resultado guardado, ou a tela em que ela estava.

## O que a pessoa precisa sentir

**Confiante.** A frase "Seu resultado do quiz fica na conta, não no navegador." é a promessa certa no lugar certo: responde à dúvida "onde estava aquele resultado?". Hoje ela é seguida do quiz vazio, e a pessoa conclui que perdeu tudo. Agora a promessa se cumpre no toque seguinte, porque o destino é a home com o esporte dela. Para quem caiu no meio de algo, a sensação é de alívio: uma linha diz que ela vai voltar para onde estava, e isso tira o medo de ter perdido o que fez.

## Hierarquia de conteúdo

1. **Logo.**
2. **Título e frase.** "Entrar" e a frase do resultado guardado. Quando a pessoa chega de um desvio, a frase dá lugar à linha de volta ("você volta para onde estava"), porque essa é a dúvida dela naquele momento.
3. **Aviso de link**, só quando a pessoa chega de um link de e-mail vencido ou inválido. Tem o botão "Pedir novo link" dentro da própria mensagem. Hoje a mensagem diz "Peça um novo abaixo" e abaixo só há o login.
4. **Mensagem de erro**, depois de um envio que falhou.
5. **E-mail e senha.**
6. **Botão "Entrar"**, a única ação principal.
7. **"Esqueci minha senha"**, logo abaixo do botão. Leva o e-mail já digitado para a recuperação.
8. **"Ainda não tem conta? Criar conta"**, no rodapé, como link.

No celular, título, frase, os dois campos e o botão cabem na primeira dobra; "Esqueci minha senha" aparece sem rolar.

## Textos reais

Copiados de `src/app/(auth)/entrar/page.tsx`, `src/features/auth/components/formulario-entrar.tsx`, `src/features/auth/mensagens.ts`, `src/features/auth/schemas.ts`, `src/features/auth/actions.ts` e, para a recuperação, `src/app/(auth)/recuperar-senha/page.tsx` e `formulario-recuperar-senha.tsx`.

**Entrar**

- Título: "Entrar"
- Frase: "Seu resultado do quiz fica na conta, não no navegador."
- Linha de volta, quando a pessoa chega de um desvio (novo, D31): "Sua sessão expirou. Entre de novo e você volta para onde estava." Quando o desvio foi no envio do quiz (novo, D30): "Sua sessão expirou. Entre de novo para ver seu resultado; suas respostas estão guardadas."
- Campo "E-mail", placeholder "voce@exemplo.com"
- Campo "Senha"
- Botão: "Entrar"; durante o envio, "Entrando…"
- Links: "Esqueci minha senha" · "Ainda não tem conta? Criar conta"

**Erros**

- Campo inválido: "Confira os campos destacados.", com "E-mail inválido." embaixo do e-mail ou "Informe sua senha." embaixo da senha.
- Credencial errada (e-mail inexistente ou senha errada, de propósito na mesma frase): "E-mail ou senha incorretos."
- E-mail não confirmado (existe no código; hoje a confirmação está desligada): "Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada."
- Falha do serviço (novo): "Não foi possível entrar agora. Tente de novo em instantes." Hoje essa falha aparece como "E-mail ou senha incorretos." e empurra a pessoa para a recuperação sem motivo.
- Sem conexão (novo): "Sem conexão. Confira a internet e tente de novo."

**Avisos de link** (chegam de um link de e-mail)

- Link vencido. Hoje: "Esse link expirou. Peça um novo abaixo." Texto novo (novo): "Esse link expirou." com o botão "Pedir novo link" na própria mensagem.
- Link inválido ou já usado. Hoje: "Esse link não vale mais — ou já foi usado. Peça um novo abaixo." Texto novo (novo): "Esse link não vale mais ou já foi usado." com o mesmo botão "Pedir novo link".

**Recuperar senha**

- Título: "Recuperar senha"
- Frase: "Informe seu e-mail e mandamos um link para definir uma nova senha."
- Campo "E-mail", já preenchido com o que foi digitado em Entrar (novo)
- Botão: "Enviar link"; durante o envio, "Enviando…"
- Link: "Voltar para a entrada"
- Erro: "Confira os campos destacados." com "E-mail inválido."
- Depois do envio: título "Confira seu e-mail", texto "Se existir conta para <e-mail>, o link de redefinição já está a caminho.", mais (novo) "O link vale por uma hora." e o link "Voltar para a entrada".

## Estados para desenhar

1. **Vazio.** Título, frase do resultado guardado, campos vazios, "Entrar", "Esqueci minha senha" e "Criar conta".
2. **Credencial errada.** "E-mail ou senha incorretos." no topo, e-mail mantido no campo, senha vazia, foco de volta na senha. "Esqueci minha senha" continua visível logo abaixo do botão.
3. **E-mail não confirmado.** A mensagem própria no topo. Variante rara: só aparece se a confirmação por e-mail for religada.
4. **Enviando.** "Entrando…" no botão, desabilitado e com indicação de ocupado.
5. **Erro de rede ou do serviço.** Mensagem própria, diferente da de credencial errada, sem sugerir que a senha está errada. Campos preenchidos, botão habilitado para tentar de novo.
6. **Chegando de um desvio.** A linha de volta no lugar da frase do resultado guardado; o resto igual ao vazio. Desenhe a variante genérica e a do quiz. O tom é de "está tudo guardado", não de erro.
7. **Chegando de um link vencido.** O aviso de link no topo, com "Pedir novo link", que abre Recuperar senha.
8. **Recuperar senha, vazio e depois do envio.** O formulário com o e-mail já preenchido, e depois o cartão "Confira seu e-mail" no lugar do formulário.
9. **Depois de entrar.** Não há tela de sucesso: a pessoa vai para a tela de origem, a home ou o quiz, conforme a regra do Contexto. Quem já tem sessão e abre `/entrar` vai direto para o mesmo destino.

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela: aviso informativo (não de erro) com um botão dentro, usado no link vencido e na linha de volta; cartão "Confira seu e-mail". Siga o mesmo desenho de Criar conta, que é a tela irmã.

## Restrições

- Celular primeiro.
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- A mesma frase para e-mail inexistente e senha errada. Separar as duas deixaria qualquer um descobrir quem tem conta no Sportify testando endereços.
- O formulário funciona com o gerenciador de senhas do navegador e envia com Enter.
- Mensagens de erro e avisos anunciados a quem usa leitor de tela.

## Evite

- Desenhar a troca de senha para quem já está logado ou qualquer caminho de apagar a conta. Os dois estão fora desta rodada (D32, D35).
- Dois botões principais: "Criar conta" e "Esqueci minha senha" são links.
- Mensagens que apontam para algo que não está na tela, como "Peça um novo abaixo" sem nada abaixo.
- Tratar falha do serviço como senha errada.
- Entrada por redes sociais, "lembrar de mim" ou outros elementos que o produto não tem.
