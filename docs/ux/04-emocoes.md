# 04 · Mapa de emoções

> Gerado a partir de `data/04-emocoes.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Emoções.

| Campo | Valor |
|---|---|
| Status | validado |
| Data | 2026-09-21 |
| Fontes | docs/ux/data/00-inventario.json, docs/ux/data/02-perfis.json, docs/ux/data/03-jornada.json, src/app/page.tsx, src/app/(auth)/**, src/app/(app)/**, src/features/auth/**, src/features/quiz/**, src/features/locations/endereco.ts, src/features/buddy/**, supabase/config.toml |

**O pódio do primeiro resultado é o único pico do produto, e as duas jornadas só chegam a ele depois de um vale criado pelo próprio código: o CEP recusado na entrada e o quiz em branco na volta.**

Dois mapas: o estreante com conta (P3), do cadastro ao primeiro resultado, e quem volta com histórico (P4), do login ao reencontro com o resultado guardado. Nos dois, o pior momento vem antes do valor e é um momento de verdade (a primeira recusa, no cadastro; a volta, no quiz vazio), enquanto o fim é calmo e positivo para quem chega lá. Nenhuma emoção aqui foi observada: o código comprova os gatilhos, e os sentimentos são inferência.

| Número | O quê | Nota |
|---|---|---|
| 22 | momentos mapeados | 12 do estreante (P3, M01–M12) e 10 de quem volta (P4, M13–M22) |
| −2 | pior momento de cada mapa | P3: CEP recusado no cadastro (M04). P4: quiz em branco logo depois do login (M16) |
| +3 | melhor momento | P3: o pódio do primeiro resultado (M09). Em P4, o melhor é +2: achar o pódio no histórico (M19) |
| 100% | momentos com evidência no código | 22 de 22 têm gatilho com arquivo e linha; nenhum tem dado de uso, então nenhum é observado |

## Achados

### EMO-01 · O pior momento do estreante é a recusa do CEP, antes de ele ver uma única pergunta

Severidade **alta** · comprovado no código · E046, E044, E053, E054, E045

- **O que acontece:** Depois de preencher seis campos, a pessoa envia o cadastro e pode voltar com o CEP recusado de três jeitos: mal escrito, de fora das quatro cidades ou de uma cidade diferente da escolhida (E046). O formulário acerta ao mostrar todos os erros de uma vez e manter o que foi digitado (E053), mas devolve a senha em branco (E054). É o momento M04 do mapa de P3, ligado a JOR-01.
- **Por que importa:** É a primeira falha da jornada e acontece no primeiro compromisso: a pessoa acabou de entregar nome, e-mail, ano, cidade e endereço para um quiz, e o endereço, o único campo que diz para que serve, fala de locais, não do quiz (E045). Pela regra do pico-fim, é o momento negativo mais intenso da primeira experiência, e ele chega antes de qualquer valor que o compense (inferência).
- **O que isso causa:** Quem não mora nas quatro cidades só passa escolhendo um bairro que não é o seu, e quem errou a cidade precisa descobrir qual dos dois campos corrigir e digitar a senha de novo. Sem medição (E042), não se sabe quantos cadastros param aqui; é o vale que mais provavelmente separa visitantes de estreantes.

### EMO-02 · Quem volta lê "seu resultado fica na conta" e, um clique depois, encontra o quiz em branco

Severidade **alta** · comprovado no código · E059, E037, E039, E048, E051

- **O que acontece:** A tela "Entrar" promete que o resultado fica guardado na conta (E059). Ao entrar, a pessoa vai para a pergunta 1 de 10 vazia (E037, E039). O caminho até o resultado é o próprio nome no cabeçalho, sem rótulo, ao lado de "Comunidade" (E048), e no perfil o histórico vem depois de "Seus grupos" (E051). São os momentos M16 e M17 do mapa de P4, a zona de abandono ligada a JOR-02.
- **Por que importa:** É o momento de verdade da volta. A promessa lida segundos antes torna o quiz vazio mais grave: não parece um atalho errado, parece que o resultado sumiu (golfo de avaliação). E a saída existe, mas exige adivinhar que o nome é um link (golfo de execução).
- **O que isso causa:** Dois momentos seguidos em −2 logo no começo da volta. Quem desiste aqui refaz o quiz ou vai embora; quem refaz gera uma tentativa nova que não se distingue de quem refez por gosto (PER-01), o que também estraga a medida de quanto as pessoas voltam.

### EMO-03 · As dez respostas do primeiro quiz não têm rede de proteção, e a mensagem de sessão expirada promete uma que não existe

Severidade **média** · comprovado no código · E008, E056, E037

- **O que acontece:** Recarregar, fechar a aba ou o celular descartar a página volta o quiz à pergunta 1 (E008). Se a sessão cair no envio, a tela diz "Entre de novo para salvar o resultado", sem link (E056); entrar leva ao quiz em branco (E037). São os momentos M07 e M08 do mapa de P3. A falha comum de gravação é bem tratada: as respostas ficam marcadas e dá para tentar de novo (E056).
- **Por que importa:** São os únicos pontos em que o estreante pode perder trabalho, e ficam a um passo do primeiro valor. O efeito Zeigarnik joga contra: a pessoa já está com nove de dez respostas na cabeça e perde tudo. Na sessão expirada, o dano é adiado: a pessoa segue a instrução da tela e só depois descobre que ela apagou as respostas (risco latente, projetado em −3).
- **O que isso causa:** Parte das contas pode nunca chegar ao primeiro resultado sem que ninguém saiba por quê: o banco mostra contas sem tentativa (E043), não onde elas pararam. A perda de sessão no envio deve ser rara (inferência: o token é renovado a cada visita), mas quando acontece quebra a confiança numa promessa explícita.

### EMO-04 · O pódio é o pico do produto, e o restante da tela gasta o momento seguinte com lacunas

Severidade **média** · comprovado no código · E057, E036, E023, E028, E058

- **O que acontece:** O resultado abre com o nome do esporte, a porcentagem e a explicação honesta do número (E057), com os seis eixos que a pessoa consegue conferir (E036). Esse é o M09, o único +3 dos dois mapas. Descendo (M10), a pessoa não acha esportes além da oitava posição (E023), encontra outro "Seu perfil" que não é o da conta (E028) e um convite de dupla para um local fixo, que não usa o endereço pedido no cadastro (E058).
- **Por que importa:** Pela regra do pico-fim, o pódio é o que o estreante vai lembrar. O que vem logo depois decide se o pico vira confiança ou dúvida: quem veio com um esporte em mente e não o encontra tende a achar que o resultado é incompleto (inferência).
- **O que isso causa:** O pico hoje segura a jornada inteira de P3. Se o redesenho mexer no resultado, a prioridade é não diluí-lo; o que confunde está abaixo dele, e é aí que se ganha.

### EMO-05 · O reencontro com o resultado é bom quando acontece, mas o estreante sai do primeiro uso sem saber o caminho de volta

Severidade **média** · comprovado no código · E061, E051, E062, E048

- **O que acontece:** No perfil, cada item do histórico já mostra o pódio com as porcentagens (E061): é o melhor momento de P4 (M19, +2). Mas ele fica abaixo de "Seus grupos" (E051). No fim do primeiro resultado, a única pista de onde ele fica é "seu histórico", num link (E062, M12), e esse nome não existe no cabeçalho, onde o caminho é o próprio nome (E048).
- **Por que importa:** O fim do mapa de P3 e o começo do mapa de P4 são o mesmo problema visto dos dois lados: o primeiro uso termina bem, mas não ensina a volta. É um golfo de execução adiado para dias depois.
- **O que isso causa:** O alívio de M19 existe e é barato de alcançar: bastaria um caminho com nome. Enquanto não houver, o melhor momento de P4 depende de a pessoa adivinhar o caminho em M17.

### EMO-06 · A volta pela recuperação de senha acumula mensagens que não batem com a tela

Severidade **baixa** · comprovado no código · E052, E013, E014, E030, E064

- **O que acontece:** Para pedir o link é preciso lembrar o e-mail, que não aparece em tela nenhuma (E030). Com o link expirado, a mensagem diz "Peça um novo abaixo" e abaixo só há o login (E052). A senha nova leva ao quiz sem confirmar a troca (E013, E014). E se o serviço de autenticação falhar, o login diz "E-mail ou senha incorretos" (E064), o que empurra a pessoa para esse caminho sem precisar. É o momento M15 de P4.
- **Por que importa:** Quem esqueceu a senha já volta frustrado; cada mensagem que não corresponde ao que está na tela aumenta a dúvida sobre se algo funcionou (golfo de avaliação).
- **O que isso causa:** Baixa frequência provável (hipótese; sem medição), mas o caminho termina no mesmo quiz em branco de EMO-02, no pior estado de espírito da volta.

## Decisões em aberto

### Q-EMO-01 · O endereço deve sair do cadastro e ser pedido só quando a pessoa for procurar locais?

EMO-01: a recusa do CEP é o pior momento do estreante e acontece antes da primeira pergunta; o quiz não usa o endereço, e o convite de dupla do resultado também não (E058). Relaciona-se a JOR-01 e Q-INV-01.

- Tirar do cadastro e pedir na tela de locais ← **decidido**
- Manter no cadastro como opcional
- Manter obrigatório, mas conferir CEP e cidade no próprio campo, antes do envio

### Q-EMO-02 · Vale medir o que acontece na volta antes de redesenhá-la?

EMO-02: tratar o quiz em branco como o pior momento de P4 supõe que a pessoa volta para rever o resultado, não para refazer (suposição de P4), e que chega sem sessão (E060 sugere que, no mesmo aparelho, a sessão continua). O banco já mostra tentativas repetidas no mesmo dia (E043).

- Rodar a consulta de tentativas repetidas antes de decidir (Q-PER-04)
- Redesenhar já a entrada de quem tem histórico e medir depois
- Instrumentar o login e a abertura do perfil antes

### Q-EMO-03 · Na sessão que cai no envio do quiz, o produto deve salvar as respostas ou só deixar de prometer isso?

EMO-03: "Entre de novo para salvar o resultado" (E056) leva a um caminho que apaga as respostas (E037). Depende de Q-JOR-03 (guardar respostas até o envio).

- Guardar as respostas e, depois de entrar, voltar ao envio com elas ← **decidido**
- Trocar a mensagem por uma que diga que as respostas vão se perder, com link para entrar
- Manter como está, por ser raro

## Para as próximas fases

- 05 · Arquitetura: o caminho até o resultado guardado precisa de um nome próprio no cabeçalho (D06, D09); hoje o estreante aprende "seu histórico" e o cabeçalho diz o nome da pessoa.
- 06 · Fluxos: cadastro com os ramos de recusa do endereço e a senha que volta vazia (D01, D02); envio do quiz com sessão expirada e retomada das respostas (D04); login de quem tem histórico indo ao resultado (D08); recuperação de senha com link expirado (D11).
- 07 · Telas: S08 manter o pódio como bloco principal e tratar o que vem abaixo (D05); S10 resultados antes de grupos quando não há grupo (D09); S02 dizer para que serve cada campo que ficar (D03); S01 e S03 com sessão ou histórico falarem do resultado guardado (D10).
- Discussão: os dois picos negativos são decisões de produto, não de tela (Q-EMO-01, Q-PER-01). As suposições de cada mapa trazem o evento a instrumentar para validá-las.

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E008 | `src/features/quiz/components/quiz.tsx:15-18` | Passo e respostas do quiz vivem em `useState` | Bastidor |
| E013 | `src/features/auth/actions.ts:289-290` | Depois de definir a nova senha, redireciona para `/quiz` | Sim |
| E014 | `src/features/auth/mensagens.ts:12` | Mensagem "Senha alterada. Entre com a nova." definida | Bastidor |
| E023 | `src/features/quiz/components/resultado.tsx:40-41` | O resultado mostra os 3 primeiros e mais 5 em "Também combinam"; o resto do ranking não é exibido | Sim |
| E028 | `src/features/quiz/components/resultado.tsx:106` | A seção com os 6 eixos da pessoa no resultado se chama "Seu perfil" | Sim |
| E030 | `src/features/auth/schemas.ts:59-65` | A edição de perfil exclui e-mail e senha; nenhuma tela exibe o e-mail da conta depois do cadastro | Bastidor |
| E036 | `src/features/sports/domain/axes.ts:45-76` | Seis eixos com rótulo e extremos ("Convívio: sozinho, no meu ritmo ↔ quanto mais gente, melhor"), desenhados pelo mesmo componente no resultado e na página do esporte (`src/features/sports/components/eixos.tsx:26`) | Sim |
| E037 | `src/features/auth/proximo.ts:5` | `DESTINO_PADRAO = '/quiz'`: é para onde vai quem acabou de entrar ou de criar conta sem destino guardado (`src/features/auth/actions.ts:241` e `:124`), e quem tem sessão e abre uma tela de entrada | Bastidor |
| E039 | `src/app/(app)/quiz/page.tsx:19` | A página do quiz renderiza `<Quiz />` sem nenhum dado do servidor; o componente começa com todas as respostas vazias (`src/features/quiz/components/quiz.tsx:15-18`) | Sim |
| E044 | `src/app/(auth)/cadastro/page.tsx:32-35` | O cadastro abre com "Seis campos e você já pode fazer o quiz. Do endereço, só o CEP — ou o bairro, se você não souber o CEP de cor."; o formulário pede nome, e-mail, senha, ano de nascimento, cidade e CEP ou bairro, todos obrigatórios | Sim |
| E045 | `src/features/auth/components/campo-de-endereco.tsx:68-73` | O bloco "De onde você sai" explica: "Serve para medir a distância até os locais de esporte. Fica no seu perfil, só para você."; o campo de bairro fica desabilitado até a cidade ser escolhida (linhas 117-119) | Sim |
| E046 | `src/features/locations/endereco.ts:88-110` | O CEP é recusado se estiver mal escrito, se for de fora de Vitória, Vila Velha, Cariacica ou Serra ("as cidades que pesquisamos", linha 39-40) ou se não bater com a cidade escolhida ("Esse CEP é de X, e você escolheu Y. Confira os dois.") | Sim |
| E048 | `src/app/(app)/layout.tsx:29-50` | Cabeçalho com sessão: logo, "Comunidade", nome do usuário (link para `/perfil`) e Sair | Sim |
| E051 | `src/app/(app)/perfil/page.tsx:62-86` | No perfil, "Seus grupos" vem antes de "Seus resultados", de propósito ("o histórico é registro do que já passou"); sem grupos, a seção mostra "Você ainda não entrou em nenhum grupo" e "Descobrir grupos" | Sim |
| E052 | `src/features/auth/mensagens.ts:10-11` | Com link de e-mail expirado ou inválido, `/entrar` mostra "Peça um novo abaixo."; abaixo há só o formulário de login e o link "Esqueci minha senha" (`src/features/auth/components/formulario-entrar.tsx:69-74`) | Sim |
| E053 | `src/features/auth/actions.ts:76-92` | O cadastro resolve o endereço mesmo quando outro campo já falhou e devolve todos os erros de uma vez, com "Confira os campos destacados." e os valores digitados | Sim |
| E054 | `src/features/auth/actions.ts:61-70` | Os valores devolvidos em qualquer erro do cadastro não incluem a senha, e o campo de senha não tem valor inicial | Sim |
| E056 | `src/features/quiz/actions.ts:60-65` | Sem sessão no envio, o quiz mostra "Sua sessão expirou. Entre de novo para salvar o resultado.", sem link; se a gravação falha, mostra "Não foi possível salvar seu resultado agora. Tente de novo em instantes." (linhas 78-83) e as respostas continuam marcadas | Sim |
| E057 | `src/features/quiz/components/resultado.tsx:50-58` | O resultado abre com "<Esporte> é o que mais combina com você." e explica que a porcentagem é a distância real nos seis eixos: "Nenhum esporte chega a 100%, e isso é honesto." | Sim |
| E058 | `src/features/buddy/tickets.ts:4-14` | Os locais do convite de dupla são fictícios, um por esporte, fixos; o módulo não consulta o CEP nem a cidade da pessoa | Bastidor |
| E059 | `src/app/(auth)/entrar/page.tsx:27-30` | A tela "Entrar" promete: "Seu resultado do quiz fica na conta, não no navegador." | Sim |
| E061 | `src/app/(app)/perfil/page.tsx:114-158` | Cada item de "Seus resultados" mostra a data, "resultado atual", a avaliação dada e o pódio com os três esportes e as porcentagens, com "Ver o resultado completo" | Sim |
| E062 | `src/features/quiz/components/resultado.tsx:148-158` | No fim do resultado: "Refazer o quiz" e "Refazer não apaga este resultado — cada tentativa vira uma linha do seu histórico", com link para o perfil | Sim |
| E064 | `src/features/auth/actions.ts:226-237` | No login, qualquer erro que não seja e-mail não confirmado vira "E-mail ou senha incorretos.", inclusive falha do servidor | Sim |

## Dados da fase


### maps

####  · meta

- **title:** Estreante com conta · do cadastro ao primeiro resultado
- **persona:** P3 · Estreante com conta
- **scenario:** Cria a conta, responde as dez perguntas pela primeira vez e lê o primeiro resultado
- **version:** v1
- **date:** 2026-09-21
- **status:** Rascunho, aguardando validação humana

##### sources

- docs/ux/data/02-perfis.json (P3) e 03-jornada.json (jornadas de P1 e P3)
- Código: `src/app/page.tsx`, `src/app/(auth)/cadastro`, `src/features/auth/**`, `src/features/locations/endereco.ts`, `src/features/quiz/**`, `src/features/buddy/**`
- Sem dados reais de uso (E042)


##### assumedReadings

- O mapa começa um passo antes da jornada de P3 na fase 03: inclui o cadastro, que o estreante acabou de atravessar, porque o achado JOR-01 mora ali.
- A chegada é pela landing (S01); quem vem de uma página de esporte (P2) passa ainda por "Entrar", que fica fora deste mapa.
- M07 e M08 são ramos de falha, não passos que todo estreante vive; entram na curva porque são os únicos pontos de perda de trabalho antes do primeiro valor.
- O convite de dupla, os locais e a comunidade não têm momentos próprios; aparecem só na descrição da tela do resultado, como estão hoje no código.
- Os IDs de momento continuam no mapa de P4 (M13 em diante) para não se repetirem no mesmo arquivo.


####  · scope

- **persona:** P3 · Estreante com conta: acabou de decidir fazer o quiz e ainda não viu nenhuma pergunta (fase 02).
- **scenario:** Da landing ao primeiro resultado lido e avaliado.
- **start:** M01 · landing sem sessão, clica em Criar conta
- **end:** M12 · lê que refazer não apaga o resultado
- **expectation:** Um quiz de três minutos que devolve um esporte com motivo.

##### emotionalJob

- **feel:** que o resultado é sobre mim e não um palpite genérico
- **avoid:** entregar dados e tempo para algo que pode não servir

- **socialJob:** 

####  · summary

- **headline:** O estreante vive o melhor momento do produto no pódio, **mas antes paga seis campos e pode ter o CEP recusado sem ter visto uma pergunta.**

##### worst

- **moment:** M04
- **text:** Frustrado: o cadastro volta com o CEP recusado (formato, cidade de fora ou cidade diferente da escolhida) e a senha em branco.


##### best

- **moment:** M09
- **text:** Realizado: "<Esporte> é o que mais combina com você", com a porcentagem e o motivo do número na mesma tela.


##### ending

- **moment:** M12
- **text:** Termina calmo: avaliou o resultado e leu que refazer não apaga nada. **Mas sai sem saber o caminho de volta.**


##### abandonment

- **moments:** M07–M08
- **text:** Recarregar perde as dez respostas; a sessão que cai no envio promete salvar e o caminho proposto apaga.


##### topImplications

- D01
- D04
- D03
- D05
- D06


##### insights

- **curve:** A curva só sobe depois da primeira pergunta: **tudo o que é negativo acontece antes do resultado.**
- **moments:** O pior momento é **a primeira falha e o primeiro compromisso ao mesmo tempo**, no endereço que o quiz não usa.
- **actions:** As correções de maior nota **estão no cadastro e no quiz, não no resultado**, que já é o ponto forte.


####  · phases

| name |
|---|
| Chegar |
| Criar conta |
| Responder |
| Ler o resultado |

##### Chegar · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M01 | Landing sem sessão: "Dez perguntas honestas", selo "em reconstrução" e só Criar conta ou Entrar | Começar o quiz logo | Três minutos, dá para fazer agora. | Curioso | a promessa é curta e concreta (10 perguntas, 3 min), mas não há prévia do que o quiz devolve | 1 | VALUE | E004, E003 | I |  |

##### Criar conta · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M02 | Cadastro: "Seis campos e você já pode fazer o quiz"; ano e cidade sem explicação | Um cadastro curto, só com o necessário | Para um quiz, precisa do meu ano de nascimento e do meu CEP? | Desconfiado | entrega dados que o quiz não usa, e o único campo que se explica fala de locais, não do quiz | -1 | LOAD, EVAL | E044, E045, E029, E015 | E | truth:primeiro compromisso |
| M03 | Bloco "De onde você sai": escolhe entre "Sei meu CEP" e "Não sei meu CEP" (bairro da lista) | Não travar por não saber o CEP | Ainda bem que dá para escolher o bairro. | Neutro | o caminho pelo bairro evita parar em quem não sabe o CEP de cor; o bairro só libera depois da cidade | 0 | CTRL, LOAD | E045 | E |  |
| M04 | Envia e volta com o CEP recusado e a senha em branco | Entrar e ver a primeira pergunta | "Esse CEP é de Vila Velha"? Errei a cidade ou o CEP? E tenho que digitar a senha de novo. | Frustrado | barrado num dado que o quiz não usa, com retrabalho na senha; quem mora fora das quatro cidades só passa escolhendo um bairro que não é o seu | -2 | BLOCK, EVAL, LOAD | E046, E053, E054 | E | peak-neg, truth:primeira falha |
| M05 | Conta criada: cai direto na pergunta 1 de 10, sem boas-vindas | Confirmar e começar | Pronto, agora sim. | Motivado | o caminho até o quiz é imediato, sem confirmação de e-mail, e a barra mostra quanto falta | 1 | VALUE, CTRL | E018, E037, E055 | E |  |

###### M02 · explain

- **what:** Ao clicar em Criar conta, a pessoa lê "Seis campos e você já pode fazer o quiz" e encontra nome, e-mail, senha, ano de nascimento, cidade (uma de quatro) e, num bloco à parte, CEP ou bairro. Todos obrigatórios.
- **why:** É o primeiro compromisso com o produto: trocar dados pessoais pela promessa do quiz. O texto é franco sobre o tamanho, mas ano e cidade não dizem para que servem, e nenhum dos seis entra no cálculo do match (E029, E015). Pedir o que não se usa aumenta a carga e a desconfiança sobre o destino dos dados (inferência).
- **impact:** Tolerável sozinho (−1), mas prepara o terreno para M04: quando a recusa vier, será sobre um dado que a pessoa já estranhou ter de dar.

###### M04 · explain

- **what:** O CEP é recusado se estiver mal escrito, se for de fora de Vitória, Vila Velha, Cariacica e Serra, ou se não bater com a cidade escolhida ("Esse CEP é de X, e você escolheu Y. Confira os dois."). O formulário mostra todos os erros de uma vez e preserva o que foi digitado, menos a senha.
- **why:** É a primeira falha e acontece antes de qualquer valor. A recusa de cidade aponta a discordância, mas deixa para a pessoa descobrir qual dos dois campos está errado (golfo de avaliação), e a senha apagada transforma a correção em retrabalho. Para quem é de fora da região, a mensagem diz que o produto não é para ela, sem dizer se o quiz ainda serviria (inferência).
- **impact:** É o pior momento do mapa e vem antes do pico. Pela regra do pico-fim, quem desiste aqui leva só esta lembrança do produto. É o vale apontado por JOR-01, e nada o mede hoje (E042).

##### Responder · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers | projected |
|---|---|---|---|---|---|---|---|---|---|---|---|
| M06 | Responde uma pergunta por vez, com "Pergunta N de 10", porcentagem e Voltar | Andar rápido e poder corrigir | Três minutos mesmo. | Confiante | progresso visível e finito; pode voltar e mudar a resposta | 1 | CTRL | E055 | E |  | … |
| M07 | Recarrega, fecha a aba ou o celular descarta a página: volta à pergunta 1 em branco | Continuar de onde parou | Perdi tudo? Vou ter que começar de novo? | Frustrado | esforço desperdiçado sem aviso nem retomada, a poucos passos do resultado | -2 | RISK, EXEC | E008 | E | abandon | … |
| M08 | No envio, "Sua sessão expirou. Entre de novo para salvar o resultado.", sem link | Ver o resultado | Entro e ele salva, então. | Ansioso | não sabe se as respostas estão a salvo; a instrução leva a um caminho que as apaga | -2 | EVAL, RISK | E056, E037, E008 | E | latent, abandon | -3 |

###### M07 · explain

- **what:** As respostas vivem só na memória da página. Qualquer recarregamento, aba fechada ou página descartada pelo celular em segundo plano volta o quiz à pergunta 1, sem aviso.
- **why:** É perda de trabalho no meio de uma tarefa que o produto mesmo apresentou como finita. Pelo efeito Zeigarnik, a tarefa interrompida continua ativa na cabeça, e recomeçar do zero transforma motivação em cansaço (inferência).
- **impact:** É um ramo, não um passo de todo mundo; mas quem cai nele está a poucos minutos do pico e pode não voltar. Forma, com M08, a zona de abandono do mapa.

###### M08 · explain

- **what:** Se a sessão não vale mais no envio, a tela mostra a mensagem acima, sem link. Ao entrar de novo, a pessoa vai para o quiz em branco. Já a falha comum de gravação ("Não foi possível salvar seu resultado agora") mantém as respostas e deixa tentar de novo.
- **why:** Na hora, a pessoa está ansiosa, mas confia na promessa de "salvar". O dano é latente: aparece quando ela segue a instrução e encontra dez perguntas vazias, uma promessa descumprida (projetado em −3).
- **impact:** Provavelmente raro (inferência: o middleware renova o token a cada visita), mas é o único ponto do mapa em que o produto induz a pessoa a perder o que fez.

##### Ler o resultado · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M09 | "Calculando…" e o pódio: "<Esporte> é o que mais combina com você.", com porcentagem e motivo | Um esporte com motivo, não um palpite | Faz sentido. E ele diz por que. | Realizado | o objetivo do cenário se cumpre com um número que se explica ("Bate com você em…", seis eixos conferíveis) | 3 | VALUE | E057, E036, E020 | E | peak-pos, truth:primeiro valor |
| M10 | Desce pela tela: "Também combinam", convite de dupla, "Seu perfil" nos eixos e "Ficaram de fora" | Ver onde ficou o esporte que tinha em mente e o que fazer agora | E o esporte que eu imaginava, onde ficou? Esse local é perto de mim? | Confuso | só oito posições aparecem, sem aviso; "Seu perfil" aqui são os eixos; o local do convite não usa o endereço que acabou de dar | -1 | EVAL, LOAD | E023, E028, E049, E058 | E |  |
| M11 | Avalia com 👍 🤔 👎 e lê "Anotado. Obrigado — isso muda o modelo de verdade." | Poder dizer se concorda | Legal que dá para opinar. | Satisfeito | tem voz sobre o resultado e recebe confirmação; pode mudar de ideia depois | 1 | CTRL, VALUE | E063, E017 | E |  |
| M12 | Lê "Refazer não apaga este resultado — cada tentativa vira uma linha do seu histórico" | Saber que o resultado fica guardado | Então fica salvo. Depois eu vejo. | Tranquilo | sabe que nada se perde; mas "seu histórico" é um link no rodapé, e esse nome não existe no cabeçalho | 1 | CTRL | E062, E048 | E | end:primeira sessão |

###### M09 · explain

- **what:** Depois de um instante em "Calculando…", a pessoa lê o nome do esporte em primeiro lugar, a explicação de que a porcentagem é a distância real nos seis eixos ("Nenhum esporte chega a 100%, e isso é honesto") e três cartões com porcentagem, motivo e curiosidade.
- **why:** É o "aha" do produto e atende diretamente o job emocional de P3: sentir que o resultado é sobre ela. A honestidade sobre o número reduz a desconfiança acumulada no cadastro. Pela regra do pico-fim, é um dos dois momentos que ficam na memória.
- **impact:** É o ponto forte que segura a jornada inteira. Qualquer mudança no resultado deve preservá-lo como primeira coisa da tela.

###### M10 · explain

- **what:** Abaixo do pódio vêm mais cinco esportes, o convite de dupla para o primeiro lugar (um local fixo por esporte, com endereço e botão para o WhatsApp), os eixos da pessoa sob o título "Seu perfil" e os esportes excluídos por requisito. As posições 9 a 20 não aparecem nem são mencionadas.
- **why:** Depois do pico, a tela mistura explicação e chamada para agir, e duas lacunas pedem interpretação: o esporte que falta e o local que não conversa com o CEP pedido "para medir a distância até os locais" (inferência sobre a leitura da pessoa).
- **impact:** Não derruba o pico, mas é o que decide se ele vira confiança. Quem não acha o esporte de interesse tende a achar o resultado incompleto.

###### M12 · explain

- **what:** No fim do resultado, ao lado de "Refazer o quiz", a tela diz que refazer não apaga nada e que cada tentativa vira uma linha do "seu histórico", com link para o perfil.
- **why:** É um fim bom: calmo, com sensação de controle, depois de um pico. Mas é a única vez que o primeiro uso diz onde o resultado fica, e o nome que usa não reaparece em lugar nenhum da navegação, onde o caminho é o próprio nome da pessoa.
- **impact:** A primeira sessão termina bem e planta o problema da volta: o estreante vira P4 sem saber o caminho, que é exatamente o vale de M16–M17 no outro mapa.

####  · critical

| type | moments | why | implications |
|---|---|---|---|
| Pico negativo | M04 | Maior intensidade negativa, empatado com M07; M04 prevalece por ser momento de verdade (primeira falha e primeiro compromisso) e por acontecer com qualquer CEP recusado, não só num ramo | D01, D02 |
| Pico positivo | M09 | O pódio é o único +3 dos dois mapas e cumpre o job emocional de P3 | D05 |
| Fim | M12 | Fim calmo e positivo, mas que não ensina o caminho de volta ao resultado | D06 |
| Momento de verdade: primeiro compromisso | M02 | Seis dados pessoais antes de ver uma pergunta, nenhum usado no match | D03, D01 |
| Momento de verdade: primeira falha | M04 | A recusa vem num dado que o quiz não usa e custa a senha digitada | D01, D02 |
| Momento de verdade: primeiro valor | M09–M10 | O pódio entrega o valor; o que vem abaixo decide se ele vira confiança | D05 |
| Zona de abandono | M07–M08 | Os dois pontos de perda de trabalho, seguidos, a um passo do primeiro valor | D04 |
| Risco latente | M08 (projetado: −3) | A instrução "entre de novo para salvar" leva ao quiz em branco | D04 |

####  · forces

| force | text | evidence |
|---|---|---|
| push | Desconhecido; supõe-se não saber por qual esporte começar | A |
| pull | Dez perguntas, três minutos e um match "que você consegue conferir" | E004, E057 |
| anxiety | Seis dados pessoais antes da primeira pergunta, com endereço que pode ser recusado | E044, E046 |
| habit | Desconhecido; supõe-se continuar sem esporte ou seguir a indicação de conhecidos | A |

####  · implications

| id | moments | from | to | text | layers | destinations | impact | frequency | confidence | why | outcome |
|---|---|---|---|---|---|---|---|---|---|---|---|
| D01 | M02, M04 | Frustrado | Confiante | Tirar o endereço do caminho até a primeira pergunta (pedi-lo quando a pessoa for ver locais) ou, se ficar, conferir CEP e cidade no próprio campo antes do envio, dizendo qual dos dois trocar. | FLOW, STATE, COPY | 06-fluxos, 07-telas | 3 | 3 | E | A recusa do endereço é o pior momento do estreante (M04) e acontece num dado que o quiz não usa. Enquanto ele estiver no cadastro, toda recusa custa um envio e a senha. | O caminho até a primeira pergunta deixa de ter um ponto de recusa que não tem a ver com o quiz, e o pior momento do mapa sai de antes do valor. |
| D04 | M07, M08 | Frustrado / ansioso | Tranquilo | Guardar as respostas até o envio e retomar de onde parou; na sessão expirada, levar a entrar e voltar ao envio com as respostas, ou dizer com clareza que elas vão se perder. | STATE, FLOW, COPY | 06-fluxos, 07-telas | 3 | 2 | E | São os dois únicos pontos em que o estreante perde trabalho (M07, M08), e a mensagem de sessão promete o contrário do que o caminho faz. | Nenhuma resposta se perde entre a primeira pergunta e o pódio, e a zona de abandono do mapa desaparece. |
| D03 | M02 | Desconfiado | Confiante | Dizer, em cada campo do cadastro que continuar obrigatório, para que ele serve; se ano e cidade não servem ao quiz, deixar de pedi-los antes dele. | COPY, FLOW | 07-telas, 06-fluxos | 2 | 3 | E | Todo estreante passa por M02, o primeiro compromisso, e hoje entrega dois dados sem motivo declarado (E029, E015). | A troca de dados pelo quiz fica justificada, e a desconfiança não chega acumulada à primeira recusa. |
| D05 | M09, M10 | Confuso | Realizado | Manter o pódio como primeira coisa do resultado; abaixo dele, deixar ver a posição de qualquer esporte e dar aos eixos um nome que não seja "Seu perfil". | STRUCT, COPY | 07-telas | 2 | 3 | E | O pódio é o único +3 dos dois mapas (M09); o que o dilui está logo abaixo (M10): o esporte que não aparece e o rótulo repetido. | O pico continua intacto e o momento seguinte responde às perguntas que o próprio pódio provoca. |
| D06 | M12 | Tranquilo | No controle | No fim do resultado, dizer onde ele fica guardado com o mesmo nome que a navegação vai usar para voltar a ele. | COPY, STRUCT | 07-telas | 2 | 3 | E | O fim da primeira sessão (M12) é a única chance de ensinar a volta, e hoje usa um nome ("seu histórico") que o cabeçalho não tem. | O estreante sai sabendo onde o resultado está, e o vale do começo de P4 (M16–M17) encolhe antes mesmo de mexer no login. |
| D02 | M04 | Frustrado | Confiante | Quando o cadastro voltar com erro, não obrigar a digitar a senha de novo (conferir no navegador o que der antes do envio). | STATE | 07-telas | 2 | 2 | E | Toda recusa, inclusive a do CEP, devolve a senha em branco (E054), somando retrabalho ao pior momento. | Corrigir o endereço custa só o endereço. |
| D07 | M11 | Satisfeito | Satisfeito (manter) | Avisar quando a avaliação não foi salva, em vez de só deixar o botão desmarcado. | STATE | 07-telas | 1 | 1 | E | A falha de gravação só vai para o log (E017) e a pessoa acha que foi ouvida. | A promessa "isso muda o modelo de verdade" só aparece quando é verdade. |

####  · states


##### rows

| screen | evidence |
|---|---|
| S01 · Landing (sem sessão) | E004, E009 |
| S02 · Criar conta | E053, E054, E046, E018 |
| S07 · Quiz | E055, E056, E008 |
| S08 · Resultado | E057, E017, E023, E016, E009 |

######  · cells

- **loading:** warn|tela padrão do Next
- **empty:** na
- **userError:** na
- **systemError:** warn|erro padrão do Next
- **success:** ok
- **partial:** na
- **forbidden:** na

######  · cells

- **loading:** ok|"Criando conta…"
- **empty:** na
- **userError:** warn|todos os erros de uma vez, mas a senha volta vazia
- **systemError:** ok|frase que dá para agir
- **success:** warn|entra no quiz sem confirmar a conta
- **partial:** na
- **forbidden:** ok|com sessão, vai ao quiz

######  · cells

- **loading:** ok|"Calculando…"
- **empty:** na
- **userError:** ok|Avançar só com resposta
- **systemError:** ok|mensagem e respostas mantidas
- **success:** ok|vai ao resultado
- **partial:** warn|recarregar perde as respostas
- **forbidden:** warn|sessão expirada promete salvar

######  · cells

- **loading:** warn|tela padrão do Next
- **empty:** ok|"Não sobrou nenhum esporte viável."
- **userError:** na
- **systemError:** warn|avaliação falha em silêncio
- **success:** ok|pódio e "Anotado"
- **partial:** warn|posições 9 a 20 ocultas
- **forbidden:** ok|sem tentativa, vai ao quiz


####  · assumptions

| moment | assumption | method | event |
|---|---|---|---|
| M01 | O estreante chega pela landing, e não por uma página de esporte | Medir a origem das visitas que terminam em cadastro | signup_started (origem) |
| M04 | A recusa do endereço derruba cadastros | Registrar recusas por motivo no servidor e comparar com cadastros concluídos | signup_address_rejected (motivo), signup_completed |
| M07 | Parte dos estreantes perde as respostas no meio do quiz | Contar contas sem tentativa no banco (E043) e instrumentar o avanço | quiz_step_reached, quiz_restarted_from_blank |
| M08 | A sessão cai no envio com alguma frequência | Contar no log as respostas com a mensagem de sessão expirada | quiz_submit_session_expired |
| M09 | O pódio é o momento em que o estreante sente que valeu a pena | Entrevista: "Em que momento você achou que tinha valido a pena?"; distribuição de 👍 🤔 👎 no banco | result_viewed_first |
| M10 | Quem veio com um esporte em mente procura por ele no resultado | Observação de sessão no resultado | result_sport_link_clicked (posição) |

####  · handoff


##### flows

- D01: cadastro sem endereço até a primeira pergunta, ou com conferência de CEP e cidade no campo
- D04: quiz com respostas guardadas e retomada; sessão expirada no envio que volta ao envio depois de entrar
- D02: erro de cadastro que não apaga a senha


##### screens

- S02: para que serve cada campo; recusa de cidade que diz qual trocar (D01, D03)
- S07: aviso de retomada e mensagem de sessão com caminho (D04)
- S08: pódio primeiro; posição de qualquer esporte; eixos com outro nome; onde o resultado fica guardado; aviso de avaliação não salva (D05, D06, D07)


##### backend

- D04: se a escolha for guardar no servidor, gravar respostas parciais por conta


##### ui



####  · meta

- **title:** Quem volta com histórico · do login ao reencontro com o resultado
- **persona:** P4 · Quem volta com histórico
- **scenario:** Volta dias depois para rever o esporte que o resultado indicou
- **version:** v1
- **date:** 2026-09-21
- **status:** Rascunho, aguardando validação humana

##### sources

- docs/ux/data/02-perfis.json (P4) e 03-jornada.json (jornada de P4)
- Código: `src/app/page.tsx`, `src/app/(auth)/entrar`, `src/features/auth/**`, `src/lib/supabase/middleware.ts`, `src/app/(app)/layout.tsx`, `src/app/(app)/perfil/page.tsx`, `src/features/quiz/**`, `supabase/config.toml`
- Sem dados reais de uso (E042)


##### assumedReadings

- Segue o cenário da fase 03: volta sem sessão e entra pela tela Entrar. No mesmo aparelho, a sessão provavelmente continua (E060) e a pessoa cai na landing com "Fazer o quiz"; o destino é o mesmo quiz em branco.
- M15 é o ramo de quem esqueceu a senha; M21 e M22 são o ramo de quem não acha o resultado e refaz o quiz. A curva mostra os ramos em sequência, mas M21 não vem depois de M20: é a alternativa a M17–M20.
- A comunidade não tem momento próprio; aparece como está hoje, no cabeçalho e na seção "Seus grupos" do perfil.
- Os IDs de momento continuam os do mapa de P3 (M13 em diante).


####  · scope

- **persona:** P4 · Quem volta com histórico: já tem pelo menos um resultado guardado (fase 02).
- **scenario:** Do login ao resultado guardado, ou a um resultado novo sem saber do antigo.
- **start:** M13 · abre a landing dias depois
- **end:** M20 · abre o resultado completo, ou M22 · compara tentativas sem entender a diferença
- **expectation:** Entrar e ver de novo o esporte indicado.

##### emotionalJob

- **feel:** segurança de que a escolha ainda faz sentido antes de investir nela
- **avoid:** a sensação de ter perdido o que fiz

- **socialJob:** 

####  · summary

- **headline:** Quem volta lê que o resultado está guardado **e, no clique seguinte, recebe dez perguntas em branco.**

##### worst

- **moment:** M16
- **text:** Desconfiado: depois de ler que o resultado fica na conta, cai na pergunta 1 de 10 vazia.


##### best

- **moment:** M19
- **text:** Aliviado: em "Seus resultados", o pódio aparece direto na lista, com as porcentagens.


##### ending

- **moment:** M20
- **text:** Quem acha o resultado termina bem. **Quem não acha termina com dois resultados e nenhuma explicação da diferença (M22).**


##### abandonment

- **moments:** M16–M17
- **text:** Quiz em branco seguido de um caminho sem rótulo até o resultado.


##### topImplications

- D08
- D09
- D10
- D13
- D12


##### insights

- **curve:** A volta desce logo depois do login **e só se recupera para quem adivinha que o próprio nome é um link.**
- **moments:** O pior momento é **uma promessa cumprida no banco e escondida na tela**: o resultado está guardado, e o login leva para longe dele.
- **actions:** A correção de maior nota **é uma decisão de destino depois do login, não um redesenho.**


####  · phases

| name |
|---|
| Chegar |
| Cair no quiz |
| Procurar o resultado |
| Reencontrar |
| Refazer sem saber (ramo) |

##### Chegar · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M13 | Abre a landing: a mesma de visitante, com Criar conta e Entrar | Um caminho para o resultado | Onde estava aquele resultado? | Inseguro | nada na landing fala de resultado guardado; com sessão, só oferece "Fazer o quiz" | -1 | EXEC | E004, E038, E060 | E |  |
| M14 | Tela Entrar: "Seu resultado do quiz fica na conta, não no navegador." | Entrar e ver o resultado | Isso, está guardado. | Confiante | a tela confirma o que ela veio buscar | 1 | CTRL | E059 | E | truth:retorno |
| M15 | Se esqueceu a senha: lembrar o e-mail, link expirado "Peça um novo abaixo", senha nova sem confirmação | Recuperar o acesso sem complicação | Pedir onde? Deu certo? | Confuso | mensagens que apontam para o que não está na tela; e-mail da conta invisível; falha do servidor lida como senha errada | -1 | EVAL, EXEC | E052, E030, E013, E014, E064 | E | truth:primeira falha |

###### M14 · explain

- **what:** Na tela de login, logo abaixo do título, a frase diz que o resultado fica na conta.
- **why:** É o início do retorno, e a promessa certa no lugar certo: responde à dúvida de M13 e cria a expectativa de reencontro.
- **impact:** Eleva a expectativa que o momento seguinte frustra. Quanto mais clara a promessa, maior a queda em M16.

###### M15 · explain

- **what:** Quem não lembra a senha precisa lembrar o e-mail, que não aparece em tela nenhuma. Com o link vencido, "Entrar" diz "Peça um novo abaixo", e abaixo só há o login. Com a senha nova, vai direto ao quiz; o aviso "Senha alterada" existe e nunca aparece. E se o serviço falhar, o login diz "E-mail ou senha incorretos".
- **why:** É a primeira falha da volta. Cada mensagem que não bate com a tela abre um golfo de avaliação: a pessoa não sabe se o que fez funcionou.
- **impact:** Provavelmente pouco frequente (hipótese), mas termina no mesmo quiz em branco de M16, com a pessoa já irritada.

##### Cair no quiz · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M16 | Entra e vai para a pergunta 1 de 10, em branco | Ver o resultado guardado | Perdi meu resultado? Tenho que responder tudo de novo? | Desconfiado | a promessa de M14 é seguida do quiz vazio, que não avisa que há resultado guardado | -2 | EVAL, RISK | E037, E039, E059 | E | peak-neg, truth:retorno, abandon |

###### M16 · explain

- **what:** Depois de entrar (ou de trocar a senha, ou de clicar em "Fazer o quiz" na landing com sessão), a pessoa vai para a pergunta 1 de 10 vazia. O login não consulta o histórico, e o quiz não sabe que existe um resultado.
- **why:** É o momento de verdade da volta e contradiz a frase lida segundos antes. Golfo de avaliação: a tela não diz o que aconteceu com o resultado, e o quiz vazio é lido como perda (inferência).
- **impact:** É o pior momento do mapa e o começo da zona de abandono. Daqui a pessoa desiste, refaz (M21) ou procura (M17); só a última chega ao valor.

##### Procurar o resultado · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M17 | Procura no cabeçalho: "Comunidade", o próprio nome sem rótulo e Sair | Um item como "Meus resultados" | Talvez esteja na minha conta… mas onde é a conta? | Perdido | o único item com nome é Comunidade; o caminho até o resultado é o próprio nome, que não parece menu | -2 | EXEC | E048 | E | abandon |
| M18 | No perfil: nome, bairro, cidade e ano, depois "Seus grupos" (vazio para quem nunca entrou em um) | Ver o resultado logo | Grupos? Eu vim ver o meu resultado. | Impaciente | o histórico vem depois de uma seção que, para ela, é só um convite | -1 | LOAD | E051 | E |  |

###### M17 · explain

- **what:** O cabeçalho com sessão tem o logo, "Comunidade", o nome da pessoa (que leva ao perfil) e Sair. Nada chama "resultado" ou "histórico".
- **why:** Golfo de execução: ela sabe o que quer, mas a interface não mostra como. O único item de menu com nome aponta para outra coisa.
- **impact:** Segundo −2 seguido, fechando a zona de abandono. É aqui que se decide se o melhor momento do mapa (M19) acontece.

##### Reencontrar · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M19 | "Seus resultados": data, "resultado atual", avaliação e o pódio com as porcentagens | Encontrar o esporte indicado | Achei. Era isso. | Aliviado | o risco de ter perdido o resultado termina bem, e o pódio já está na lista | 2 | VALUE | E061 | E | peak-pos |
| M20 | Abre "Ver o resultado completo" e reencontra a tela do primeiro dia | Rever o motivo e decidir se começa | Ok, é esse mesmo. | Satisfeito | o resultado está inteiro, com a avaliação que deu e o convite de dupla | 1 | VALUE | E026, E049, E057 | E | end:reencontro |

###### M19 · explain

- **what:** Cada item do histórico mostra a data, a marca "resultado atual", a avaliação dada e o pódio com os três esportes e as porcentagens, com o link "Ver o resultado completo".
- **why:** É alívio depois de risco: a pessoa achou que tinha perdido e reencontra, sem precisar abrir outra tela. Pela regra do pico-fim, é o que ela vai lembrar da volta, se chegar aqui.
- **impact:** Mostra que a solução já existe no produto e só está longe. Aproximar este momento do login é a correção mais barata do mapa.

###### M20 · explain

- **what:** A tela é a mesma do primeiro resultado: pódio, demais esportes, convite de dupla para o primeiro lugar, eixos e avaliação.
- **why:** Fim positivo e previsível: o que ela veio buscar está ali, igual ao que viu antes.
- **impact:** Termina bem, mas sem nada novo para quem volta (nada lembra o que ela fez desde então). Para P4, o fim é bom; o problema é chegar nele.

##### Refazer sem saber (ramo) · moments

| id | title | expectation | thought | emotion | reason | intensity | causes | evidence | confidence | markers |
|---|---|---|---|---|---|---|---|---|---|---|
| M21 | Sem achar o resultado, responde as dez perguntas de novo e ganha um resultado novo | Recuperar o que tinha | Tá, vou refazer. | Resignado | aceita refazer por falta de caminho visível até o resultado guardado | -1 | EXEC, LOAD | E039, E008 | I |  |
| M22 | No histórico, duas tentativas e "é assim que dá para ver se as suas respostas mudaram ou se foi o modelo" | Entender por que o primeiro lugar mudou | Então qual das duas vale? | Confuso | a tela promete comparar respostas e modelo, mas não mostra nenhum dos dois; resultado numa tela, tentativa na outra | -1 | EVAL | E025, E024, E027 | E | end:ramo refazer |

###### M22 · explain

- **what:** Quem refez sem saber do anterior encontra duas linhas no histórico. O texto diz que é assim que se vê se as respostas mudaram ou se foi o modelo, mas nem as respostas nem a versão do modelo aparecem. A tentativa antiga se apresenta como "Tentativa de <data>" e avisa que não é a mais recente.
- **why:** É o fim do ramo de quem não achou o resultado, e termina num golfo de avaliação: a pessoa tem dois resultados e nenhuma forma de saber qual confiar.
- **impact:** O job emocional de P4 (confirmar que a escolha ainda faz sentido) fica sem resposta, e a tentativa extra infla o histórico (PER-01).

####  · critical

| type | moments | why | implications |
|---|---|---|---|
| Pico negativo | M16 | Maior intensidade negativa, empatado com M17; M16 prevalece por ser o momento de verdade da volta e contradizer a promessa de M14 | D08 |
| Pico positivo | M19 | Alívio de reencontrar o pódio direto na lista; hoje depende de passar por M17 e M18 | D09, D13 |
| Fim | M20 (reencontro), M22 (ramo refazer) | Quem acha termina bem; quem não acha termina com dois resultados sem explicação | D13, D12 |
| Momento de verdade: retorno | M14–M16 | A promessa certa seguida do destino errado | D08, D10 |
| Momento de verdade: primeira falha | M15 | Recuperação de senha com mensagens que não batem com a tela | D11 |
| Zona de abandono | M16–M17 | Quiz em branco seguido de caminho sem rótulo até o resultado | D08, D09 |

####  · implications

| id | moments | from | to | text | layers | destinations | impact | frequency | confidence | why | outcome |
|---|---|---|---|---|---|---|---|---|---|---|---|
| D08 | M16 | Desconfiado | Aliviado | Quem entra (ou troca a senha, ou abre o quiz) com pelo menos uma tentativa vê primeiro o resultado atual, ou um aviso no topo do quiz de que há um resultado guardado, com o link para ele. | FLOW, STATE | 06-fluxos, 07-telas | 3 | 3 | E | É a raiz do pior momento (M16): o login manda todo mundo para o quiz em branco (E037, E039), logo depois de prometer que o resultado está guardado (E059). | O alívio de M19 acontece logo depois do login, e a zona de abandono some. Depende de Q-PER-01. |
| D09 | M17, M18, M19 | Perdido | No controle | Dar ao resultado um caminho com nome no cabeçalho e, no perfil, pôr "Seus resultados" antes de "Seus grupos" pelo menos para quem não tem grupo. | STRUCT | 07-telas | 3 | 2 | E | O caminho até o melhor momento do mapa passa por um link sem rótulo (E048) e por uma seção vazia (E051). | Mesmo sem mudar o destino do login, quem procura acha em um clique, sem rolar. Depende de Q-JOR-04. |
| D10 | M13, M14 | Inseguro | Confiante | A landing com sessão e a tela Entrar oferecem ver o resultado guardado, não só fazer o quiz, e a promessa de Entrar leva a ele. | STRUCT, COPY | 07-telas | 2 | 3 | E | Na landing com sessão, a única ação é "Fazer o quiz" (E038), e no mesmo aparelho a sessão provavelmente continua (E060); a promessa de Entrar (E059) não tem continuação. | A volta começa pelo que a pessoa veio buscar, com ou sem sessão. |
| D13 | M19, M20 | Aliviado | Aliviado (manter) | Manter o pódio com as porcentagens no item do histórico; ele é o que faz o reencontro acontecer sem abrir outra tela. | STRUCT | 07-telas | 2 | 2 | E | É o melhor momento da volta (M19), e qualquer reordenação do perfil pode escondê-lo. | O reencontro continua imediato quando a pessoa chega ao histórico. |
| D12 | M22 | Confuso | Confiante | No histórico, mostrar o que mudou entre duas tentativas (respostas diferentes ou versão do modelo) ou retirar a promessa de que isso se vê ali. | STRUCT, COPY, BACKEND | 07-telas, backlog de backend | 2 | 1 | E | O fim do ramo de quem refez (M22) promete uma comparação que nenhuma tela oferece (E025, E024). | Quem tem duas tentativas sabe qual confiar e por quê. |
| D11 | M15 | Confuso | Tranquilo | Fazer as mensagens da recuperação corresponderem à tela (um botão "Pedir novo link" onde a mensagem diz "abaixo"; mostrar "Senha alterada"), e separar falha do serviço de senha errada no login. | COPY, STATE | 07-telas, 06-fluxos | 1 | 1 | E | Cada mensagem da recuperação aponta para algo que não está na tela (E052, E014), e a falha do servidor se disfarça de senha errada (E064). | Quem esqueceu a senha sabe a cada passo se funcionou. |

####  · states


##### rows

| screen | evidence |
|---|---|
| S03 · Entrar | E064, E037, E052, E059 |
| S07 · Quiz (com histórico) | E039, E008, E056 |
| S10 · Perfil | E051, E061, E033, E009 |
| S09 · Tentativa antiga | E027, E024, E010 |

######  · cells

- **loading:** ok|"Entrando…"
- **empty:** na
- **userError:** ok|mensagem única de e-mail ou senha
- **systemError:** warn|falha do serviço vira "e-mail ou senha incorretos"
- **success:** warn|vai ao quiz em branco
- **partial:** na
- **forbidden:** warn|link expirado aponta para "abaixo"

######  · cells

- **loading:** ok|"Calculando…"
- **empty:** warn|não avisa que há resultado guardado
- **userError:** ok
- **systemError:** ok
- **success:** ok
- **partial:** warn|recarregar perde as respostas
- **forbidden:** warn|sessão expirada promete salvar

######  · cells

- **loading:** warn|tela padrão do Next
- **empty:** warn|grupos vazios antes dos resultados
- **userError:** na
- **systemError:** unchecked
- **success:** ok|pódio no histórico
- **partial:** warn|no máximo 20 tentativas, sem aviso
- **forbidden:** ok

######  · cells

- **loading:** warn|tela padrão do Next
- **empty:** na
- **userError:** na
- **systemError:** unchecked
- **success:** ok|avisa que não é a mais recente
- **partial:** warn|sem respostas nem versão do modelo
- **forbidden:** warn|404 padrão


####  · assumptions

| moment | assumption | method | event |
|---|---|---|---|
| M13 | Quem volta vem para rever o resultado, não para refazer | Consulta no banco: contas com mais de uma tentativa e o intervalo entre elas (Q-PER-04) | return_visit (com histórico) |
| M13 | No mesmo aparelho, quem volta ainda tem sessão | Comparar logins com visitas de quem tem histórico | session_resumed, login_completed |
| M16 | O quiz em branco é lido como perda do resultado | Entrevista: "O que você achou que tinha acontecido quando viu a primeira pergunta?" | quiz_started_with_history |
| M17 | Quem tem histórico não percebe que o próprio nome leva ao resultado | Observação de sessão; teste de 5 segundos no cabeçalho | profile_opened_from_header |
| M21 | Parte das tentativas repetidas vem de quem não achou a anterior | Tentativas no mesmo dia ou com respostas quase iguais no banco | quiz_submitted_with_history |
| M15 | A recuperação de senha é usada por quem volta depois de muito tempo | Contar pedidos de recuperação nos registros do Supabase | password_reset_requested |

####  · handoff


##### flows

- D08: login, troca de senha e abertura do quiz com histórico levam ao resultado atual, ou avisam dele
- D11: recuperação com link expirado e confirmação de senha trocada
- D10: landing com sessão com caminho para o resultado guardado


##### screens

- Cabeçalho com sessão: caminho com nome para o resultado (D09)
- S10: resultados antes de grupos para quem não tem grupo; pódio mantido no item (D09, D13)
- S03: promessa ligada ao destino; falha de serviço distinta de senha errada (D10, D11)
- S09 e S10: o que mudou entre tentativas (D12)


##### backend

- D12: ler `answers` e `algoVersion` das tentativas para a comparação
- D08: consultar o histórico no destino do login (a consulta já existe)


##### ui



