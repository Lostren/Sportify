# Criar conta · Sportify

## Contexto

O Sportify ajuda quem não sabe que esporte praticar a descobrir um. A pessoa responde um quiz de 10 perguntas, recebe os esportes que mais combinam com ela, de um catálogo de 20, com a porcentagem de cada um, e encontra onde praticar na Grande Vitória (ES), com quem ir (Buddy Ticket, um convite de aula para dois) e grupos de pessoas que praticam o mesmo esporte.

Esta é a primeira tela do produto. A landing é feita por fora, então quem chega aqui já clicou em "Criar conta" num site que não é este, e ainda não viu nenhuma pergunta nem nenhum resultado. A conta vem antes do quiz porque é ela que guarda o resultado desde o primeiro uso.

A pessoa chega de três lugares:

- da landing externa, pelo botão de criar conta (o caso mais comum);
- de uma página pública do produto (os locais de um esporte, ou o Buddy Ticket que um amigo mandou) ao tocar em algo que exige conta. Quem chega assim sem sessão cai aqui, e não em Entrar, porque provavelmente ainda não tem conta; o link para entrar precisa estar a um toque e bem visível (D06);
- de Entrar, pelo link "Criar conta".

Quando a pessoa chega com um destino guardado (veio de uma tela que pediu conta), ela volta a esse destino depois do cadastro. Sem destino, ela vai direto para a primeira pergunta do quiz (D10, D31).

## Objetivo da tela

Criar a conta com nome, e-mail e senha e seguir direto para a primeira pergunta do quiz.

## O que a pessoa precisa sentir

**Confiante.** Na versão atual, este é o primeiro compromisso com o produto e o pior momento do primeiro uso: seis campos, incluindo ano de nascimento, cidade e CEP, dados que o quiz não usa, e um CEP que podia ser recusado, devolvendo a senha em branco. A pessoa entregava dados sem saber para quê e era barrada antes de ver uma pergunta. Agora a tela pede só o que a conta precisa e diz em uma linha o que vem depois. A sensação certa é "é rápido, é pouco, e eu sei o que ganho".

## Hierarquia de conteúdo

1. **Logo.** Pequeno, no topo. Não é uma saída que concorre com o formulário.
2. **Título e a promessa em uma linha.** "Criar conta" e uma frase que diz o que a pessoa ganha: o resultado do quiz. É a única explicação do produto que ela vai ler aqui, porque a landing ficou do lado de fora. Vem antes dos campos para responder "por que eu daria meu e-mail?" antes de a pergunta ser feita.
3. **Mensagem geral**, só depois de um envio com problema. Fica no topo do formulário, porque é o primeiro lugar que a pessoa olha quando a tela volta.
4. **Nome, e-mail e senha**, nessa ordem, com rótulo visível, dica na senha e erro embaixo de cada campo. Os três e o botão cabem na primeira dobra do celular.
5. **Botão "Criar conta"**, a única ação principal da tela.
6. **"Já tem conta? Entrar"**, logo abaixo do botão e legível sem rolar. É a saída de quem já tem conta e está num aparelho novo, o risco anotado em D06. Quando a pessoa vem de uma página pública com destino guardado, esse link pode subir para junto do título, no mesmo peso visual da frase de apoio, nunca como um segundo botão principal.

## Textos reais

Copiados de `src/app/(auth)/cadastro/page.tsx`, `src/features/auth/components/formulario-cadastro.tsx`, `src/features/auth/schemas.ts` e `src/features/auth/actions.ts`. Os textos de ano de nascimento, cidade, CEP e bairro foram retirados, porque esses campos saem (D02, D03).

**Cabeçalho**

- Título: "Criar conta"
- Frase de apoio (hoje: "Seis campos e você já pode fazer o quiz. Do endereço, só o CEP — ou o bairro, se você não souber o CEP de cor."). Sai. Texto novo (novo, D01, D25): "Três campos e você começa o quiz. No fim, os esportes que mais combinam com você, com a porcentagem de cada um."

**Campos**

| Rótulo | Tipo | Placeholder | Dica | Erros de validação |
|---|---|---|---|---|
| Nome | texto, 2 a 40 caracteres | "Como quer ser chamado" | nenhuma | "Use pelo menos 2 caracteres." · "No máximo 40 caracteres." |
| E-mail | e-mail | "voce@exemplo.com" | nenhuma | "E-mail inválido." |
| Senha | senha, 8 a 72 caracteres | nenhum | "Pelo menos 8 caracteres." | "Use pelo menos 8 caracteres." · "No máximo 72 caracteres." |

**Botão e link**

- Botão: "Criar conta"; durante o envio, "Criando conta…"
- Link: "Já tem conta? Entrar"

**Mensagens gerais (no topo do formulário)**

- Algum campo inválido: "Confira os campos destacados."
- E-mail já cadastrado: "Esse e-mail já tem conta. Entre em vez de criar outra." com um link "Entrar" dentro da própria mensagem, que leva o e-mail digitado e o destino guardado (novo: o link na mensagem).
- Senha recusada pelo serviço de contas: "Escolha uma senha mais forte."
- E-mail recusado pelo serviço: "Esse e-mail não parece válido."
- Muitas tentativas: "Muitas tentativas seguidas. Espere um minuto e tente de novo."
- Cadastro fechado: "O cadastro está temporariamente fechado."
- Qualquer outra falha do serviço: "Não foi possível criar a conta agora. Tente de novo em instantes."
- Sem conexão (novo): "Sem conexão. Confira a internet e tente de novo."

