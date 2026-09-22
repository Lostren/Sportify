# 00 · Inventário do produto

> Gerado a partir de `data/00-inventario.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Inventário.

| Campo | Valor |
|---|---|
| Status | rascunho |
| Data | 2026-09-21 |
| Fontes | src/app/**, src/features/**, src/lib/supabase/middleware.ts, supabase/migrations/*.sql |

**O Sportify entrega o quiz inteiro, mas esconde o próprio catálogo e promete o que ainda não tem.**

Doze rotas em três zonas de acesso, oito ações e vinte páginas de esporte. O caminho principal (cadastro, quiz, resultado) está completo e bem tratado; as lacunas estão nas bordas: como se chega aos esportes, o que acontece quando algo falha e o que a vitrine promete.

| Número | O quê | Nota |
|---|---|---|
| 12 | rotas | 11 telas e 1 rota de sistema |
| 3 | molduras de navegação | landing, pública e com sessão |
| 8 | ações | todas via Server Action |
| 20 | páginas de esporte | nenhuma listagem |

## Achados

### INV-01 · O catálogo de 20 esportes não tem porta de entrada

Severidade **alta** · comprovado no código · E007, E004, E012

- **O que acontece:** Cada esporte tem uma página completa e pública, mas nenhuma rota lista os esportes. A landing não mostra nenhum, e o cabeçalho público só oferece "Fazer o quiz".
- **Por que importa:** Quem quer conhecer as opções antes de se comprometer não tem como. O único caminho até um esporte é fazer o quiz inteiro ou chegar por busca externa.
- **O que isso causa:** O conteúdo editorial mais rico do produto fica invisível para quem ainda não fez o quiz, e o visitante curioso não tem nada para explorar.

### INV-02 · O quiz exige conta antes da primeira pergunta

Severidade **alta** · comprovado no código · E001, E004, E019

- **O que acontece:** `/quiz` é rota privada. O visitante precisa preencher cinco campos (nome, e-mail, senha, ano de nascimento e cidade) antes de ver a primeira pergunta.
- **Por que importa:** O produto pede compromisso antes de entregar qualquer valor. A promessa da landing ("dez perguntas honestas") fica atrás de um formulário.
- **O que isso causa:** É o maior atrito do caminho principal, e acontece antes do primeiro momento de valor.

### INV-03 · A vitrine promete "onde praticar e com quem", e o produto não entrega

Severidade **média** · comprovado no código · E005, E006

- **O que acontece:** A descrição do site, que aparece no Google e em links compartilhados, promete locais e pessoas. Dentro do produto, a única menção a locais diz que eles chegam "numa próxima versão".
- **Por que importa:** A expectativa criada fora do produto não se cumpre dentro dele.
- **O que isso causa:** Quem chega pela busca procurando onde praticar encontra só o quiz, e a frustração cai justamente no fim da jornada.

### INV-04 · As respostas do quiz somem ao recarregar a página

Severidade **média** · comprovado no código · E008

- **O que acontece:** O passo atual e as respostas ficam só na memória da página.
- **Por que importa:** Um refresh, uma aba fechada ou um celular que descarrega a página em segundo plano zeram o progresso sem aviso.
- **O que isso causa:** Perder o progresso no meio do quiz é o tipo de frustração que faz desistir.

### INV-05 · Falhas e páginas inexistentes caem nas telas padrão do Next

Severidade **média** · comprovado no código · E009, E010

- **O que acontece:** Não existem telas próprias de carregamento, erro ou 404. Um link de tentativa inválido, um esporte com slug errado ou uma falha inesperada mostram a tela genérica do framework.
- **Por que importa:** Nesses momentos a pessoa sai da identidade do produto e não recebe um caminho de volta.
- **O que isso causa:** Os pontos de falha, que já são negativos, ficam piores do que precisariam ser.

### INV-06 · Trocar a senha termina sem confirmação

Severidade **baixa** · comprovado no código · E013, E014

- **O que acontece:** Depois de definir a nova senha, a pessoa é levada direto ao quiz. A mensagem "Senha alterada" existe no código, mas nada a envia.
- **Por que importa:** A pessoa não sabe se a troca funcionou e cai numa tela que não tem relação com o que estava fazendo.
- **O que isso causa:** Baixa frequência, mas é o fim de um fluxo que já começou com um problema (esqueci a senha).

### INV-07 · Três molduras de navegação diferentes

Severidade **baixa** · comprovado no código · E003, E011, E012

- **O que acontece:** A landing não tem cabeçalho, as páginas públicas têm logo e "Fazer o quiz", e a área logada tem logo, o nome do usuário e Sair. O perfil só é alcançável clicando no próprio nome.
- **Por que importa:** A navegação muda de forma a cada zona, e o perfil, que guarda o histórico, não tem rótulo.
- **O que isso causa:** Dificulta criar um modelo mental do produto e esconde o histórico de tentativas.

## Decisões em aberto

### Q-INV-01 · O quiz deve continuar exigindo conta antes da primeira pergunta?

INV-02. A alternativa comum é deixar responder e pedir a conta para salvar o resultado.

- Manter o cadastro antes do quiz
- Cadastro antes do quiz, apenas com nome, e-mail e senha ← **decidido**
- Quiz aberto, conta para salvar o resultado
- Quiz aberto, conta opcional

### Q-INV-02 · O catálogo de esportes deve ser navegável fora do resultado?

INV-01. As 20 páginas já existem e são públicas.

- Criar uma listagem de esportes
- Mostrar esportes na landing
- Manter só pelo resultado

### Q-INV-03 · O que fazer com a promessa de "onde praticar e com quem" enquanto ela não existe?

INV-03.

- Ajustar a descrição ao que existe hoje
- Manter e sinalizar o que vem depois
- Manter como está

## Para as próximas fases

- 01 · Objetos: partir de `data.objects` e `data.actions` para montar o mapa de objetos e a matriz de ações.
- 03 · Jornada e 06 · Fluxos: usar `data.screens`, `data.redirects` e os estados de cada tela como passos reais.
- 05 · Arquitetura: usar `data.zones` e `data.navigation` como a navegação atual.

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E001 | `src/lib/supabase/middleware.ts:15` | Rotas privadas: `/quiz`, `/resultado`, `/perfil`, `/nova-senha` | Bastidor |
| E003 | `src/app/page.tsx:36` | Selo "em reconstrução" ao lado da marca na landing | Sim |
| E004 | `src/app/page.tsx:53-66` | Landing tem só duas ações: criar conta ou entrar (visitante), fazer o quiz ou sair (com sessão) | Sim |
| E005 | `src/app/layout.tsx:10` | Descrição do site promete "onde praticar na Grande Vitória e com quem" | Sim |
| E006 | `src/app/(publico)/esporte/[slug]/page.tsx:114` | "Locais com endereço e mapa entram numa próxima versão." | Sim |
| E007 | `src/app/(publico)/esporte/[slug]/page.tsx:16-17` | 20 páginas de esporte geradas no build, públicas e indexáveis | Sim |
| E008 | `src/features/quiz/components/quiz.tsx:15-18` | Passo e respostas do quiz vivem em `useState` | Bastidor |
| E009 | `src/app (ausência)` | Nenhum `loading.tsx`, `error.tsx` ou `not-found.tsx` | Sim |
| E010 | `src/app/(app)/resultado/[id]/page.tsx:33` | Tentativa inexistente ou de outra pessoa responde `notFound()` | Sim |
| E011 | `src/app/(app)/layout.tsx:31-39` | Cabeçalho com sessão: logo, nome do usuário (link para `/perfil`) e Sair | Sim |
| E012 | `src/app/(publico)/layout.tsx:26` | Cabeçalho público: logo e "Fazer o quiz" | Sim |
| E013 | `src/features/auth/actions.ts:289-290` | Depois de definir a nova senha, redireciona para `/quiz` | Sim |
| E014 | `src/features/auth/mensagens.ts:12` | Mensagem "Senha alterada. Entre com a nova." definida | Bastidor |
| E019 | `src/features/auth/components/formulario-cadastro.tsx:62-113` | Cadastro pede 5 campos: nome, e-mail, senha, ano de nascimento e cidade | Sim |

## Telas

| ID | Tela | Rota | Zona | Para que serve |
|---|---|---|---|---|
| S01 | Landing | `/` | Pública | Apresentar o quiz e levar ao cadastro. |
| S02 | Criar conta | `/cadastro` | Entrada | Criar a conta com os dados do perfil. |
| S03 | Entrar | `/entrar` | Entrada | Entrar com e-mail e senha. |
| S04 | Recuperar senha | `/recuperar-senha` | Entrada | Pedir o link de redefinição por e-mail. |
| S05 | Nova senha | `/nova-senha` | Com sessão | Definir a senha nova, com a sessão criada pelo link. |
| S06 | Retorno do e-mail | `/auth/callback` | Sistema | Trocar o código do link de e-mail por uma sessão. |
| S07 | Quiz | `/quiz` | Com sessão | Responder as 10 perguntas, uma por vez. |
| S08 | Resultado | `/resultado` | Com sessão | Mostrar o match da tentativa mais recente. |
| S09 | Tentativa antiga | `/resultado/[id]` | Com sessão | Reabrir qualquer tentativa do histórico. |
| S10 | Perfil | `/perfil` | Com sessão | Ver os dados da conta e o histórico de tentativas. |
| S11 | Editar perfil | `/perfil/editar` | Com sessão | Alterar nome, ano de nascimento e cidade. |
| S12 | Esporte (×20) | `/esporte/[slug]` | Pública | Apresentar um esporte e convidar ao quiz. |

### S01 · Landing (`/`)

Arquivo: `src/app/page.tsx`

**O que aparece, de cima para baixo:** Marca e selo "em reconstrução" → Título "Descubra seu esporte ideal." → Frase de apoio (muda com a sessão) → Ações → Números: esportes, perguntas, 3 min

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Variante | Visitante | Criar conta · Entrar |
| Variante | Com sessão | Olá, <nome>. · Fazer o quiz · Sair |

### S02 · Criar conta (`/cadastro`)

Arquivo: `src/app/(auth)/cadastro/page.tsx`

**O que aparece, de cima para baixo:** Título e "Cinco campos e você já pode fazer o quiz." → Nome, e-mail, senha, ano de nascimento, cidade → Criar conta → Link para entrar

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Erro | Campos inválidos | Confira os campos destacados. |
| Erro | E-mail já cadastrado | Esse e-mail já tem conta. Entre em vez de criar outra. |
| Erro | Senha fraca | Escolha uma senha mais forte. |
| Erro | Muitas tentativas | Muitas tentativas seguidas. Espere um minuto e tente de novo. |
| Erro | Cadastro fechado | O cadastro está temporariamente fechado. |
| Carregando | Enviando | Botão desabilitado com aria-busy |
| Sucesso | Conta criada | Redireciona para o destino guardado (padrão: /quiz) |

### S03 · Entrar (`/entrar`)

Arquivo: `src/app/(auth)/entrar/page.tsx`

**O que aparece, de cima para baixo:** Título e "Seu resultado do quiz fica na conta, não no navegador." → E-mail e senha → Entrar → Esqueci minha senha · Criar conta

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Aviso | Link expirado | Esse link expirou. Peça um novo abaixo. |
| Aviso | Link inválido | Esse link não vale mais — ou já foi usado. Peça um novo abaixo. |
| Erro | Credenciais | E-mail ou senha incorretos. |
| Erro | E-mail não confirmado | Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada. |
| Sucesso | Entrou | Redireciona para o destino guardado (padrão: /quiz) |

### S04 · Recuperar senha (`/recuperar-senha`)

Arquivo: `src/app/(auth)/recuperar-senha/page.tsx`

**O que aparece, de cima para baixo:** Título e instrução → E-mail → Enviar link → Voltar para entrar

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Erro | E-mail inválido | Confira os campos destacados. |
| Sucesso | Enviado | Se existir conta para <e-mail>, o link de redefinição já está a caminho. |

### S05 · Nova senha (`/nova-senha`)

Arquivo: `src/app/(auth)/nova-senha/page.tsx`

**O que aparece, de cima para baixo:** Título → Senha e confirmação → Salvar senha

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Erro | Senhas diferentes | As senhas não conferem. |
| Erro | Sessão expirada | Sua sessão de recuperação expirou. Peça um link novo. |
| Erro | Mesma senha | Essa já é a sua senha atual. Escolha outra. |
| Sucesso | Senha trocada | Redireciona para /quiz, sem confirmação |

### S06 · Retorno do e-mail (`/auth/callback`)

Arquivo: `src/app/auth/callback/route.ts`

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Sucesso | Código válido | Redireciona para o destino do link |
| Erro | Link expirado ou inválido | Redireciona para /entrar com o aviso |

### S07 · Quiz (`/quiz`)

Arquivo: `src/app/(app)/quiz/page.tsx`

**O que aparece, de cima para baixo:** Progresso (pergunta N de 10) → Enunciado, emoji e explicação → Opções em cartões → Voltar · Avançar → Ver meu resultado (na última)

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Carregando | Calculando | Calculando… |
| Erro | Resposta faltando | Mensagem geral de validação |
| Erro | Sessão expirada | Sua sessão expirou. Entre de novo para salvar o resultado. |
| Erro | Falha ao salvar | Não foi possível salvar seu resultado agora. Tente de novo em instantes. |
| Sucesso | Enviado | Redireciona para /resultado |

### S08 · Resultado (`/resultado`)

Arquivo: `src/app/(app)/resultado/page.tsx`

**O que aparece, de cima para baixo:** "<Esporte> é o que mais combina com você." → Como ler a porcentagem → Top 3 em destaque → Também combinam (5) → Seu perfil nos 6 eixos → Ficaram de fora (por requisito) → Avaliação 👍 🤔 👎 → Refazer o quiz · histórico

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Vazio | Sem tentativa | Redireciona para /quiz |
| Sucesso | Avaliado | Anotado. Obrigado — isso muda o modelo de verdade. |
| Erro | Avaliação não salva | Nenhuma mensagem (só log) |

### S09 · Tentativa antiga (`/resultado/[id]`)

Arquivo: `src/app/(app)/resultado/[id]/page.tsx`

**O que aparece, de cima para baixo:** Mesma tela do resultado → Aviso: "Esta não é a sua tentativa mais recente"

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Erro | Id inválido ou de outra pessoa | 404 padrão do Next |

### S10 · Perfil (`/perfil`)

Arquivo: `src/app/(app)/perfil/page.tsx`

**O que aparece, de cima para baixo:** Nome, cidade, ano, "por aqui desde" → Editar perfil → Seus resultados: pódio de cada tentativa com avaliação → Fazer / Refazer o quiz

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Vazio | Sem tentativas | Você ainda não respondeu o quiz. São dez perguntas e três minutos. |

### S11 · Editar perfil (`/perfil/editar`)

Arquivo: `src/app/(app)/perfil/editar/page.tsx`

**O que aparece, de cima para baixo:** Explicação sobre a cidade → Nome, ano, cidade → Salvar → Como trocar a senha

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Erro | Campos inválidos | Confira os campos destacados. |
| Erro | Sessão expirada | Sua sessão expirou. Entre de novo para salvar as mudanças. |
| Sucesso | Salvo | Perfil salvo. |

### S12 · Esporte (×20) (`/esporte/[slug]`)

Arquivo: `src/app/(publico)/esporte/[slug]/page.tsx`

**O que aparece, de cima para baixo:** Emoji, nome e chamada → Requisitos (água, equipamento) → Descrição → Como é na prática: os 6 eixos → O que ele te dá → Curiosidade → Como começar → Onde se pratica (tipos de lugar) e aviso de versão futura → Ver se combina com você

| Estado | Situação | Mensagem ou comportamento |
|---|---|---|
| Erro | Slug inexistente | 404 padrão do Next |

## Zonas de acesso

| Zona | Regra |
|---|---|
| Pública | Qualquer pessoa, com ou sem conta. |
| Entrada | Só para quem não tem sessão. Com sessão, o middleware manda para `/quiz`. |
| Com sessão | Exige conta. Sem sessão, o middleware manda para `/entrar` e guarda a rota em `proximo`. |
| Sistema | Rotas sem tela, que só redirecionam. |

## Molduras de navegação

| Moldura | Onde | Itens |
|---|---|---|
| Landing | S01 | Marca · Criar conta / Entrar (visitante) · Fazer o quiz / Sair (com sessão) |
| Moldura pública | S12 | Marca → / · Fazer o quiz |
| Moldura de entrada | S02, S03, S04, S05 | Marca → / |
| Moldura com sessão | S07, S08, S09, S10, S11 | Marca → / · Nome do usuário → /perfil · Sair |

## Ações

| ID | Ação | Onde | Resultado | Arquivo |
|---|---|---|---|---|
| A01 | Criar conta | S02 | Conta ativa na hora e redireciona para o destino (padrão /quiz) | `src/features/auth/actions.ts:39` |
| A02 | Entrar | S03 | Redireciona para o destino (padrão /quiz) | `src/features/auth/actions.ts:150` |
| A03 | Pedir recuperação de senha | S04 | Mesma resposta exista ou não a conta | `src/features/auth/actions.ts:204` |
| A04 | Definir nova senha | S05 | Redireciona para /quiz | `src/features/auth/actions.ts:244` |
| A05 | Salvar perfil | S11 | Fica na tela com "Perfil salvo." | `src/features/auth/actions.ts:309` |
| A06 | Sair | S01, S07, S08, S09, S10, S11 | Encerra todas as sessões e volta à landing | `src/features/auth/actions.ts:392` |
| A07 | Responder o quiz | S07 | Calcula o match no servidor, grava a tentativa e abre /resultado | `src/features/quiz/actions.ts:32` |
| A08 | Avaliar o resultado | S08, S09 | Grava 👍 🤔 👎 na tentativa; pode mudar depois | `src/features/quiz/actions.ts:101` |

## Redirecionamentos

| Quando | De | Para |
|---|---|---|
| Sem sessão em rota privada | `/quiz, /resultado, /perfil, /nova-senha` | `/entrar?proximo=<rota>` |
| Com sessão em rota de entrada | `/entrar, /cadastro, /recuperar-senha` | `/quiz` |
| Resultado sem nenhuma tentativa | `/resultado` | `/quiz` |
| Senha redefinida | `/nova-senha` | `/quiz` |

## Dados

| Objeto | Origem | Campos | Nota |
|---|---|---|---|
| Conta e perfil | profiles | nome, ano de nascimento, cidade, criado em | `neighborhood` e `avatar_path` existem no banco sem tela. |
| Cidade | cities | nome | 4 cidades da Grande Vitória. |
| Pergunta | código (questions.ts) | enunciado, explicação, opções | 10 perguntas fixas. |
| Tentativa | quiz_submissions | respostas, perfil em 6 eixos, ranking, versão do algoritmo, avaliação | Imutável, exceto a avaliação. |
| Esporte | código (catalog/*.ts) | nome, chamada, descrição, 6 eixos, benefícios, curiosidade, como começar, onde se pratica, requisitos | 20 esportes, conteúdo editorial no repositório. |
