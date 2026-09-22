# 02 · Perfis de uso

> Gerado a partir de `data/02-perfis.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Perfis.

| Campo | Valor |
|---|---|
| Status | validado |
| Data | 2026-09-21 |
| Fontes | src/lib/supabase/middleware.ts, src/features/auth/**, src/app/page.tsx, src/app/(app)/**, src/app/(publico)/esporte/**, src/features/quiz/**, supabase/migrations/*.sql, package.json |

**O código separa quem tem conta de quem não tem, mas trata quem já tem resultado como se nunca tivesse respondido.**

Quatro perfis saem do que o código distingue: dois sem sessão (pela landing e por uma página de esporte) e dois com sessão (sem tentativa e com histórico). A distinção entre os dois últimos só existe no perfil e no redirecionamento de `/resultado`; login, landing, quiz e página do esporte mandam todo mundo para o quiz em branco. Não há dado de uso no produto, então o peso de cada perfil ainda é hipótese, embora o banco já permita medi-lo.

| Número | O quê | Nota |
|---|---|---|
| 4 | perfis | 2 sem sessão, 2 com sessão; nenhum papel além de ter ou não conta |
| 2 | telas que sabem se há histórico | S10 (perfil) e S08 (redireciona sem tentativa); S01, S03, S07 e S12 não sabem |
| 2 | telas de conta até a primeira pergunta | para quem vem de uma página de esporte: Entrar, depois Criar conta |
| 0 | fontes de dados de uso | sem analytics; o banco guarda o suficiente para dimensionar os perfis |

## Achados

### PER-01 · Quem volta com resultado guardado é recebido como estreante

Severidade **alta** · comprovado no código · E037, E038, E039, E021

- **O que acontece:** Ao entrar, a pessoa vai para o quiz em branco (E037), seja a primeira vez ou a décima. A landing com sessão só oferece "Fazer o quiz" (E038), o quiz não sabe que já existe um resultado (E039) e a página do esporte manda responder de novo para ver se combina (E021). O resultado guardado só se alcança clicando no próprio nome, indo ao perfil e descendo até "Seus resultados".
- **Por que importa:** O motivo mais provável de alguém voltar a um quiz já respondido é rever o que ele disse (hipótese, ver P4). O produto responde a essa volta com dez perguntas, e quem não percebe que o resultado está no perfil acha que perdeu o que fez.
- **O que isso causa:** O histórico, que é o que a conta obrigatória promete guardar ("Seu resultado do quiz fica na conta", S03), fica escondido justamente de quem tem histórico. Isso também infla o número de tentativas repetidas, que não se distinguem de quem refez de propósito.

### PER-02 · Quem chega pela busca numa página de esporte é mandado para uma tela de login

Severidade **alta** · comprovado no código · E041, E022, E012, E007

- **O que acontece:** A página do esporte é estática e não sabe se a pessoa tem conta (E022). Os dois botões dela ("Fazer o quiz" no cabeçalho, "Ver se combina com você" no fim) levam a `/quiz`, e o middleware manda quem não tem sessão para "Entrar", nunca para "Criar conta" (E041). Quem nunca teve conta precisa achar o link no rodapé do formulário de login.
- **Por que importa:** Esse é o visitante que chega pelo conteúdo mais rico do produto (E007) e com um interesse concreto num esporte. A primeira coisa que o produto lhe pergunta é uma senha que ele não tem.
- **O que isso causa:** São duas telas de conta antes da primeira pergunta, e a primeira delas fala com outro perfil. O ganho de ter páginas indexáveis se perde na passagem para o quiz.

### PER-03 · Os dois visitantes nunca se cruzam: um não vê esportes, o outro não vê a landing

Severidade **média** · comprovado no código · E004, E007, E001

- **O que acontece:** O visitante da landing só tem "Criar conta" e "Entrar" (E004); não há link para nenhuma página de esporte (E007). O visitante que chega por uma página de esporte vê o conteúdo, mas não vê a proposta do produto nem os números da landing: o logo leva a ela, mas nada convida. Sem conta, a única coisa que se pode fazer no produto é ler uma página de esporte, e a landing não aponta para nenhuma.
- **Por que importa:** Para quem ainda não decidiu se vale criar conta, o produto não oferece nada para experimentar a partir da porta principal.
- **O que isso causa:** O perfil P1 depende inteiramente da frase da landing para decidir, e o P2 decide sem saber o que o quiz entrega. A fase 03 deve tratar os dois como jornadas diferentes, não como uma.

### PER-04 · Nenhum perfil tem peso medido, mas o banco já guarda o suficiente para medir

Severidade **média** · comprovado no código · E042, E043

- **O que acontece:** O produto não tem analytics nem registro de eventos (E042). Por isso não se sabe quantos visitantes chegam pela landing ou pela busca. Mas cada tentativa guarda dono, data e avaliação, e cada conta guarda a data de criação (E043): contas sem tentativa (P3 parado), com uma (P3 que concluiu) e com várias (P4) são uma consulta.
- **Por que importa:** Sem saber se a base é feita de estreantes que param no primeiro resultado ou de pessoas que voltam, não dá para decidir se o redesenho começa pela entrada (PER-02) ou pela volta (PER-01).
- **O que isso causa:** Todas as proporções entre perfis nesta fase são suposição. Rodar a consulta antes da fase 03 transforma parte delas em dado observado; a origem dos visitantes continua sem fonte até haver medição.

### PER-05 · Quem volta pelo e-mail de recuperação também termina no quiz em branco

Severidade **baixa** · comprovado no código · E013, E014, E037

- **O que acontece:** O link de recuperação cria a sessão, leva a "Nova senha" e, depois de salvar, manda para `/quiz` sem confirmar a troca (E013, E014).
- **Por que importa:** Pedir recuperação de senha é, por definição, coisa de quem já tem conta e voltou depois de algum tempo; é provável (inferência) que parte dessas pessoas tenha resultado guardado. Elas recebem a mesma porta do estreante.
- **O que isso causa:** É o mesmo problema de PER-01 num momento em que a pessoa já chega frustrada por ter esquecido a senha.

## Decisões em aberto

### Q-PER-01 · Para onde deve ir quem entra e já tem pelo menos uma tentativa?

PER-01 e PER-05: hoje login, cadastro e troca de senha levam todos ao quiz em branco.

- Para o resultado mais recente (S08)
- Para o perfil com o histórico (S10)
- Continuar no quiz, com aviso e link para o resultado guardado

### Q-PER-02 · Quem chega de uma página de esporte e ainda não tem conta deve cair em "Criar conta" ou em "Entrar"?

PER-02: o middleware sempre manda para "Entrar".

- Criar conta, com link para entrar ← **decidido**
- Uma tela só com as duas opções no mesmo peso
- Manter Entrar e destacar o convite para criar conta
- Depende da decisão Q-INV-01 (quiz aberto)

### Q-PER-03 · Qual perfil orienta o redesenho em primeiro lugar?

PER-04: sem dado de uso, a prioridade entre entrada (P1, P2) e volta (P4) é escolha, não medição.

- Visitantes: tirar atrito da entrada
- Quem volta: dar valor ao histórico
- Decidir depois de medir com o banco (Q-PER-04)

### Q-PER-04 · Vale rodar a consulta de dimensionamento no banco de produção antes da fase 03?

PER-04: contas sem tentativa, com uma e com várias, tempo entre cadastro e primeiro quiz e avaliação média saem de `profiles` e `quiz_submissions`.

- Sim, antes da jornada
- Não; seguir com hipóteses e medir depois
- Instrumentar o produto antes (eventos de origem e de funil)

## Para as próximas fases

- 03 · Jornada: uma jornada por perfil. P1 e P2 são jornadas diferentes até o cadastro (PER-03); P4 precisa de um cenário de volta com login (PER-01) e outro pela recuperação de senha (PER-05).
- 04 · Emoções: a chegada de P2 em "Entrar" (PER-02) e a de P4 no quiz em branco (PER-01) são candidatas a pontos baixos.
- 05 · Arquitetura: `entryPoints` de cada perfil dizem por onde se entra; nenhum ponto de entrada leva ao resultado guardado sem passar pelo perfil.
- 08 · Discussão: as `hypotheses` de cada perfil trazem a forma de validar; várias se resolvem com a consulta de Q-PER-04.

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E001 | `src/lib/supabase/middleware.ts:15` | Rotas privadas: `/quiz`, `/resultado`, `/perfil`, `/nova-senha` | Bastidor |
| E004 | `src/app/page.tsx:53-66` | Landing tem só duas ações: criar conta ou entrar (visitante), fazer o quiz ou sair (com sessão) | Sim |
| E007 | `src/app/(publico)/esporte/[slug]/page.tsx:16-17` | 20 páginas de esporte geradas no build, públicas e indexáveis | Sim |
| E012 | `src/app/(publico)/layout.tsx:26` | Cabeçalho público: logo e "Fazer o quiz" | Sim |
| E013 | `src/features/auth/actions.ts:289-290` | Depois de definir a nova senha, redireciona para `/quiz` | Sim |
| E014 | `src/features/auth/mensagens.ts:12` | Mensagem "Senha alterada. Entre com a nova." definida | Bastidor |
| E021 | `src/app/(publico)/esporte/[slug]/page.tsx:118-122` | O único botão da página do esporte é "Ver se combina com você", que leva a `/quiz` para todo mundo | Sim |
| E022 | `src/app/(publico)/layout.tsx:8-16` | A página do esporte é gerada no build e não lê a sessão, por decisão de desempenho e busca | Bastidor |
| E037 | `src/features/auth/proximo.ts:5` | `DESTINO_PADRAO = '/quiz'`: é para onde vai quem acabou de entrar ou de criar conta sem destino guardado (`src/features/auth/actions.ts:241` e `:124`), e quem tem sessão e abre uma tela de entrada | Bastidor |
| E038 | `src/app/page.tsx:45-57` | Com sessão, a landing diz "Olá, <nome>. Dez perguntas, e você vê o que combina com você." e oferece "Fazer o quiz" e Sair, para qualquer pessoa logada | Sim |
| E039 | `src/app/(app)/quiz/page.tsx:19` | A página do quiz renderiza `<Quiz />` sem nenhum dado do servidor; o componente começa com todas as respostas vazias (`src/features/quiz/components/quiz.tsx:15-18`) | Sim |
| E041 | `src/lib/supabase/middleware.ts:91-98` | Sem sessão, qualquer rota privada leva a `/entrar?proximo=<rota>`, nunca a `/cadastro`; a tela se chama "Entrar" e o convite a criar conta fica no rodapé do formulário, preservando o destino (`src/features/auth/components/formulario-entrar.tsx:75-83`) | Sim |
| E042 | `package.json:26-34` | Nenhuma dependência de analytics ou registro de eventos; o código de `src` também não envia eventos | Bastidor |
| E043 | `supabase/migrations/20260828000003_quiz_submissions.sql:16-22` | Cada tentativa guarda `user_id`, `feedback` e `created_at`; `profiles` guarda `created_at` (`supabase/migrations/20260804000002_profiles.sql:19`) | Bastidor |

## Dados da fase


### profiles

| id | name | howIdentified | entryPoints | goals | evidence |
|---|---|---|---|---|---|
| P1 | Visitante pela landing | Sem sessão (`usuarioAtual()` nulo) na landing S01, que troca a frase e as ações conforme a sessão. O código não sabe de onde a pessoa veio. | S01 | Entender o que o produto faz e o que o quiz entrega, Criar conta para fazer o quiz (S02), Entrar, se já tiver conta (S03) | E004, E038, E001 |
| P2 | Visitante vindo de uma página de esporte | Sem sessão chegando direto em S12, por busca ou link compartilhado. A página é estática e não lê a sessão, então o código não o distingue de P4 lendo a mesma página: ele só se revela quando clica para o quiz e o middleware o manda a S03. | S12, S03 | Saber como é um esporte específico: requisitos, eixos, como começar, Ver se esse esporte combina com ele (leva ao quiz, via Entrar e Criar conta) | E007, E022, E012, E041 |
| P3 | Estreante com conta | Com sessão e nenhuma linha em `quiz_submissions`. `/resultado` o manda ao quiz (E016) e o perfil mostra "Você ainda não respondeu o quiz" (E040). Na maioria dos casos chega a S07 logo depois de criar a conta (E037). | S02, S07, S03 | Responder as dez perguntas e ver o match, Entender a porcentagem e por que o primeiro lugar ficou em primeiro, Abrir a página dos esportes do pódio | E016, E040, E037, E008 |
| P4 | Quem volta com histórico | Com sessão e pelo menos uma tentativa. O código só usa essa diferença no perfil S10 ("Refazer o quiz" e a lista) e em S08; landing, login, quiz e página do esporte o tratam como P3. Inclui quem volta pelo e-mail de recuperação de senha (S04, S06, S05). | S01, S03, S12, S06 | Rever o resultado guardado, Refazer o quiz e ver se algo mudou, Avaliar o resultado (👍 🤔 👎) ou mudar a avaliação, Consultar a página de um esporte do pódio | E037, E038, E039, E040, E021, E013, E025 |

#### Visitante pela landing · jobs

| functional | emotional | social | confidence |
|---|---|---|---|
| Descobrir qual esporte combina comigo sem precisar experimentar vários | Não gastar tempo e dados pessoais com algo que pode não servir |  | A |

#### Visitante pela landing · hypotheses

| text | validate |
|---|---|
| Chega por link direto ou indicação, não por busca (a landing não é a superfície de busca do produto). | Medir origem das visitas (referrer ou parâmetro de campanha) na landing. |
| Hesita diante do cadastro obrigatório antes de ver a primeira pergunta (INV-02). | Medir quantas visitas à landing chegam a criar conta; testar quiz aberto (Q-INV-01). |
| Mora na Grande Vitória, como o cadastro exige. | Distribuição de `city_id` em `profiles` mostra só quem passou; quem desistiu por não ser da região não aparece. Perguntar em entrevista. |

#### Visitante vindo de uma página de esporte · jobs

| functional | emotional | social | confidence |
|---|---|---|---|
| Entender se um esporte que já me interessa é viável para mim antes de ir atrás | Sentir segurança de que não vou chegar despreparado na primeira aula |  | A |

#### Visitante vindo de uma página de esporte · hypotheses

| text | validate |
|---|---|
| Chega pelo Google procurando um esporte pelo nome, não procurando um quiz. | Consultas que levam a `/esporte/*` no Search Console. |
| Procura onde praticar, como a descrição do site promete (E005). | Consultas com nome de cidade ou bairro no Search Console. |
| Desiste ao cair numa tela de login sem ter conta. | Medir visitas a `/entrar?proximo=/quiz` sem conta criada em seguida. |

#### Estreante com conta · jobs

| functional | emotional | social | confidence |
|---|---|---|---|
| Receber uma recomendação que eu consiga conferir, não só um nome | Sentir que o resultado é sobre mim e não um palpite genérico |  | A |

#### Estreante com conta · hypotheses

| text | validate |
|---|---|
| Faz o quiz na mesma visita em que cria a conta. | Intervalo entre `profiles.created_at` e a primeira `quiz_submissions.created_at`. |
| Parte das contas nunca chega ao primeiro resultado (sai no meio do quiz, que perde as respostas ao recarregar, E008). | Contar contas sem nenhuma tentativa. |
| Usa o celular. | Medir tipo de dispositivo; o código não registra. |

#### Quem volta com histórico · jobs

| functional | emotional | social | confidence |
|---|---|---|---|
| Reencontrar o esporte que me recomendaram e decidir se vou mesmo começar | Confirmar que a escolha ainda faz sentido antes de investir nela |  | A |
| Entender por que o resultado mudou quando refaço (o histórico promete isso, E025) |  |  | I |

#### Quem volta com histórico · hypotheses

| text | validate |
|---|---|
| Volta para rever o resultado, não para refazer o quiz. | Contar contas com mais de uma tentativa e o intervalo entre elas; muitas tentativas no mesmo dia sugerem refazer por não achar o resultado. |
| Volta dias ou semanas depois, sem lembrar a senha. | Contar pedidos de recuperação nos registros de autenticação do Supabase. |
| A avaliação 👍 🤔 👎 é dada na primeira visita e raramente muda. | Proporção de tentativas com `feedback` preenchido; o banco não guarda quando a avaliação mudou. |