**Confirmação por e-mail (existe no código, desligada hoje)**

- Título: "Confira seu e-mail"
- Texto: "Enviamos um link de confirmação para <e-mail>. Abra o link para ativar a conta."
- Rodapé: "Não chegou? Verifique o spam ou tente outro endereço." ("tente outro endereço" é link e reabre o cadastro)

## Estados para desenhar

1. **Vazio.** Título, promessa, três campos vazios com rótulo e placeholder, dica da senha visível, botão "Criar conta" habilitado e o link para entrar. É o estado que mais importa: tudo na primeira dobra de um celular de 360 px.
2. **Validação por campo.** Depois do envio, "Confira os campos destacados." no topo, borda de erro e mensagem embaixo de cada campo com problema (por exemplo, "Use pelo menos 8 caracteres." na senha). Todos os erros aparecem de uma vez. Os valores digitados ficam nos campos, **inclusive a senha**: hoje ela volta em branco e obriga a digitar de novo. As mensagens são as do produto, não o balão padrão do navegador.
3. **E-mail já cadastrado.** A mensagem no topo com o link "Entrar" dentro dela. O campo de e-mail pode ficar marcado. A pessoa não deve precisar procurar o link no rodapé nem redigitar o e-mail.
4. **Erro de rede ou do serviço.** Frase única no topo, campos preenchidos, botão de novo habilitado para tentar outra vez.
5. **Enviando.** Botão com "Criando conta…", desabilitado e com indicação de ocupado; campos continuam visíveis.
6. **Depois do cadastro.** Não há tela de sucesso: a conta nasce ativa e a pessoa vai direto para a pergunta 1 de 10 do quiz, ou para o destino guardado se veio de outra tela (D10, D31). A transição não deve parecer um erro nem um recarregamento em branco; o quiz é quem dá as boas-vindas.
7. **Confirmação por e-mail (variante, hoje desligada).** O formulário é substituído por um cartão com "Confira seu e-mail", o endereço usado e a saída "tente outro endereço". Desenhe simples: só é usada se a confirmação for religada na configuração.
8. **Já com sessão.** A pessoa não vê esta tela: vai para a própria página inicial (a home, se já tem resultado; o quiz, se não tem).

## Identidade visual

A direção visual é dada na conversa com o Claude Design. Se ela já foi definida numa tela anterior, siga a mesma. Ponto de partida, a identidade atual do produto:

- Tema só escuro. Fundo `#080b0e`, superfície de cards e campos `#11161b`, borda `#1e262e`.
- Destaque verde-limão `#b7ec02`, com texto `#080b0e` sobre ele. É a cor da ação principal: só uma por tela.
- Texto `#f2f5f7` (principal), `#a8b3bd` (apoio), `#7b8892` (legenda e dica de campo). Erro `#ff6b6b`.
- Tipografia pesada: títulos em peso black, botões em bold, espaçamento entre letras apertado. Hoje usa a fonte do sistema.
- Cantos arredondados: 12 px em botões e campos, 16 px em cards, pílulas totalmente redondas.
- Componentes existentes: botão (primário verde e secundário com borda) e campo de formulário com rótulo, dica e erro.

Componentes novos desta tela: mensagem geral de erro com link dentro; cartão de confirmação por e-mail.

## Restrições

- Celular primeiro.
- Contraste mínimo AA (4,5:1 para texto pequeno), foco visível em tudo o que é clicável, alvos de toque de pelo menos 44 px.
- Nomes fixos em toda a interface (D28, D33): "Resultado de <data>", "Seus resultados", "Onde praticar", "Grupos de <esporte>", "Buddy Ticket". Nunca "tentativa", "histórico" ou outros nomes para o convite.
- O logo leva à home (D24).
- Só três campos. O formulário é um formulário de verdade: envia com Enter, funciona com o gerenciador de senhas do navegador (e-mail com preenchimento automático de e-mail, senha como senha nova).
- Com o teclado do celular aberto, o campo em foco e o botão "Criar conta" precisam continuar alcançáveis.
- Mensagens de erro anunciadas a quem usa leitor de tela assim que aparecem.

## Evite

- Pedir ano de nascimento, cidade, CEP ou bairro. Eles saíram do cadastro (D02, D03): o CEP passa a ser pedido na tela de locais, quando a pessoa quer ver lugares perto dela.
- Acrescentar qualquer outro campo, caixa de aceite ou etapa antes do quiz. Cada campo a mais adia a primeira pergunta.
- Explicar o produto com números, depoimentos ou selos. Não há usuários nem dados de uso; qualquer número seria inventado. A promessa cabe em uma linha.
- Dois botões principais: "Entrar" é link, nunca um segundo botão verde.
- Esconder o link para entrar no rodapé depois de uma rolagem.
- Apagar a senha quando o envio volta com erro.
- Uma tela de "conta criada" que pare a pessoa antes da primeira pergunta.
