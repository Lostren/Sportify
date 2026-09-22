# Sportify — Como voltar de uma migration ruim

O [deploy.md](./deploy.md) diz como o banco vai para a nuvem. Este diz **como ele
volta**. Ele existe porque a `006` é a primeira migration desde que há usuários de
verdade em produção, e porque rede de segurança escrita depois da queda não é rede.

Escrito em 11 de setembro de 2026.

> **Ensaiado nos dois ambientes, com origem sintética.** A §7.1 correu em 12 de setembro de
> 2026 e fechou tudo que depende do que o `supabase db dump` emite — inclusive três perguntas
> que este documento carregava em aberto, e que derrubaram quatro afirmações dele. A §7.2, que
> depende do Postgres gerenciado, correu em 16 de setembro contra quatro projetos da nuvem
> (§7.8) e outra vez em 17 de setembro, contra dois (§7.9). Nas duas últimas passagens a carga
> completou, a restauração desfez a mutação plantada e **o comparador aprovou**; a §5.1 foi
> percorrida inteira, do fechamento à volta, num projeto de ensaio. O que está escrito daqui
> para baixo foi exercitado, e onde não foi, está dito na própria linha.
>
> **O que continua sem prova, e não tem como ter fora de um incidente:** uma carga de
> **produção** de verdade — toda origem de ensaio foi sintética —, um alvo da mesma leva de
> identificador que produção contra a trava do alvo, e o fechamento da §5.1 com a Vercel no
> caminho. A lista do que o retrato não vê está na §6.5; a do que o ensaio não alcançou, no fim
> da §7.9.

---

## 1. "Rollback" são duas coisas, e confundi-las custa caro

O Supabase CLI não tem *down migration*. Não existe `supabase db revert`. O que existe
são dois caminhos diferentes, com gatilhos, custos e riscos diferentes. Escolher entre
eles, porém, é a **segunda** decisão de um incidente: antes vem o contrato logo abaixo,
que diz qual dos dois o incidente sequer autoriza — e há incidente em que nenhum dos dois
é a resposta.

| | **Reversão de schema** | **Recuperação de dados** |
| --- | --- | --- |
| **Quando** | A migration criou, alterou ou concedeu algo errado, e os dados estão intactos | A migration apagou, truncou ou corrompeu linhas |
| **Como** | Uma migration nova, para a frente, que desfaz o que a anterior fez | Restaurar o snapshot anterior à migration |
| **Custo** | Minutos, sem downtime, sem perda | Perde-se tudo que foi escrito depois do snapshot |
| **Risco** | Baixo e conhecido para a migration de correção. A reversão das `002` e `003` apaga dado de gente (§4) | Alto: a §5 tem armadilha em cada passo |
| **Precedente** | As `004` e `005` são exatamente isto | Nunca foi preciso |

**A reversão de schema é o caminho normal, e a recuperação de dados é a exceção.** As
migrations `004` e `005` são a prova: as duas corrigem erro de privilégio da anterior, e
nenhuma delas precisou restaurar coisa nenhuma. Migration aplicada não muda de nome nem
some do histórico — ela é corrigida pela próxima.

Restaurar um snapshot é destrutivo por natureza: tudo que entrou no banco entre o
snapshot e a restauração deixa de existir. Num produto com contas de verdade, isso
significa apagar cadastros e tentativas de quiz de gente que não fez nada de errado. É o
último recurso, não o primeiro.

### O contrato de recuperação

A tabela acima separa os dois caminhos pela natureza do estrago. Ela não basta sozinha:
dois incidentes com o mesmo estrago aparente pedem procedimentos opostos, e num deles
**restaurar é o dano, não o conserto**. Antes de escolher o caminho, classifique o
incidente numa das quatro linhas abaixo. A classe decide o que é permitido e o que é
**proibido** — e a §5, que é o procedimento mais caro deste documento, responde por uma
das quatro: é o caminho da linha 3, não serve à 1 nem à 2, e na 4 é proibida. Quando o
mesmo incidente também é de perda de dados, o que vale está na subseção "Quando o
incidente é de duas linhas ao mesmo tempo" — e, no ramo em que a perda foi ampla, `auth`
acaba voltando do snapshot: não como contenção, que segue proibida, mas como efeito da
recuperação, e com preço.

A triagem são três perguntas, nesta ordem, e a primeira é a que muda tudo:

1. **Credencial ou acesso indevido está envolvido?** Se sim — ou se você não consegue
   descartar —, a linha 4 **governa**, e a contenção dela vem antes de qualquer
   recuperação. Siga as perguntas seguintes só para saber o que fazer com os dados
   **depois**: nenhuma das outras linhas passa na frente da 4, e nenhuma delas autoriza
   restaurar `auth` **como contenção**. Se houver perda de dados junto, leia antes
   "Quando o incidente é de duas linhas ao mesmo tempo".
2. **Os dados que eu quero de volta ainda estão no banco?** Se sim — intactos, não
   reescritos —, é a linha 1.
3. **A perda está contida no schema `public`?** Se sim, é a linha 2. Se não, ou se você
   não consegue provar que está, é a linha 3.

| | **O incidente** | **A resposta** | **O que é proibido** |
| --- | --- | --- | --- |
| **1** | Falha de migration: schema, privilégio, política ou trigger errado, com as linhas intactas | §4 — migration de correção para a frente, ou reversão de schema pela tabela da própria §4 | Restaurar snapshot. Não é caso de restauração, e tratá-lo como se fosse troca um conserto de minutos por perda de janela |
| **2** | Perda restrita ao schema `public`: linhas de `profiles`, `quiz_submissions` ou `cities` apagadas ou corrompidas, com o `auth` íntegro — fora de suspeita, ou contido pela linha 4 até o fim, com a janela do JWT já fechada | Recuperação seletiva por staging, mantendo o `auth` **atual** como fonte de identidade — sob as três condições abaixo | Carregar `auth` de qualquer snapshot: a identidade que vale é a viva. Improvisar a carga direto em produção, sem dump do estado atual e sem staging à parte |
| **3** | Perda ou corrupção ampla: o estrago atravessa `auth`, `storage`, ou não dá para delimitar | §5 — restauração integral num **alvo limpo**, em projeto novo | Restaurar por cima do projeto estragado — o guia oficial da Supabase também restaura *"into a project you create yourself"*. Misturar arquivos de snapshots diferentes: os dumps e o retrato de um mesmo `$DATA`, ou nada |
| **4** | Comprometimento de conta ou invasão: credencial vazada, acesso indevido, dado alterado por terceiro | O roteiro de contenção abaixo | **Restaurar `auth` como resposta ao comprometimento.** É a proibição mais importante deste documento. `auth` só volta de um snapshot quando o mesmo incidente também é de perda de dados — ver "Quando o incidente é de duas linhas ao mesmo tempo", na §1 —, e lá ele volta como recuperação de dados, com a contenção refeita depois |

#### A linha 2, e as três condições que a autorizam

Ela é o caso mais provável deste projeto: uma migration ruim que apaga ou corrompe
`profiles` ou `quiz_submissions` sem tocar em credencial nenhuma. Sem esta linha, esse
incidente cai na 3, arrasta o `auth` junto e dispara toda a proibição da linha 4 sem
necessidade nenhuma.

Mas o caminho parcial não é de graça, e ele só é permitido com as três provas em mãos.
**Faltando qualquer uma, a linha 2 está fechada.** Falhar a primeira manda o incidente
para a **linha 4** — dúvida sobre credencial é incidente de credencial —, e a linha 2 só
reabre depois da contenção. Falhar a segunda ou a terceira manda para a **3**:

- **`auth` não comprometido, ou contido pela linha 4 até o fim.** Contenção iniciada não
  basta: enquanto a janela do JWT de acesso não fechar (ver a ressalva do roteiro da linha
  4), o token do atacante ainda lê o que a carga escrever — e esta linha carrega dentro do
  projeto vivo, com a mesma chave de assinatura. **A janela é o `JWT expiry` do projeto**
  — painel, *Authentication → Sessions*; o `config.toml` deste projeto traz
  `jwt_expiry = 3600`, uma hora —, e ela só começa a correr
  depois do passo 2: com refresh token vivo no banco, cada expiração é seguida de um
  acesso novo. Rotacionar a chave de assinatura (passo 3) fecha a janela na hora, e é o
  único jeito de não esperar. Se houver dúvida, a linha é a 4.
- **Instante do snapshot conhecido** — qual `$DATA`, de que momento, com certeza e não
  por dedução.
- **Reconciliação nos dois sentidos**: perfil sem conta **e** conta sem perfil, cada um
  com a remediação escrita **antes** da carga. Conta sem perfil: as contas criadas depois
  do snapshot ficam preservadas ou são reconstruídas. Perfil sem conta: **descartar, não
  tolerar** — um perfil que volta sem conta correspondente é, no caso mais provável, o de
  alguém que apagou a conta depois do snapshot. Ressuscitá-lo devolve PII de quem pediu
  para sumir: órfã, invisível para a RLS (`auth.uid() = id` nunca casa) e sem caminho de
  `delete` no schema de hoje.

O motivo da terceira é que a verificação não pega o erro que ela previne. A carga de
dados roda com a checagem de chave estrangeira desligada (§5.4), então misturar um
`public` de um instante com o `auth` de outro **entra limpo**: amarra cada conta a um
perfil velho, e devolve órfão zero. Se as contagens coincidirem com as do retrato de antes,
o que acontece sempre que a mistura não mudou número nenhum, o comparador da §6.2 aprova. O
banco fica errado de um jeito que nenhum dos dois instrumentos garante enxergar (§6.5). Quem separa os
dois casos é a condição declarada antes, não a conferência depois.

> **O procedimento desta linha ainda não está escrito.** A §5 é restauração integral;
> staging seletivo é outro algoritmo — carregar o dump num **projeto Supabase à parte**
> (um Postgres cru não serve: o DDL de `auth` não está em dump nenhum e os `INSERT` de
> `auth` abortariam em `42P01` — §2.4), extrair de lá só as tabelas de `public`, e
> reconciliar contra o `auth` vivo.
>
> Enquanto esse procedimento não existir e não tiver sido percorrido, esta linha diz o
> que é permitido, não como fazer — e a regra, nesse caso, é **tratar o incidente como
> linha 3**, pagando o preço que a linha 4 descreve, em vez de improvisar contra
> produção. Se ainda assim a improvisação for inevitável, dois pré-requisitos não são
> negociáveis, porque é deles que depende existir uma segunda tentativa: **dump do estado
> atual antes de qualquer carga** (§3, com as escritas paradas pela §5.1) e **staging num
> projeto separado** — a extração e a reconciliação acontecem lá, e em produção entra só
> o resultado já conferido.

#### A linha 4, e por que restaurar é o dano

Restaurar `auth.users` não devolve dados: ele **reverte estado de credencial**, e os três
efeitos vão todos na direção errada.

- Devolve as senhas antigas — inclusive a que o atacante conhece, desfazendo a troca que
  acabou de ser feita.
- Ressuscita `recovery_token` e `confirmation_token` já consumidos. O GoTrue os compara
  direto no banco, e emitir um JWT novo não os invalida. O efeito tem uma condição: volta
  junto o `recovery_sent_at` daquele instante, e token fora da janela de expiração é
  recusado — então o link que o atacante pediu volta a valer se o snapshot for posterior
  ao pedido dele e a janela ainda não tiver fechado.
- Desfaz banimentos.

Num incidente de invasão, portanto, o procedimento da §5 desfaz a contenção. O que fazer
no lugar, nesta ordem:

1. **Conter o acesso, preservar evidências e delimitar o alcance.** Conter é desabilitar
   ou banir as contas alcançadas — é o que segura uma conta cuja senha o atacante conhece
   enquanto o resto do roteiro não corre. **Medido** em 12 de setembro de 2026: com
   `banned_until` no futuro, o GoTrue recusa o `grant_type=refresh_token` com
   `user_banned`, e recusa também o consumo do link de recuperação. Mas **não apaga sessão
   nem refresh token** — as linhas continuam lá, e voltam a valer no instante em que o
   banimento cair. Por isso banir não substitui o passo 2. Com uma exceção do outro lado:
   se o vazado foi o `service_role`, banir não segura nada até a rotação do passo 3,
   porque com ele o atacante desbane. Vem primeiro, e a preservação vem junto:
   auditoria depois da limpeza perde o rastro. E vem **antes de fechar o banco** para
   escrita (§5.1): com ele fechado, a API de admin responde 500 e não bane ninguém —
   medido (§7.6).
2. **Revogar sessões e refresh tokens** das contas afetadas. **Não existe botão global:**
   o `signOut` com escopo global do GoTrue derruba as sessões de **um** usuário, como o
   resto das APIs de admin — medido em 12 de setembro de 2026: chamado com a sessão de um
   usuário, zerou as duas sessões dele e não tocou na do outro. Alcance desconhecido
   significa iterar por usuário, apagar `auth.sessions` e `auth.refresh_tokens` pelo
   banco, ou ir direto ao passo 3. Apagar as linhas é o que revoga de verdade: depois
   disso o refresh token responde `refresh_token_not_found`, e não volta a valer — ao
   contrário do banimento, que só o recusa enquanto durar.
3. **Rotacionar os segredos comprometidos**, e decidir sobre a chave de assinatura — o
   único corte imediato que se executa como operação, no painel. A outra saída da
   ressalva abaixo, validar `session_id` a cada operação sensível, é mudança de código e
   não serve para conter um incidente em curso. A rotação vem com preço: invalida os
   tokens de todo mundo, não só os do atacante, e no modelo de chaves legadas (o que usa
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) as chaves `anon` e `service_role` são JWTs assinados
   com esse mesmo segredo, então rotacioná-lo obriga a atualizar as variáveis na Vercel.
   É decisão do mantenedor, não detalhe técnico. **Se o segredo vazado foi o
   `service_role`, a ordem inverte:** com ele na mão o atacante cria sessão e altera
   usuário à vontade, então revogar antes de rotacionar não contém nada — rotacione
   primeiro, e só então repita o passo 2.
4. **Devolver a conta ao dono, que é mais do que trocar a senha — e é pré-requisito do
   passo 5, não zelo.** Antes do reset, confira e reverta o que o atacante pode ter
   plantado: o endereço da conta (`auth.users.email`, e a troca pendente em
   `email_change`), as identidades federadas vinculadas (`auth.identities`) e os fatores
   de MFA enrolados (`auth.mfa_factors`). Os três sobrevivem à troca de senha — medido em
   12 de setembro de 2026 —, e o de MFA faz mais do que sobreviver:

   - **Fator de MFA `verified` bloqueia o próprio reset.** Com um fator plantado, a
     sessão que nasce do link de recuperação é AAL1, e o `PUT /auth/v1/user` recusa:
     *"AAL2 session is required to update email or password when MFA is enabled"*. A senha
     não muda, e o hash no banco fica idêntico. Removido o fator, o mesmo link e a mesma
     chamada trocam a senha. **Sem o passo 4, o passo 5 não acontece.**
   - **`email_change` pendente:** a troca de senha invalida o token pendente — medido, com
     controle: a mesma operação, num usuário que não trocou a senha, confirma o novo
     endereço normalmente. Mas o campo continua sujo no banco, e quem ainda tiver acesso
     pede outro. E se o atacante já **confirmou** a troca, o endereço da conta é o dele:
     aí o link do passo 5 vai para ele, e o passo vira entrega da conta.
   - **Identidade federada** vinculada atravessa o reset intacta, e com ela se entra sem
     senha nenhuma.
5. **Forçar recuperação individual de senha.** Não existe operação documentada de reset
   global: as APIs do GoTrue trabalham por usuário.
6. **Monitorar recorrência.**

> **Ressalva que sustenta os passos 2 e 3.** Revogar a sessão elimina o refresh token,
> mas os JWTs de acesso já emitidos continuam válidos até o `exp`. Para corte imediato só
> há dois caminhos: revogar a chave de assinatura do projeto, ou validar `session_id`
> contra `auth.sessions` nas operações sensíveis. Enquanto nenhum dos dois estiver feito,
> existe uma janela — do tamanho da expiração — em que o token roubado continua
> funcionando, e ela não fecha sozinha por nenhum dos outros passos.

> **O que deste roteiro já foi percorrido, e o que não.** Incidente de comprometimento
> nunca houve neste projeto, mas os passos 1, 2, 4 e 5 foram executados ponta a ponta no
> Supabase local em 12 de setembro de 2026, contra um cenário montado de propósito: conta
> com sessão viva, e-mail de troca pendente, identidade federada e fator de MFA plantados.
> O registro está na §7.1, e foi ele que reescreveu o passo 4 acima — o MFA plantado não
> só sobrevive ao reset, ele o impede. **O que segue sem exercício:** o passo 3 (rotação
> de chave de assinatura e o efeito dela nas chaves e na Vercel), que não se faz no local;
> o passo 6; e o roteiro inteiro sob um incidente de verdade, com as decisões que só
> aparecem sob pressão. Nomes de API e de tela mudam — confira no painel no momento do
> incidente, e corrija esta lista depois dele.

#### Quando o incidente é de duas linhas ao mesmo tempo

Comprometimento **e** perda de dados acontecem juntos, e é o caso mais caro deste
documento. A ordem não é negociável: **a 4 governa e vem primeiro.** A contenção não
depende de recuperação nenhuma, e não espera por ela.

Se a perda ficou contida em `public`, o que vem depois da contenção é a linha 2, com o
`auth` vivo — já contido — como fonte de identidade. Note que a primeira condição dela
("`auth` não comprometido, ou contido pela linha 4 até o fim") vale aqui na segunda
metade: contenção **concluída**, com a janela do JWT fechada, e não "`auth` nunca tocado"
— senão um incidente misto nunca chegaria à linha 2. E enquanto o
procedimento da linha 2 não existir, esse caso também cai no parágrafo seguinte.

Se a perda foi ampla, as duas linhas se chocam de frente: a 3 manda restaurar tudo num
alvo limpo, e restaurar `auth` é exatamente o que a 4 proíbe. A saída não é escolher uma
das duas nem ignorar a proibição — é reconhecer que o preço da linha 3 muda em cinco
pontos:

- **O ponto de recuperação recua.** O snapshot útil é o anterior ao **comprometimento**,
  não o anterior ao estrago: restaurar de um snapshot já invadido devolve o acesso do
  atacante junto com os dados. Isso depende de saber **quando** o comprometimento começou,
  que é produto do passo 1 do roteiro e pode não ser determinável. Se não for, nenhum
  snapshot pode ser declarado limpo, e a consequência é a do próximo item: a contenção no
  alvo deixa de ser precaução e passa a valer para **todas** as contas, não só as
  afetadas.
- **A contenção é refeita no alvo**, depois da carga, porque a carga devolve o estado de
  credencial daquele instante: senhas antigas, banimentos desfeitos, e as sessões e os
  refresh tokens que existiam então — medido em 12 de setembro de 2026, com um usuário
  logado no banco local: `auth.sessions` e `auth.refresh_tokens` saem no dump de dados,
  com linha para linha (§7.1). Valem de novo os passos **1, 2, 4, 5 e 6** do roteiro
  acima, contra o banco novo:
  - **1**, na parte de conter: as contas voltaram desbanidas e com a senha que o atacante
    conhece. É o que segura tudo enquanto o resto corre. Preservar evidência e delimitar
    alcance não se repetem — a evidência está no projeto velho, e o alcance é insumo, não
    produto, desta carga.
  - **2**, e literalmente: apagar `auth.sessions` e `auth.refresh_tokens` no banco novo.
    **Chave de assinatura nova não resolve isto.** Refresh token do GoTrue não é JWT — é
    valor opaco conferido contra o banco; o emitido no teste de 12 de setembro de 2026
    tinha doze caracteres e nenhum ponto —, então uma linha restaurada volta a ser
    trocável por sessão assim que o app for reapontado. O que a chave nova invalida é só o
    JWT de acesso já emitido.
  - **4** antes do **5**, sempre, e aqui mais do que no roteiro original: se o recuo não
    foi possível, o `email_change` que o atacante plantou está no snapshot e acabou de ser
    recarregado — disparar o reset antes de reverter isso entrega a conta.
  Sobre os tokens de recuperação e de confirmação do atacante: com o ponto de recuperação
  recuado, o pedido dele é posterior ao snapshot e não volta — **mas isso vale só quando o
  recuo foi possível.** Sem instante de comprometimento conhecido, eles podem estar no
  snapshot, e aí quem decide é a janela do `recovery_sent_at`.
- **A ordem interna muda, por causa do passo 5.** O e-mail de recuperação sai do GoTrue do
  projeto novo e leva um link para o app, que nesse instante ainda aponta para o projeto
  velho. E Site URL, allowlist de redirect, SMTP e provedores de auth são configuração de
  projeto: não vêm em dump nenhum — medido, zero ocorrência de `site_url`,
  `redirect_urls`, `smtp`, `jwt_expiry` ou provedor externo nos dois arquivos —, e a §5.5
  não os lista porque a §2 não os cataloga. A fonte deles é o painel do projeto velho, e
  anotá-los é pré-requisito, não conferência. A sequência fica:

  1. carga;
  2. conter (passo 1) — banir ou desabilitar antes de qualquer outra coisa;
  3. **passo 2**: apagar `auth.sessions` e `auth.refresh_tokens` no banco novo. Tem de
     estar feito **antes** do item 7, porque é o reaponte que torna utilizável o refresh
     token que a carga trouxe de volta;
  4. §5.5, o que o dump deixou para trás, inclusive o trigger `on_auth_user_created`, que
     é obrigatório e falta sempre;
  5. configuração de auth do projeto novo, copiada do painel do velho;
  6. verificação da §6 inteira;
  7. reaponte do app;
  8. passos 4 e 5, conta a conta, levantando o banimento de cada uma imediatamente antes
     de disparar o reset dela;
  9. passo 6, monitorar.

  A ordem do item 8 não é preferência: **medido** em 12 de setembro de 2026, conta com
  `banned_until` no futuro não consegue consumir o link de recuperação — o GoTrue responde
  `user_banned` (403 pela API, e `error_code=user_banned` no redirect do link que chega no
  e-mail), enquanto a mesma conta, desbanida, recebe sessão pelo mesmo link. Pior: o
  **e-mail é enviado assim mesmo**, com o `recovery_token` gravado, e o link nasce morto.
  Daí a ordem: desbanir a conta **antes** de disparar o reset dela, uma a uma.
- **O passo 3 vem de graça só para os segredos do projeto.** Projeto novo nasce com URL,
  chaves `anon`/`service_role`, segredo de assinatura e senha de banco novos — a §5.2 já
  avisa que URL e chaves mudam e que as sessões morrem, e é esse preço que paga a rotação.
  **Segredo que não é do projeto sobrevive inteiro:** a credencial da conta Supabase, o
  token do CLI, as da Vercel e do GitHub. Se a conta comprometida foi a do mantenedor, o
  alvo limpo nasce sujo — é a mesma conta que cria o projeto novo. Esses continuam
  exigindo rotação à mão. E o projeto estragado, que a §5.2 manda deixar de pé, continua
  com todo o PII, inclusive o posterior ao snapshot, alcançável por essas mesmas
  credenciais de conta e de CLI: **apague-o assim que a evidência estiver preservada e o
  alvo, verificado** — deixá-lo de pé é seguro contra restauração malsucedida, não contra
  quem ainda tem a conta. Antes de apagar, anote o que só existe no painel dele: a
  configuração de auth do item anterior não está em dump nem em migration, e some junto. E,
  se a contagem de `vault.secrets` da §3.3 não foi zero, ou deu erro, a chave-raiz do Vault também só
  existe nele (§7.3, M10) — num incidente de comprometimento, porém, esses segredos são
  para rotacionar, não para levar ao alvo.
- **A janela perdida cresce**, porque o snapshot é mais antigo do que seria se o incidente
  fosse só de dados.

Entre pagar esse preço e aceitar a perda das contas, quem escolhe é o mantenedor — ver
logo abaixo. **Esta combinação nunca foi percorrida**, e é o choque mais agudo do
documento: dois procedimentos corretos que se anulam, conciliados só pela ordem — conter,
restaurar, conter de novo.

#### Quem decide, e o que fica registrado

Restaurar é escolher o que se perde: tudo que entrou entre o snapshot e a restauração
deixa de existir, e isso é gente que se cadastrou ou respondeu quiz e não fez nada de
errado. Essa decisão tem dono, e o nome do dono precisa estar escrito **antes** do
incidente, não durante.

**Quem decide é o mantenedor responsável pelo projeto Supabase de produção.** É ele quem
escolhe o ponto de recuperação — qual `$DATA` — e quem aceita formalmente a perda
posterior a ele. Quando não for a mesma pessoa que digita os comandos, continua não sendo
decisão de quem digita.

**O que fica registrado no `status.md`, no mesmo dia.** Sempre: a classe do incidente
por este contrato — ou as classes, quando for mais de uma —, quem decidiu, e o que ficou
pendente. Quando houve restauração, mais
quatro: a hora em que as escritas pararam (§5.1), o snapshot escolhido, o que se perdeu
entre um e outro, e quem aceitou essa perda.

Hoje o projeto tem um mantenedor só, e a resposta é óbvia. Está escrita assim mesmo,
porque a decisão que define o que se perde não pode depender de ser óbvia para quem
estiver de plantão.

---

## 2. O que o dump carrega, e o que ele deixa para trás

Esta é a seção que mais importa, e a que mais fácil se pula. Um `restore` que termina
com código zero **não prova que o banco voltou**. O incidente que gerou as migrations
`004` e `005` foi exatamente isso: tudo executava, nada reclamava, e o privilégio estava
errado.

O Sportify tem quatro objetos que vivem fora de `public` ou que não são linha de tabela,
e cada um é uma forma silenciosa de a restauração mentir.

### 2.1. O trigger em `auth.users` — a pior das quatro

A migration `002` cria isto:

```sql
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
```

A função está em `public`. **O trigger está em `auth.users`**, que é schema gerenciado
pelo Supabase. Um dump escopado no schema `public` leva a função e deixa o trigger para
trás.

O modo de falha é o pior possível: o banco restaurado sobe, responde, as telas
funcionam, e **cada conta nova nasce sem perfil**. Ninguém percebe até alguém se
cadastrar — e aí o cadastro atravessa, a sessão existe, e `/quiz` quebra por não achar
o perfil. É a mesma classe de erro dos grants: silencioso, e invisível para quem testa
com conta que já existia.

Este mesmo trigger é uma armadilha **durante** a restauração, e não só depois dela —
ver a §5.4.

### 2.2. Os privilégios padrão do schema

A migration `004` termina com:

```sql
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
```

Isso não é privilégio de tabela — é uma regra guardada em `pg_default_acl`, que decide o
que a **próxima** tabela vai nascer concedendo. Se ela não voltar como estava, o banco
restaurado parece correto hoje e recria o bug da `004` na próxima migration que criar
tabela.

E ela **não volta pelo dump**, embora o dump de schema traga `ALTER DEFAULT PRIVILEGES`
(§5.5). O que ele traz é só `GRANT`: medido em 12 de setembro de 2026 no banco local, os
seis comandos do arquivo são todos `GRANT`, e nenhum é o `REVOKE ... FROM anon,
authenticated, service_role` da `004`. É como o `pg_dump` escreve default privilege de
um schema específico — a diferença contra uma ACL vazia, e não contra o que o alvo já
tem. O projeto de produção nasceu com os defaults que a `004` teve de revogar
(`status.md` §4), e **um projeto novo da nuvem nasce com eles abertos** — era inferência até a
Fase H, e hoje é medição (§7.8). Em `public`, para `postgres`, o projeto novo nasce com
`arwdDxtm` para `anon`, `authenticated` e `service_role` no default de **tabela**; produção tem
só o dono, porque a `004` revogou. Nas regras de **sequence** e de **função** os dois coincidem,
e foi por o **Supabase local** diferir deles nessas duas que a primeira passagem gerenciada
reprovou dez linhas no comparador. Carregar `GRANT` por cima não tira nada de nenhuma delas. Por isso o final da `004` roda **antes do schema** (§5.4), que é o que impede as
tabelas carregadas de herdar esses defaults, e de novo depois da carga (§5.5), para tabela
criada fora do dump. A prova é a linha abaixo no retrato do alvo — só o dono dentro dos
colchetes —, não a presença do comando no arquivo.

O estado correto, medido no banco local em 11 de setembro de 2026, é este:

```
6-default-acl|public|postgres|tipo=r|[postgres=arwdDxtm/postgres]
```

A linha **existe** e contém só a entrada do próprio dono. Ela não some e não vem vazia —
o que se procura num retrato é a ausência de `anon`, `authenticated` e `service_role`
dentro dos colchetes, não a ausência da linha.

> **Registrado ao escrever este documento, e ainda não resolvido:** a `004` revogou os
> defaults **de tabelas**. O retrato mostra que os de *sequences* seguem com
> `anon=w,authenticated=w,service_role=w`. Não há sequence nenhuma no schema hoje (as
> PKs são `uuid`), então não há exposição — mas a primeira coluna `identity` ou `serial`
> cria uma que `anon` escreve. É a mesma classe de bug da `004`, esperando.

### 2.3. A extensão PostGIS, e o schema onde ela mora

A `001` instala `postgis with schema extensions`. A v2 depende dela. Um projeto novo do
Supabase já traz o schema `extensions`, mas não a extensão instalada nele.

**Ela volta pelo dump, e o que resta aqui é conferir.** O dump de schema **do banco local**
traz `CREATE EXTENSION IF NOT EXISTS` para `postgis`, `pg_net`, `pg_stat_statements`,
`pgcrypto`, `supabase_vault` e `uuid-ossp` (§7.3, M8). **O dump de schema de produção nunca
foi tirado**, então o que segue é inferência do catálogo lido em 17 de setembro (§7.9): o
`pg_dump` só emite `CREATE EXTENSION` do que está instalado, e `pg_net` não está instalado em
produção — logo ele não vem. Das que vêm, a que um projeto novo da nuvem não tem é o `postgis`;
das outras, o retrato do alvo vazio é quem diz (§6.2). Então não se habilita extensão antes da
carga, como o guia oficial sugere (§7.3, M8).

**E o dono dela não é determinístico — as duas passagens gerenciadas mediram diferente.** Na
Fase H a carga criou o `postgis` com dono `postgres` (§7.8); na Fase I.1, com `supabase_admin`,
que é o de produção (§7.9). Nada no instrumento explica a diferença, e não dá para escolher
qual se terá. Por isso a §6.2 traz uma **exceção fixa** para essa linha, declarada antes de
toda carga de produção: quando o caso for o da I.1 ela sobra como aviso, e quando for o da H
ela é a diferença entre o comparador aprovar e o snapshot ter de ser refeito. O que fica aqui é
a linha da §5.5: o retrato mostra a extensão e o dono dela, e é lá que se confere.

### 2.4. As roles `anon`, `authenticated` e `service_role`

Elas não são criadas por migration nenhuma — vêm do projeto Supabase. Restaurar num
projeto Supabase de verdade resolve; restaurar num Postgres cru, não. **Por isso o
ensaio é num projeto gerenciado**, e não no `supabase start` local.

### 2.5. E o que isso significa para apagar conta

Está registrado aqui porque a exclusão de conta (backlog #4) vai exigir uma migration, e
ela muda a natureza do risco. Hoje, nenhum caminho do produto apaga linha de
`auth.users`. Quando existir, o cascade leva junto `profiles` e todas as
`quiz_submissions` daquela pessoa.

**Uma exclusão acidental em massa só é recuperável se o snapshot incluir `auth.users`.**
Ele inclui — ver a pergunta 1 abaixo: dá para voltar de uma exclusão em massa, desde que
exista dump.

### As três perguntas, respondidas em 12 de setembro de 2026

Elas atravessam o documento inteiro, e ficaram marcadas como sem prova enquanto eram.
Foram medidas contra o Supabase local, com os três dumps da §3 rodados com `--db-url`
apontando para ele. **São perguntas sobre o que o CLI emite, não sobre o ambiente** — por
isso o local responde, e por isso elas não esperaram o ensaio da §7.2.

**1. O `supabase db dump --data-only` carrega `auth.users`? Sim.** O dump declara as
tabelas de quatro schemas — `auth`, `public`, `storage` e `supabase_functions` —, e
`auth.users` está entre elas:

```
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
```

Que não é declaração vazia: no banco medido havia zero usuários, e mesmo assim saiu um
`INSERT INTO "auth"."audit_log_entries"` — linhas de `auth` são emitidas quando existem.

**2. O trigger `on_auth_user_created` sobrevive? Não.** O dump de schema traz as três
funções (`handle_new_user`, `set_updated_at`, `enforce_submission_immutability`) e os dois
triggers de `public` (`profiles_set_updated_at`, `quiz_submissions_immutable`). O trigger
de `auth.users` **não aparece em lugar nenhum do arquivo**. A §2.1 deixa de ser inferência
do schema e passa a ser medição, e o passo da §5.5 que o recria é **obrigatório**, não
precaução.

**3. Uma carga `--data-only` é possível? Sim — e por um motivo que muda a §5.4.** A
primeira linha do dump de dados é:

```sql
SET session_replication_role = replica;
```

Isso desliga os triggers **e a checagem de chave estrangeira** durante a carga inteira (o
`RESET ALL` no fim a religa). As duas bifurcações que este documento descrevia não
acontecem: o trigger não dispara, e a FK não reclama. O que acontece é pior de perceber, e
está na §5.4.

### O que continua sem prova

Só a outra metade, e ela é a que exige a nuvem: **o comportamento de privilégio,
ownership e role na restauração contra o Postgres gerenciado** — §2.4, e a razão pela qual
o ensaio da §7.2 não pode correr no local.

---

## 3. Antes de qualquer migration: o snapshot

Regra: **nenhum `db push` em produção sem um dump imediatamente antes.** Não é cerimônia
— é a diferença entre ter escolha e não ter.

### 3.1. Onde os arquivos podem cair

**Fora da árvore do git, sempre.** O `db dump` exige que você esteja na raiz do repositório,
onde vive o `supabase/config.toml` — então um nome relativo põe o dump exatamente onde ele não
pode estar: ao lado dos `.sql` versionados, a um `git add -A`
de distância de um commit com dados de gente real, num repositório com remote no GitHub.

**E fora de pasta sincronizada, com permissão só sua.** O `db dump -f` cria o arquivo com
`0644`, legível por qualquer usuário da máquina, e no Windows é comum o `$HOME` ter pastas
dentro do OneDrive. A trava do cofre recusa as duas coisas antes do primeiro dump:

```bash
umask 077                              # neste shell: arquivo novo nasce legível só por você
export COFRE="$HOME/sportify-dumps"    # fora do repositório e de pasta sincronizada
scripts/trava.sh cofre
```

Ela recusa `COFRE` vazio ou relativo, `umask` que deixe grupo ou outros lerem, e cofre
dentro de repositório git. Recusa também pasta sincronizada, mas **por nome, e portanto por
heurística**: confere o caminho digitado e o resolvido, procurando OneDrive, Dropbox, Google
Drive, `Meu Drive`/`My Drive`, iCloud, Nextcloud, MEGA e pCloud, além do OneDrive que o
Windows declara no ambiente. Montagem com outro nome passa, e o nome do cofre é
responsabilidade de quem o escolhe.

Depois fecha a pasta. No Linux e no macOS, com `chmod 700`, e recusa arquivo já exposto lá
dentro. No Windows, onde `umask` e `chmod` não chegam ao NTFS, tira a herança da ACL com
`icacls` e deixa só o usuário atual. Nos arquivos que já estavam lá, devolve a ACL herdada,
o que apaga entrada explícita. Por fim, confere arquivo a arquivo e recusa se sobrar outra
entrada. **Medido** em 12 de setembro de 2026, no Git Bash: arquivo criado depois disso
herda só o usuário; uma entrada explícita para `Users` na pasta faz a trava recusar; e a do
arquivo que já estava lá sai. Rode `umask` e a trava de novo a cada janela de terminal nova,
porque o `umask` não passa de uma para outra.

O `.gitignore` também passou a cobrir `dump-*.sql`, `retrato-*.txt`, `excecoes-*.txt`,
`carimbo-*.txt` e `manifesto-*.sha256` — em qualquer profundidade, porque o padrão não tem
barra —, como segunda linha de defesa. Ela
existe para o caso de alguém esquecer o `$COFRE` — não para tornar aceitável escrever ali.

**O que esses arquivos contêm.** O dump de dados traz e-mail, nome, ano de nascimento e
cidade de todo mundo — e traz as linhas de `auth` (§2, pergunta 1, e §7.1): de
`auth.users`, hash de senha e os tokens de recuperação e de confirmação que estiverem
gravados; e, entre outras, `auth.identities`, `auth.sessions` e `auth.refresh_tokens`.
Refresh token é credencial viva — valor opaco conferido contra o banco, e não JWT
(§7.1). O `--role-only` pode trazer hash de senha de role. Trate os três como credencial,
não como backup: fora do repositório, fora de anexo de mensagem, e apagados. O retrato (§6)
não traz dado de usuário, só contagens — mas é o mapa inteiro do modelo de autorização do
banco, e mora no mesmo cofre.

**Quando apagar.** O snapshot da §3.3 existe para a migration que vem logo depois dele. Com a
migration aplicada e verificada pela §4 (passo 4), e o snapshot seguinte tirado e coerente,
o anterior sai — um snapshot por vez no cofre, o mais recente. Depois de uma restauração, o
snapshot usado sai quando a §5.6 disser. Os comandos e as conferências são os da §5.6, com o
`$DATA` do snapshot que sai.

### 3.2. A string de conexão, com a senha fora dela

Ela não vem do CLI. Vem do painel: *Project Settings → Database → Connection string →
URI*, com `[YOUR-PASSWORD]` no lugar da senha. **Apague o `:[YOUR-PASSWORD]` e guarde a URL
assim, sem senha.** A senha vai à parte, e não é exportada:

```bash
read -r  URL_PRODUCAO     # postgresql://postgres.<ref>@<host do pooler>:5432/postgres — sem senha
read -rs SENHA_PRODUCAO   # a senha do banco; não ecoa na tela
```

Senha dentro da URL vai para a lista de processos enquanto cada `psql` e cada
`db dump --db-url` roda, visível para quem tiver acesso à máquina, e ainda exige
percent-encoding quando tem caractere especial. Fora dela, a senha vai no ambiente só do
comando que precisa dela: `PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" ...`. O `psql`
lê `PGPASSWORD`, e a CLI também. **Medido** em 12 de setembro de 2026, com
`db dump --db-url` e URL sem senha: com `PGPASSWORD` errada, o dump falha em `password
authentication failed`. Como a CLI repassa a senha ao container do `pg_dump` não foi
verificado.

As travas do `scripts/trava.sh` conferem a URL como texto, e o libpq a reinterpreta: ele
decodifica percent-encoding no host e nas chaves, e deixa `?host=`, `?user=` e `?password=`
sobrescreverem o que vem antes. Por isso elas não tentam interpretar a URL, e recusam o que
não é necessário: senha, `%`, parâmetros além de `sslmode`, mais de um host e URL sem host.
Comparam os refs em minúsculas, e anulam `PGHOST`, `PGSERVICE` e as outras variáveis que
completariam a conexão por fora da URL. A URL do painel passa por todas essas regras.

### 3.3. Os dumps

```bash
# 1. Confirme o projeto. Este é o passo que evita o acidente irreversível.
npx supabase projects list
#    O ref de produção é fwveqgtatklrgfaeamfx. Qualquer outro, pare.
#
#    E NÃO LINKE. Até a Fase I.2 este passo terminava em
#    `npx supabase link --project-ref fwveqgtatklrgfaeamfx`, e o link fazia as vezes de
#    trava de projeto. Ele escreve em produção: a CLI linkada cria a role
#    `cli_login_postgres` lá — hipótese na §7.3 (M1), confirmada na §7.8 —, e deixa todo
#    comando mediado pela CLI sem --db-url apontado para produção pelo resto do
#    procedimento, que é o quase-acidente da §7.1 e o `S8`. Quem confere o ref é a trava do
#    passo 1b, sobre a própria URL, e os dumps abaixo levam a URL explicitamente. Se algo
#    já linkou, desfaça e confira, como no controle 1 da §7.2. E depois de cada link, confira
#    a validade da role que ele cria — em produção ela existe, com LOGIN e senha, e a validade
#    venceu em 8 de setembro de 2026 (§7.9). Vencida, o Postgres recusa o login por senha;
#    renovada, ela é credencial viva com os privilégios de `postgres`:
#      PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -At \
#        -c "select rolcanlogin, rolvaliduntil from pg_roles where rolname = 'cli_login_postgres'" 

# 1b. A mesma conferência, para a URL que os psql abaixo usam: o ref de produção, e nenhum
#     proibido. Sai com código 1 e PARE, mas um bloco colado inteiro segue para a linha
#     seguinte mesmo assim — rode-a sozinha, e só siga com "origem ok". Ela confere a URL,
#     não o projeto: nenhuma consulta diz o ref de dentro do banco.
PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx

# 2. O retrato de antes, que é contra o que a restauração vai ser comparada (§6). Com a
#    mesma role que vai tirar o de depois (§6.1), e ANTES dos dumps: o passo 5 tira outro
#    depois deles, e os dois cercam o snapshot.
DATA=$(date +%Y%m%d%H%M%S)
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -q -At -f scripts/verifica-banco.sql > "${COFRE:?}/retrato-$DATA-antes.txt"

# 3. Três dumps, porque um só não cobre o que a §2 descreve. Cada um leva a URL explicitamente,
#    porque o passo 1 não linka, e a senha vai em PGPASSWORD, fora do argv (§3.2; §7.3, M1).
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-schema.sql"                 # estrutura de public
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-papeis.sql"  --role-only    # roles e privilégios
#    O de dados sai como o da variante (§7.3, M2), e não em `INSERT` sem exclusões. As duas
#    tabelas de vetor de `storage` pertencem a `supabase_storage_admin`, e `postgres` só tem
#    `select` nelas: medido em 13/09/2026 (§7.4), a carga delas é recusada por privilégio —
#    no `COPY` até com a tabela vazia. Não são restauráveis por este caminho com `-x` ou sem
#    ele, então ficam fora do arquivo, e a perda está escrita na §8.
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-dados.sql" --data-only \
  --use-copy -x "storage.buckets_vectors" -x "storage.vector_indexes"     # linhas de public, auth, storage... (§2)

# 3b. O histórico de migrations, que nenhum dos três leva (§5.5). Comandos do guia oficial
#     da Supabase, carregados no ensaio local (§7.4, §7.5; M6). Sem dado de usuário, mas do
#     mesmo $DATA.
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-historico-schema.sql" --schema supabase_migrations
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-historico-dados.sql"  --schema supabase_migrations --data-only --use-copy

# 4. Segredo no Vault? A chave-raiz não vem em dump nenhum e some com o projeto (§7.3, M10).
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At -c "select count(*) from vault.secrets"
#    Tem de ser 0. Se não for, ou se der erro, o snapshot não basta sozinho: leia a §7.3,
#    M10, antes de apagar ou pausar qualquer projeto.
#
#    E as duas tabelas de vetor que o -x do passo 3 deixa de fora (§8). Tem de ser 0: com
#    linha nelas, este snapshot perde dado sem erro nenhum, e o caminho é o backup do painel.
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At -c "select (select count(*) from storage.buckets_vectors) + (select count(*) from storage.vector_indexes)"

# 5. O retrato de conferência, e ele tem de ser idêntico ao de antes. Se não for, entrou
#    escrita ou DDL durante os dumps: apague os arquivos deste $DATA e repita do passo 2.
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -q -At -f scripts/verifica-banco.sql > "${COFRE:?}/retrato-$DATA-conferencia.txt"
cmp "$COFRE/retrato-$DATA-antes.txt" "$COFRE/retrato-$DATA-conferencia.txt" && echo "snapshot coerente"

# 6. O manifesto, logo depois do cmp: o hash dos cinco dumps e dos dois retratos. É contra
#    ele que as travas do alvo e da carga conferem o que vai ser carregado (§5.3, §5.4). A
#    trava recusa se os retratos diferirem, se faltar dump, se algum dump não tiver sido
#    escrito entre os dois retratos, se a conferência tiver mais de meia hora, e se o
#    manifesto já existir.
scripts/trava.sh manifesto "$COFRE/retrato-$DATA-antes.txt"

echo "$DATA"   # anote: é o sufixo de todos os arquivos deste snapshot
```

Guarde o valor de `$DATA`. Ele não sobrevive a uma janela de terminal nova, e a §5
precisa dele.

**Por que dois retratos.** A restauração vai ter de reproduzir exatamente as contagens do
retrato de antes (§6.3), e o app continua no ar durante os dumps: esta seção é rotina, e
não para as escritas. Um cadastro entre o retrato e o dump de dados faria a restauração,
fiel ao dump, ser recusada por contagem, sem defeito nenhum. Retratos idênticos antes e
depois dos dumps querem dizer que nenhuma contagem e nenhuma estrutura mudou no intervalo.
Não provam que não houve escrita: um cadastro seguido de uma exclusão passaria, e o dump de
dados pode ter pegado o estado do meio. Esse caso sobra como recusa falsa, nunca como
aprovação falsa. Os cinco `db dump` e o retrato não saem do mesmo snapshot do Postgres, e
esta conferência reduz esse risco sem eliminá-lo. Ela compara também `0-servidor`: se o
pooler responder por outro endereço entre as duas conexões, os retratos nunca vão coincidir.
**Medido contra produção**, em 16 e 17 de setembro de 2026, pelo session pooler (§7.8, §7.9):
dois retratos seguidos saíram com o mesmo `servidor`, e idênticos no `cmp`. Num projeto de
ensaio isso não foi medido, e no local o `cmp` só foi exercitado por conexão direta (§7.4). O
que continua sem medição é se o servidor muda num reinício ou numa troca de instância — e aí a
recusa é falsa, nunca aprovação falsa (§6.1).

**Por que o manifesto.** Os dois retratos provam que o banco não mudou durante os dumps; não
dizem nada sobre os arquivos depois. O único elo entre os cinco era o `$DATA` do nome, e um
dump de outro snapshot copiado com o nome certo passava por qualquer conferência de nome
(`S4`, §5.3). O manifesto amarra o conteúdo: é o `sha256` dos cinco e dos dois retratos —
o de antes é a base de toda comparação da §6 —, escrito no instante em que os retratos
saíram idênticos. **O que ele prova** é que os arquivos não mudaram desde então — não que
vieram de um instante só, que continua sendo o que os retratos cercam, com os limites do
parágrafo acima. E ele só vale escrito aqui. Gerado depois, ele congelaria o que estivesse
no cofre naquela hora, e por isso a trava confere o tempo: todo dump modificado entre o
retrato de antes e o de conferência, e a conferência com menos de meia hora. Isso pega o
engano de gerar o manifesto de um snapshot antigo; não pega quem ajusta a data dos arquivos
à mão.

---

## 4. O caminho normal: migration de correção

Para o problema de schema, privilégio, política ou trigger — que é a maioria.

1. **Escreva a correção como migration nova.** Nunca edite a migration já aplicada: ela
   já rodou na nuvem, e mudar o arquivo só faz o repositório discordar do banco.
2. **Faça-a descritiva, não incremental.** A `004` é o modelo: `revoke` antes de
   `grant`, para que o estado final seja o que está escrito no arquivo, e não o que o
   ambiente tenha decidido entregar de brinde.
3. **Teste no local primeiro** (`npm run db:reset`), sabendo o que o local não prova —
   §2.4 e o comentário da própria `004`.
4. **`db push`**, e rode a verificação da §6 contra a nuvem.

### Reversibilidade do que já está aplicado

| Migration | Reverter significa | Cuidado |
| --- | --- | --- |
| `001` — `cities` + PostGIS | **Derruba em silêncio a FK de `profiles.city_id`.** O comando e o preço estão logo abaixo, em "Reverter a `001`, a `002` ou a `003`" — não cole daqui | A FK nasce na `002`: reaplicar a `001` não a devolve |
| `002` — `profiles` + trigger | **Apaga todo perfil.** O comando e o preço estão logo abaixo, em "Reverter a `001`, a `002` ou a `003`" — não cole daqui | O `cascade` engana, e a subseção diz como |
| `003` — `quiz_submissions` | **Apaga todo o histórico de quiz.** O comando e o preço estão logo abaixo, em "Reverter a `001`, a `002` ou a `003`" — não cole daqui | O histórico é imutável por desenho, e não tem outra cópia |
| `004` — grants explícitos | **Não reverta.** Corrija para a frente | Desfazê-la reabre escrita anônima na nuvem — é recriar o incidente de propósito |
| `005` — `update` por coluna | **Não reverta.** Corrija para a frente | Desfazê-la devolve `update` na tabela inteira, e qualquer sessão válida passa a reescrever `created_at` e `avatar_path` pelo PostgREST |

Nenhuma linha traz comando **de propósito**: nesta tabela, a coluna do meio é o que se
digita, e nem as reversões que apagam dado ou estrutura de que outra tabela depende nem as
duas que alargam privilégio devem ser fáceis de colar. Com o aviso numa coluna à direita do comando, a ordem de leitura
era a errada: primeiro o que se cola, depois o que ele custa.

**A `006` será aditiva** (`sports` + seed), e por isso a mais fácil da lista: revertê-la
é `drop table public.sports`, sem perda — o catálogo de verdade vive no repositório, em
`src/features/sports/catalog/`. A tabela é cópia, não fonte.

#### As três da comunidade (`010`, `011`, `012`)

Escritas em 20 de setembro de 2026, e nesta tabela **antes** de subirem, que é a ordem
certa: quem lê isto durante um incidente não deveria estar descobrindo o preço na hora.
Mesma regra das outras — a coluna do meio é o que se digita, e nenhuma linha traz comando.

| Migration | Reverter significa | Cuidado |
| --- | --- | --- |
| `010` — `groups`, `group_members`, RLS | **Apaga todo grupo e toda participação.** É dado que só o usuário produziu, e não há outra cópia | `group_members` cai por `cascade` com `groups`; as três funções e o trigger ficam para trás e saem à mão, como na `002` |
| `011` — `public_profiles` | **Sem perda de dado** — são uma view e uma função. Mas a lista de membros para de resolver nomes, e a tela quebra em vez de degradar | É a única reversão barata das três. Se o app não for revertido junto, `membrosDoGrupo` passa a lançar |
| `012` — colunas de encontro em `groups` | **Apaga descrição, contato e horário de todo grupo.** `drop column` não pede confirmação e não volta | Os grupos sobrevivem; só param de dizer quando treinam. É a perda mais fácil de não notar, porque nada quebra |

⚠️ **A `010` muda o que já existe, e não só acrescenta.** `groups.created_by` referencia
`profiles` sem `on delete`, portanto restrito: **a partir dela, apagar em produção a conta
de alguém que criou um grupo falha**, com erro de chave estrangeira. Não há caminho de
exclusão de conta no app, mas o do painel passa a esbarrar nisso — e o sintoma é um erro
do Postgres no meio de uma operação de suporte, não uma mensagem que explique.

Foi decisão, não descuido: `cascade` levaria junto o grupo dos outros membros, e
`set null` mentiria sobre a autoria. Quando existir exclusão de conta, ela é que decide —
provavelmente transferindo o papel de admin antes de apagar.

#### O esporte ativo (`013`)

Escrita em 22 de setembro de 2026, e nesta tabela antes de subir, pela mesma razão das três
da comunidade.

| Migration | Reverter significa | Cuidado |
| --- | --- | --- |
| `013` — `profiles.active_sport_slug` e o trigger em `quiz_submissions` | **Apaga o esporte ativo de toda conta.** Os escolhidos não voltam; os que vieram de resultado dá para recalcular do último `results` de cada conta, como o backfill da própria `013` faz | O trigger e a função `reset_active_sport_on_submission` saem antes da coluna, à mão: sem isso, o próximo envio de quiz falha ao escrever numa coluna que não existe. Até a home existir, nenhuma tela lê a coluna, e a reversão não quebra o app |

#### Reverter a `001`, a `002` ou a `003`

> **Pare antes de copiar.** A `002` e a `003` apagam linhas de gente real, e nenhuma delas
> volta sem restaurar um snapshot — a §5, com tudo o que ela custa. Numa migration ruim, o
> caminho é a correção para a frente (passo 1 acima); estes comandos são para o caso raro em
> que a tabela inteira tem de sair. Tire o snapshot da §3.3 antes, sempre. Estes comandos não
> têm trava própria: rode-os pelo `psql` da §3.2, encadeados na trava da origem, que confere
> o ref na URL:
>
> ```bash
> PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
> PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 --single-transaction -c "<os comandos>"
> ```

**A `001` leva a FK de `profiles.city_id` junto, sem avisar.** O `cascade` não é opcional:
sem ele o comando falha, porque `profiles.city_id` referencia `cities`. Com ele, a FK cai, e
`profiles` fica com `city_id` que não aponta para nada garantido. A FK nasce na `002`, então
reaplicar a `001` devolve a tabela e não devolve a FK. E PostGIS a v2 vai querer — não a
derrube junto.

```sql
drop table public.cities cascade;
```

**A `002` apaga todo perfil, e o `cascade` engana.** Ele não leva `quiz_submissions` junto —
derruba a FK dela para `profiles` e deixa a tabela de pé, com `user_id` apontando para nada.
As contas em `auth.users` sobrevivem sem perfil, e as duas funções não caem com a tabela:
têm de ser derrubadas à mão. Medido em 11 de setembro de 2026, no banco local.

```sql
drop trigger on_auth_user_created on auth.users;
drop table public.profiles cascade;
drop function public.handle_new_user, public.set_updated_at;
```

**A `003` apaga todo o histórico de quiz**, que é imutável por desenho. A função fica para
trás, e sai à parte.

```sql
drop table public.quiz_submissions;
drop function public.enforce_submission_immutability;
```

---

## 5. O último recurso: restaurar o snapshot

**Esta seção é a resposta da linha 3 do contrato da §1**, e só dela: perda ampla, alvo
limpo, projeto novo. Não é a resposta da linha 1 — essa é a §4, e nela dados não sumiram.
Não é a da linha 2, que mantém o `auth` atual como fonte de identidade e cujo
procedimento ainda não está escrito. E ela é **proibida** na linha 4, onde restaurar
`auth` desfaz a contenção em vez de recuperar coisa alguma — salvo quando o mesmo
incidente for também de perda de dados, caso que a §1 trata à parte e cobra caro. Classifique o incidente pelo
contrato antes de digitar o primeiro comando.

Leia a seção inteira antes desse primeiro comando: cada subseção aqui é uma armadilha que
o `restore` não avisa.

### 5.1. Pare as escritas, e anote a hora

Enquanto o banco aceitar escrita, gente continua se cadastrando e respondendo quiz — e tudo
que entrar entre o snapshot e a restauração morre na restauração, sem erro e sem log que
diga quanto. **A hora em que as escritas pararam é o que define o que se perdeu**, e ela vai
para o `status.md` depois.

**Derrubar a Vercel não para escrita.** O PostgREST e o GoTrue do projeto continuam públicos
com a chave `anon`, e uma aba do app que já estava aberta tem sessão e fala direto com eles.
E não existe desligar o GoTrue num projeto hospedado: os controles do Auth no painel são
cadastro, confirmação, login anônimo e vínculo manual. O que fecha o banco por baixo dos dois
é a remediação que a Supabase documenta para janela de manutenção — e ela fecha **menos** do
que parece. Medido no Supabase local em 16 de setembro de 2026 (§7.6):

| Caminho | Com o banco em `default_transaction_read_only = true` |
| --- | --- |
| GoTrue: cadastro, login, **renovação de sessão**, logout, API de admin | **Fecha.** Responde 500 |
| Conexão nova ao Postgres (`psql`, dump, retrato) | Lê; escrita é recusada. Os dumps e o retrato funcionam |
| **PostgREST, com JWT já emitido** | **Não fecha.** `PATCH` em `profiles` (204) continuou gravando com as conexões derrubadas e com o PostgREST reiniciado; `INSERT` em `quiz_submissions` (201), com as conexões derrubadas. Um `psql` que abre a transação com `BEGIN ... READ WRITE` explícito grava do mesmo jeito, e é a explicação mais provável; o código do PostgREST não foi lido |
| O `authenticator`, que é quem o PostgREST usa | **Intocável pelo banco:** `ALTER ROLE authenticator` é recusado para `postgres` (`reserved role`, do `supautils`) |

Então o que para as escritas é a **soma**, e no gerenciado ela tem uma peça a mais que o
local não tinha: **a Data API desligada no painel**, que é o que fecha o PostgREST — medido em
16 e 17 de setembro de 2026 (§7.8, §7.9), o `PATCH` passou a responder 503. Com ela, a janela
que o local mediu vai a zero para o app. Sem ela, a janela é o `JWT expiry`: com a renovação
recusada, cada JWT já emitido morre no `exp`, e o PostgREST para de aceitar escrita no máximo
um deles depois do `ALTER` — o do painel, *Authentication → Sessions*; o `config.toml` deste
projeto traz 3600, uma hora. `anon` não escreve em nada desde a `004`, então fora dessa janela
não sobra caminho do app.

**E o `ALTER` sozinho não alcança quem já está conectado.** O GoTrue gerenciado segura a
conexão dele, e um backend aberto antes do `ALTER` continua gravável — nas duas passagens
gerenciadas o comportamento logo depois do `ALTER` foi diferente, 200 numa e 500 na outra
(§7.8, §7.9). Derrubar as conexões é o terceiro pedaço da soma, e está no passo 4.

**A ordem, e cada passo com o seu porquê:**

1. **Num incidente de comprometimento, conter antes.** Banir e revogar pela API do GoTrue
   (§1, linha 4) **escreve no banco**, e com ele fechado a API responde 500 — medido. Faça a
   contenção antes do passo 4. Se o banco já estiver fechado, pelo `psql`, numa transação
   que se declara gravável — tudo num `-c` só, para que nada fique gravável depois do
   `COMMIT` (medido em 16 de setembro de 2026: a transação grava, e o comando seguinte na
   mesma sessão é recusado). Revogar é apagar as linhas; banir é o `banned_until`:

   ```bash
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -c "
     BEGIN READ WRITE;
     UPDATE auth.users SET banned_until = 'infinity' WHERE id = '<uuid>';
     DELETE FROM auth.refresh_tokens WHERE user_id = '<uuid>';
     DELETE FROM auth.sessions WHERE user_id = '<uuid>';
     COMMIT;"
   ```

   O `delete` pelo `psql` foi medido; o `banned_until` escrito direto no banco não foi — o
   banimento medido na §7.1 foi pela API. Confira depois, pela API, que a conta recusa
   entrar.
2. **Tire o app do ar na Vercel, e desligue a Data API no painel.** Despublicar o deploy ou
   pôr o projeto em manutenção não fecha nada sozinho — só para de emitir sessão nova para
   quem chega. Quem fecha o PostgREST é a Data API desligada, em *Settings → API*, e nada
   mais: com ela ligada, o `PATCH` continuou gravando com o banco em read-only e as conexões
   derrubadas (§7.6, §7.8). O painel é o único caminho — este documento não tem comando de CLI
   para isso —, e **o tempo entre o clique e o efeito não foi medido** (§7.9). Ela volta no
   fim, em "Quando abrir de novo"; numa restauração pela §5 ela não volta neste projeto, que
   fica fechado até ser apagado (§5.6). **A Vercel e o painel não foram exercitados juntos**:
   o ensaio da §7.9 correu num projeto que não tinha app apontado para ele.
3. **Confira que nenhuma role do app tem configuração própria.** Configuração de role passa
   por cima da de banco: um `authenticator` ou `supabase_auth_admin` com
   `default_transaction_read_only` próprio continuaria gravando, e a janela do passo 6 deixaria
   de ter fim. A consulta tem de sair vazia, e a segunda linha registra a configuração de banco
   que já existia — a volta a apaga, então ela vai para o `status.md` antes:

   ```bash
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At \
     -c "select r.rolname from pg_db_role_setting s join pg_roles r on r.oid = s.setrole where array_to_string(s.setconfig, ',') like '%default_transaction_read_only%' and r.rolname in ('authenticator', 'supabase_auth_admin', 'supabase_storage_admin', 'anon', 'authenticated', 'service_role', 'postgres')" \
     -c "select array_to_string(setconfig, ',') from pg_db_role_setting where setrole = 0 and setdatabase = (select oid from pg_database where datname = 'postgres')"
   ```

   No local, a primeira saiu vazia (a única role com configuração própria é
   `supabase_read_only_user`, que é `on` de propósito), e a segunda trouxe só as duas
   `app.settings`. **No gerenciado, o mesmo** — e em produção também, medido em 16 de setembro
   de 2026 (§7.8): primeira vazia, segunda com `app.settings.jwt_exp=3600`. Se a primeira não
   sair vazia, o fechamento não fecha aquela role: pare, e anote. **Parar aqui deixa o passo 2
   feito** — Vercel fora e Data API desligada —, e o banco ainda gravável: religue as duas, ou
   escreva no `status.md` que o projeto ficou assim, e por quê.
4. **Feche o banco, anote a hora, e derrube as conexões.**

   ```bash
   PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 \
     -c "ALTER DATABASE postgres SET default_transaction_read_only = true" &&
   date -u +%Y-%m-%dT%H:%M:%SZ
   ```

   **Derrubar é passo, não precaução.** A configuração de banco só vale para conexão nova, e
   no gerenciado o GoTrue segura a dele: nas duas passagens medidas o comportamento logo
   depois do `ALTER` foi diferente — 200 em login e renovação na Fase H, 500 na I.1, porque
   ali o backend do GoTrue tinha nascido um segundo antes do `ALTER` terminar (§7.8, §7.9).
   Os dois existem, e não dá para escolher qual se terá.

   **A trava vem na frente, e as duas linhas vão encadeadas.** Este é o comando mais
   disruptivo da seção — tira o app inteiro do banco de uma vez —, e um bloco colado não para
   num comando que falhou: sem o `&&`, uma trava fechada não impediria nada.

   ```bash
   date -u +%Y-%m-%dT%H:%M:%SZ   # a hora que define o que se perdeu (passo 6); vem antes,
                                 # porque a última linha do bloco sai com erro de propósito
   PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At -c "
     select usename || ' ' || backend_start || ' ' || pg_terminate_backend(pid)
       from pg_stat_activity
      where datname = current_database()
        and backend_type = 'client backend'
        and usename is distinct from 'supabase_admin'
        and pid <> pg_backend_pid()
      order by backend_start" &&
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -At \
     -c "select pg_terminate_backend(pg_backend_pid())"
   ```

   No projeto de ensaio saíram seis na primeira consulta (§7.9): dois `authenticator`, dois do
   Supavisor (`pgbouncer`), `supabase_auth_admin` e `supabase_storage_admin`. **As de
   `supabase_admin` ficam de fora** — é o `postgres_exporter` da plataforma, e `postgres` não
   consegue derrubá-las; o que elas fazem com o banco fechado segue não medido.

   **A segunda linha não é zelo, e é ela que o pooler exige.** Pelo session pooler o backend
   não morre quando o `psql` sai: ele volta para o pool, e o Supavisor em modo session o
   devolve à conexão seguinte. **Medido na Fase H** (§7.8): logo depois do `ALTER`, quatro
   conexões novas responderam `off`, todas com o mesmo `backend_start`, anterior ao `ALTER`;
   só depois de derrubar o próprio backend uma conexão respondeu `on`. Esse último `psql` sai
   com erro de conexão perdida, e **é o esperado** — o comando mata quem o executa.

5. **Confira, e confira pelo que prova.** São cinco conferências, e nenhuma delas é a
   conexão que executou o `ALTER`, que não muda sozinha.

   **A primeira é o `psql`, e ela só vale com o `backend_start` junto.** Pelo pooler, uma
   conexão nova pode cair num backend aberto **antes** do `ALTER` e responder `off` — medido
   (§7.8). O valor tem de ser `on` num backend posterior à hora do passo 4:

   ```bash
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -At -c "
     select current_setting('default_transaction_read_only') || ' desde '
            || (select backend_start from pg_stat_activity where pid = pg_backend_pid())"
   # on, com backend_start depois da hora do ALTER
   ```

   Se sair `off`, ou `on` num backend anterior ao `ALTER`, é o pooler devolvendo um backend que
   sobreviveu: repita a **terceira** linha do passo 4 — a que derruba a própria conexão — e
   confira de novo. Só depois de duas voltas dessas é que a resposta diz alguma coisa sobre o
   banco.

   **As outras quatro são pelo serviço, porque é ele que prova que fechou** — e não pelo
   cadastro público, que no gerenciado recusa `.invalid` com **400** antes de tocar o banco
   (§7.8): 400 não é 200, e não é prova de nada. Três têm de responder **500** — a API de
   admin, o login e a renovação —, e o `PATCH` do PostgREST, **503**, que é a Data API
   desligada do passo 2.

   **Prepare a conta de teste antes do passo 4, com o banco ainda aberto.** Três das quatro
   precisam de credenciais que não se obtêm com o banco fechado. Use uma conta **descartável**,
   criada para isto, e nunca a de um usuário real: a senha e o refresh token dele iriam para o
   argv e para o histórico do shell, e refresh token restaurado volta a valer depois de uma
   restauração (§5.2). O `PATCH` da quarta conferência **grava**, e o que ele grava é o perfil
   dessa conta.

   As três primeiras linhas abaixo vão **uma a uma**, e não coladas com o resto: `read` lê da
   entrada, e num bloco colado ele consumiria a linha seguinte do próprio bloco como valor —
   em silêncio, no caso do `-s`. O `set +o history` é do `bash`; em `zsh`, a linha equivalente
   é `unsetopt appendhistory`, e sem uma das duas as chaves vão para o histórico.

   ```bash
   set +o history                   # nesta janela, nada daqui vai para o histórico do shell
   read -rs SERVICE_ROLE_PRODUCAO   # painel: Project Settings → API → chave service_role
   read -r  ANON_PRODUCAO           # a chave pública, a mesma do NEXT_PUBLIC_SUPABASE_ANON_KEY

   U="https://fwveqgtatklrgfaeamfx.supabase.co"
   EMAIL_TESTE="fechamento-$(date -u +%Y%m%d%H%M%S)@ensaio.invalid"
   SENHA_TESTE=$(openssl rand -base64 24)
   ```

   A `service_role` ignora a RLS e cria conta já confirmada: é a credencial mais forte do
   projeto. **Ela não vai no argv**, pela mesma razão que a senha do banco vai em `PGPASSWORD`
   (§3.2) — argv é legível em `ps` por quem tiver a máquina. Vai pelo `stdin`, num `-K -`:

   A chave vai pelo `stdin` num `printf`, e **não** num heredoc: o bloco está indentado, e um
   terminador de heredoc com espaço à esquerda não termina nada — o shell engoliria as linhas
   seguintes e ficaria esperando.

   ```bash
   # A conta de teste, e a sessão dela. Ainda com o banco aberto.
   printf 'header = "apikey: %s"\nheader = "Authorization: Bearer %s"\n' \
     "$SERVICE_ROLE_PRODUCAO" "$SERVICE_ROLE_PRODUCAO" |
   curl -s -o /dev/null -w '%{http_code}\n' -X POST "$U/auth/v1/admin/users" \
     -H 'Content-Type: application/json' \
     -d "{\"email\":\"$EMAIL_TESTE\",\"password\":\"$SENHA_TESTE\",\"email_confirm\":true}" \
     -K -
   # 200. O trigger da 002 cria o perfil junto.

   SESSAO=$(curl -s -X POST "$U/auth/v1/token?grant_type=password" \
     -H "apikey: $ANON_PRODUCAO" -H 'Content-Type: application/json' \
     -d "{\"email\":\"$EMAIL_TESTE\",\"password\":\"$SENHA_TESTE\"}")
   JWT_TESTE=$(printf '%s' "$SESSAO" | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).access_token ?? ""')
   RT_TESTE=$(printf '%s' "$SESSAO" | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).refresh_token ?? ""')
   UUID_TESTE=$(printf '%s' "$SESSAO" | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).user?.id ?? ""')
   [ -n "$JWT_TESTE" ] && [ -n "$RT_TESTE" ] && [ -n "$UUID_TESTE" ] &&
     echo "conta de teste pronta" || { printf '%s\n' "$SESSAO"; echo "PARE: a conta de teste não saiu"; }
   unset SESSAO
   ```

   **O portão da última linha não é zelo.** A API de admin aceita o domínio `.invalid` — medido
   (§7.8) —, mas **o login com um endereço `.invalid` no gerenciado não foi medido**: no local
   ele funciona (§7.5), e o cadastro público da nuvem recusa o domínio com 400. Se o
   `/token?grant_type=password` também recusar, os três `node -pe` saem vazios e as
   conferências 2, 3 e 4 ficariam sem como ser feitas — e o portão pega isso **com o banco
   ainda aberto**, que é onde ainda dá para consertar. Se pegar, use um endereço de um domínio
   que o projeto aceite, sabendo que aí um e-mail pode sair.

   Agora, **depois** do passo 4, as quatro:

   ```bash
   # 1. API de admin, criar outra conta. 500.
   printf 'header = "apikey: %s"\nheader = "Authorization: Bearer %s"\n' \
     "$SERVICE_ROLE_PRODUCAO" "$SERVICE_ROLE_PRODUCAO" |
   curl -s -o /dev/null -w '%{http_code}\n' -X POST "$U/auth/v1/admin/users" \
     -H 'Content-Type: application/json' \
     -d "{\"email\":\"fechado-$(date -u +%H%M%S)@ensaio.invalid\",\"password\":\"$(openssl rand -base64 24)\",\"email_confirm\":true}" \
     -K -

   # 2. Login da conta de teste, e 3. renovação da sessão dela. 500 nas duas.
   curl -s -o /dev/null -w '%{http_code}\n' -X POST "$U/auth/v1/token?grant_type=password" \
     -H "apikey: $ANON_PRODUCAO" -H 'Content-Type: application/json' \
     -d "{\"email\":\"$EMAIL_TESTE\",\"password\":\"$SENHA_TESTE\"}"
   curl -s -o /dev/null -w '%{http_code}\n' -X POST "$U/auth/v1/token?grant_type=refresh_token" \
     -H "apikey: $ANON_PRODUCAO" -H 'Content-Type: application/json' \
     -d "{\"refresh_token\":\"$RT_TESTE\"}"

   # 4. PostgREST, no perfil da própria conta de teste. 503.
   curl -s -o /dev/null -w '%{http_code}\n' -X PATCH "$U/rest/v1/profiles?id=eq.$UUID_TESTE" \
     -H "apikey: $ANON_PRODUCAO" -H "Authorization: Bearer $JWT_TESTE" \
     -H 'Content-Type: application/json' -H 'Prefer: return=minimal' \
     -d '{"display_name":"fechamento"}'
   ```

   O domínio `.invalid` é reservado, e nenhum e-mail chega a ninguém.

   **Qualquer 200 aqui quer dizer que o fechamento não fechou.** Pare, anote, e apague o que
   entrou — a conta que a conferência 1 criou. Com o banco fechado o `DELETE` precisa de uma
   transação que se declare gravável, como no passo 1, e a saída do `delete` tem de ser **1**:

   ```bash
   PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At -c "
     BEGIN READ WRITE;
     DELETE FROM auth.users WHERE email LIKE 'fechado-%@ensaio.invalid' RETURNING 1;
     COMMIT;"
   ```

   O `profiles` dela sai junto, por cascade (§2.5). **Filtre pelo endereço, nunca por um
   `<uuid>` digitado na hora** — é o `DELETE` mais destrutivo deste documento, e ele está aqui
   escrito inteiro justamente para ninguém improvisá-lo às três da manhã.

   **Parar aqui deixa o projeto meio fechado:** Vercel fora, Data API desligada, e o banco no
   estado em que a conferência o pegou. Religue as duas, ou escreva no `status.md` que ele
   ficou assim, e por quê.

   **E apague a conta de teste assim que as quatro conferências terminarem.** Ela tem sessão
   viva, e o refresh token dela **sobrevive a uma restauração**: as linhas de `auth.sessions` e
   `auth.refresh_tokens` voltam na carga (§5.2), e um token restaurado foi trocado por sessão,
   com 200, na §7.4. **No caminho da §5 ela sai agora, antes do dump da §3.3** — deixada para
   depois, ela entra no snapshot e viaja para o projeto novo, e a volta desta seção nunca
   acontece nesse caminho (§5.6: o projeto velho fica fechado até ser apagado). Só se a
   restauração for abandonada é que ela fica, porque serve à conferência da volta, e sai lá.

   ```bash
   PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
   PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At -c "
     BEGIN READ WRITE;
     DELETE FROM auth.users WHERE email = '${EMAIL_TESTE:?}' RETURNING 1;
     COMMIT;"
   unset SERVICE_ROLE_PRODUCAO ANON_PRODUCAO SENHA_TESTE JWT_TESTE RT_TESTE EMAIL_TESTE UUID_TESTE
   set -o history
   ```

   O `RETURNING` tem de imprimir **1**, e o `profiles` sai junto, por cascade (§2.5). Com o
   banco fechado o `DELETE` precisa da transação gravável, como no passo 1.

   **E a primeira chamada depois de derrubar pode falhar por conta própria**, sem dizer nada
   sobre o banco: na volta, a API de admin respondeu 500 uma vez e 200 segundos depois (§7.9).
   Aqui, na ida, isso não confunde — 500 é o que se espera. Na volta, repita antes de concluir.
   **O projeto só é "fechado" com as três coisas feitas e conferidas:** Data API desligada,
   `ALTER` e conexões derrubadas. Faltando uma, quem tem senha ou refresh token de uma conta
   continua obtendo sessão, e o PostgREST continua gravando.
6. **Anote as três horas no `status.md`:** a do desligamento da Data API (passo 2), a do
   `ALTER` (passo 4) e a do derrubar conferido pelo passo 5. **A que define o que se perdeu é
   a última**, e não a do `ALTER`: até derrubar, o GoTrue de uma conexão aberta antes ainda
   emitia sessão e gravava em `auth.sessions` — medido na Fase H, onde login e renovação
   responderam 200 depois do `ALTER` (§7.8).

   **Se a Data API não foi desligada**, some a isso a janela do `JWT expiry` contada do
   `ALTER`: cada token já emitido morre no `exp`, e até lá escrita pelo PostgREST com sessão já
   aberta continuou possível (§7.6). E se o `JWT expiry` do painel foi reduzido há menos tempo
   que o valor antigo, a janela é a do valor antigo, porque os tokens já emitidos levam o `exp`
   de quando saíram.

   **Daí em diante o estado está parado para o app — e só para o app:** num incidente em que a
   senha do banco ou o `service_role` vazaram, não está parado para ninguém que os tenha (ver
   abaixo), e a anotação diz isso. O dump do estado atual, quando o incidente pedir um, é mais
   fiel tirado depois da última dessas horas.

**Não é trava de segurança.** Qualquer sessão desliga o read-only para si mesma, como o passo
1 faz: quem tiver a senha do banco ou o `service_role` passa por cima. O que ele para é o
app. Contra quem tem credencial, quem responde é a linha 4 da §1.

**Quando abrir de novo, e como.** Numa restauração pela §5, **não abra**: o app vai para o
projeto novo, e o velho fica fechado até ser apagado (§5.6), o que também é o que se quer num
comprometimento. Abra só se a restauração for abandonada e o app ficar neste projeto —
incidente reclassificado para a linha 1, ou a linha 2 quando o procedimento dela existir.

**A volta tem os mesmos três passos da ida, na ordem inversa, e o do meio é o que se esquece.**
Primeiro o `RESET`, e não do jeito ingênuo: numa conexão nova, **o próprio `ALTER` de volta é
recusado** (`cannot execute ALTER DATABASE in a read-only transaction`, medido). Ele vai numa
transação que se declara gravável, num `-c` só:

```bash
PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 \
  -c "BEGIN READ WRITE; ALTER DATABASE postgres RESET default_transaction_read_only; COMMIT;"
```

**Depois derrube as conexões de novo — com as mesmas três linhas do passo 4, trava inclusa —,
e só então confira.**
É o passo que o local não pedia: lá o GoTrue voltou a aceitar cadastro sem reciclar conexão,
porque não guardava nenhuma. No gerenciado ele guarda, e **a conexão aberta durante o
fechamento continua fechada depois**: medido em 17 de setembro de 2026 (§7.9), depois do
`RESET` e sem derrubar, o `show` respondeu `on` no backend antigo e a API de admin, o login e a
renovação responderam 500. Sem derrubar, o app voltaria sem login. Na passagem medida saíram
três backends: os dois do Supavisor e o `supabase_auth_admin`.

A conferência é a do passo 5, com os valores invertidos — `off` num backend novo, e 200 em
login e renovação —, **e ela se repete**: a primeira chamada depois de derrubar pode falhar por
conta própria, e a API de admin respondeu 500 antes de responder 200, segundos depois. Só
concluir que não abriu depois da segunda.

**Por último, religue a Data API no painel**, e confira o `PATCH`: ele tem de sair de 503 para
**204** (medido). Enquanto ela estiver desligada, o login volta e o PostgREST não, e o app fica
de pé sem conseguir gravar. Só depois disso a Vercel volta.

**E apague a conta de teste do passo 5**, com o banco já aberto — ela tem sessão viva, e o
refresh token dela sobrevive a uma restauração (§5.2). O `RETURNING` tem de imprimir 1, e as
credenciais saem do shell junto:

```bash
PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At \
  -c "DELETE FROM auth.users WHERE email = '${EMAIL_TESTE:?}' RETURNING 1"
unset SERVICE_ROLE_PRODUCAO ANON_PRODUCAO SENHA_TESTE JWT_TESTE RT_TESTE EMAIL_TESTE UUID_TESTE
set -o history
```

O `RESET` tira só esta configuração; se o passo 3 registrou um `default_transaction_read_only`
de banco que já existia antes do incidente, ele volta à mão, com o valor anotado.

**Se o procedimento abortar no meio, o banco continua fechado** — o `ALTER` é persistente, e
não volta sozinho, e a Data API desligada também não se religa sozinha. Um banco de produção
em read-only que ninguém anotou é um incidente novo: se ele ficar fechado, isso vai escrito no
`status.md` com o motivo.

### 5.2. Restaure num projeto novo, não por cima do estragado

Esta é a decisão mais importante da seção, e é contraintuitiva.

O `supabase db dump` emite `create table`, não `drop table if exists`. Restaurar por
cima de um banco que já tem as tabelas **falha em todas as linhas** — `42P07 relation
already exists` no schema, `23505 duplicate key` nos dados — e deixa exatamente o que
estava lá. O alvo de uma restauração precisa estar **vazio**.

Então o caminho é:

1. Crie um projeto Supabase novo — **pelo painel, ou deixando a CLI pedir a senha**. O
   `supabase projects create` aceita `--db-password` no argv, e foi assim nos ensaios (§7.8,
   §7.9), com senha descartável e dados sintéticos. Numa restauração de verdade a senha do
   banco novo não vai para a lista de processos nem para o histórico do shell — é a regra da
   §3.2, e vale para o projeto que vai receber `auth.users` inteiro.
2. Restaure nele.
3. Verifique (§6).
4. **Só então** reaponte o app: troque `NEXT_PUBLIC_SUPABASE_URL` e
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` na Vercel e redeploy.

O projeto estragado fica de pé, intocado, enquanto isso. Se a restauração correr mal,
não se perdeu nada: ele ainda está lá. É a diferença entre ter uma segunda tentativa e
não ter. **Isso protege contra restauração malsucedida, não contra quem ainda tem a
conta:** num incidente de comprometimento, a §1 manda apagá-lo depois que o alvo estiver
verificado e a evidência, preservada — e anotar antes o que só existe no painel dele.

> **Preço a saber antes:** o projeto novo tem URL e chaves novas, e **o JWT de acesso de todo
> mundo morre** com a chave de assinatura nova — a tela vai pedir para entrar de novo. **A
> sessão, não necessariamente:** as linhas de `auth.sessions` e `auth.refresh_tokens` voltam na
> carga, e o refresh token **não é JWT** — é valor opaco, conferido contra o banco (§7.1).
> Depois do reaponte, quem ainda tiver um deles volta a trocá-lo por sessão sem digitar senha,
> medido na §7.4. É o que a §1 já registra, e é a razão de a linha 4 do contrato valer aqui
> inteira. E o dump de dados carrega `auth.users`
> (§2, pergunta 1), então a carga tenta levar `auth` junto. E a linha 4 do contrato da
> §1 vale aqui inteira — num incidente de comprometimento, `auth` não se restaura
> **para conter**, nem por este caminho nem pelo backup automático do painel (§8). Se houver perda de dados junto, o caminho é o do incidente de duas linhas, na §1.

### 5.3. Confirme o alvo antes de digitar

A §3 tem essa trava para o dump, que é inofensivo. Aqui ela importa dez vezes mais,
porque o comando é destrutivo e porque você acabou de trabalhar contra produção — a
variável certa pode estar exportada na mesma janela.

A conferência que esteve aqui era `select current_database(), inet_server_addr()`, e não
distinguia nada: `current_database()` é `postgres` em todo projeto Supabase, e o endereço
pode ser o do pooler. A de agora é um portão, e confere cinco coisas — quatro que produção não
passa, e uma que é sobre os arquivos:

```bash
read -r  URL_DO_ALVO   # a URI do projeto NOVO, sem senha (§3.2)
read -rs SENHA_ALVO
PGPASSWORD="$SENHA_ALVO" scripts/trava.sh alvo "$URL_DO_ALVO" "$COFRE/retrato-$DATA-antes.txt"
```

1. **A URL passa pelas regras da §3.2** e não contém ref proibido: nem `fwveqgtatklrgfaeamfx`,
   que é produção, nem `incxtmuqqdrsfdpqygoo`, o protótipo pausado que segue com dados
   (backlog P0 #2).
2. **O alvo não é o banco de onde saiu o retrato de antes**, pelo identificador do cluster e
   pelo `oid` do banco (§6.1). A comparação não é pela URL, que pode apontar para o mesmo
   banco com outra grafia. O retrato tem de ter o nome da §3.3.
3. **O alvo é projeto Supabase:** tem `auth.users`, e a role enxerga as linhas dela. Como
   `auth.users` tem RLS, a trava faz a mesma conferência de acesso do retrato (§6.1), para
   não ler como "vazio" o zero de uma role que não vê nada.
4. **O alvo está vazio:** nenhuma relação em `public`, nenhuma conta em `auth.users`,
   nenhuma migration no histórico.
5. **O snapshot está inteiro, e é o mesmo que saiu da §3.3:** o retrato está no `$COFRE`, os
   cinco `dump-$DATA-*.sql` existem ao lado dele e não estão vazios, e cada um — e os dois
   retratos da §3.3 — bate com o `manifesto-$DATA.sha256` que ela gravou, que tem de listar
   exatamente esses sete. É o
   `S4`, e é a única das cinco conferências que não olha para o banco. Com a checagem de FK
   desligada (§5.4), uma carga que misture `public` de um instante com `auth` de outro
   **entra limpa**: cada perfil casa com uma conta, não sobra órfão para o retrato contar, e
   o diff estrutural fecha. Um arquivo que falta é a forma mais provável de alguém completar
   a carga à mão com o de outro snapshot, e um arquivo de outro snapshot com o nome certo
   passaria por qualquer conferência de nome: quem o recusa é o hash. **O que o hash não
   prova** é que os cinco saíram de um instante só — isso cercam os dois retratos da §3.3 —,
   nem que o manifesto foi escrito lá, e não depois: a trava do manifesto confere o tempo dos
   arquivos e se recusa a regravar, e isso pega o engano, não quem ajusta datas à mão (§3.3).

   **Snapshot que não passe aqui não é restaurável por este procedimento.** Isso inclui todo
   snapshot tirado antes desta conferência existir: os de antes da Fase D nem chegam a ela,
   porque o retrato deles não tem a identidade que a conferência 2 lê, e os de antes do
   manifesto param nele. A saída **não** é contornar a trava, nem gerar o arquivo que falta:
   um histórico gerado hoje contra a origem traria as migrations aplicadas depois do
   snapshot — num incidente de migration ruim, justamente a ruim —, com o `$DATA` antigo no
   nome; e um manifesto gerado hoje congelaria o que estiver no cofre hoje. Se a origem ainda
   estiver de pé e o incidente permitir, tire um snapshot novo. Se não, a recuperação sai
   deste documento: é decisão de quem responde por ela (§1), escrita no `status.md` antes de
   qualquer carga, com o caminho escolhido — e o backup do painel (§8) é o candidato natural.

As quatro primeiras saem de uma consulta só, numa conexão só. Com código 0 a trava
imprime `alvo ok` e **acrescenta uma linha ao carimbo** `$COFRE/carimbo-$DATA-alvo.txt`, com
a identidade do alvo, o sha256 do `excecoes-$DATA.txt` naquele instante (`-` se ele não
existe) e a hora. O carimbo é um registro: a trava nunca o regrava, e uma
passagem contra alvo novo, com o mesmo `$DATA`, fica escrita embaixo da anterior. Com código
1 ela imprime `PARE` e não escreve nada.

**Ela roda de dois jeitos, e a diferença é o carimbo.** Avulsa, como acima, antes de preparar
a carga: confere o alvo e escreve linha sem marca. Encadeada na corrente da §5.4, com
`--carga`: a mesma conferência, e a linha leva a marca `carga`. É contra o carimbo que o
comparador da §6.2 confere de onde veio o retrato de depois (a última linha) e mede as
exceções (pelo hash da última linha de carga do **primeiro** alvo que recebeu carga). Linha
sem a marca não fixa nada: um alvo que passou pela trava avulsa e foi abandonado antes de
carregar — região errada, projeto recriado — não queima as exceções do alvo seguinte.

**Medido** em 12 de setembro de 2026, com um banco descartável no cluster local. A trava
recusou:

- URL com senha, com `%`, com `?host=`, `?user=` ou `?password=`, com dois hosts, sem host, e
  com cada ref proibido, inclusive em maiúsculas;
- retrato truncado, sem identidade legível ou com outro nome;
- o próprio banco de origem;
- banco sem `auth.users`, e o mesmo banco lido por role sem bypass de RLS;
- alvo com tabela em `public`, com conta ou com histórico.

Aceitou o banco vazio com `auth.users` e gravou o carimbo, e `PGHOST` remoto no ambiente não
mudou o destino.

A quinta conferência é da Fase F, e foi **medida** em 16 de setembro de 2026, contra o alvo
do ensaio local (§7.5): a trava recusou o snapshot com um dump faltando, com dois faltando,
e com um dump de zero byte — nomeando cada arquivo ausente na mensagem. Com os cinco
presentes, abriu nas passagens 2 e 5. O manifesto e a pasta vieram depois, na revisão da
fase, e foram **medidos** no mesmo dia (§7.5, "A revisão independente"): a trava recusou o
snapshot sem manifesto, com manifesto de quatro linhas, com uma linha acrescentada ao dump de
dados, com o retrato copiado para fora do cofre e com `COFRE` vazia; e recusou regravar o
manifesto.

**O que a trava não fecha:** entre ela e a carga há outra conexão. Uma URL que caia em
servidores diferentes a cada conexão já é recusada por ter dois hosts. Um DNS que troque de
destino no meio, não.

### 5.4. A ordem, e o silêncio que a carga de dados compra

```bash
R="${COFRE:?}/retrato-$DATA-antes.txt"
PGPASSWORD="$SENHA_ALVO" scripts/trava.sh alvo --carga "$URL_DO_ALVO" "$R" &&
scripts/trava.sh carga "$R" "$COFRE/dump-$DATA-papeis.sql" "$COFRE/dump-$DATA-schema.sql" "$COFRE/dump-$DATA-dados.sql" &&
PGPASSWORD="$SENHA_ALVO" psql \
  --no-psqlrc \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --file "${COFRE:?}/dump-$DATA-papeis.sql" \
  --file scripts/defaults-004.sql \
  --file "${COFRE:?}/dump-$DATA-schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "${COFRE:?}/dump-$DATA-dados.sql" \
  --dbname "${URL_DO_ALVO:?}"
```

**É uma transação só, e é a mudança da Fase I.2.** Até aqui esta seção mandava um `psql` por
arquivo, cada um com a transação dele. A forma acima é a do guia oficial da Supabase (§7.3,
M3), e quem a exercitou foi a **Fase F, no local** (§7.5): uma falha nos papéis voltou a
transação inteira, o alvo continuou vazio, e a segunda tentativa correu contra o mesmo alvo,
sem limpeza.

**No gerenciado ela não foi exercitada nesta forma, e isso fica escrito.** As passagens da §7.8
e da §7.9 carregaram pela forma **por arquivo**, que era a §5.4 daquele dia — a §7.8 diz "a
§5.4 literal" na passagem 1, e ali o schema ficou confirmado enquanto os dados falhavam, que é
o comportamento por arquivo. O que a nuvem exercitou foi a **ordem** dos arquivos, o
`defaults-004.sql` antes do schema, e o conteúdo de cada um; o que muda aqui é a contagem de
transações. A troca vem do guia oficial e do que o local mediu, não da nuvem. **O que se
ganha é a segunda tentativa:** com um `psql` por arquivo, uma falha na carga de dados deixa
papéis e schema já confirmados no alvo, e repetir exige projeto novo ou limpeza — e limpeza é
o `C3.4`, que não tem caminho seguro. Aqui, qualquer falha sob `ON_ERROR_STOP` manda
`ROLLBACK` no lugar do `COMMIT`, o alvo continua vazio, e a segunda tentativa é rodar a mesma
corrente de novo. **O que se perde** é a carga parcial: não há como aproveitar o que passou.
Pelo manual do `psql`, `--single-transaction` com vários `--file` e `--command` abre um
`BEGIN` antes do primeiro e desfaz tudo quando um deles falha.

**A `trava.sh carga` vem antes do `psql`, com todos os arquivos que ele vai ler.** A trava do
alvo conferiu o manifesto minutos antes; entre ela e a carga, um arquivo pode ter sido trocado,
ou uma cópia de carga, editada de novo. A `carga` confere o manifesto inteiro outra vez e cada
arquivo nomeado: tem de ser um dos cinco dumps, ou a cópia de carga admitida logo abaixo. Ela
não abre conexão. O `scripts/defaults-004.sql` não vai nela porque não sai do cofre — é
versionado, e quem responde por ele é o `defaults-004.test.mjs`.

**E a conferência vale para o instante do portão, não para a carga inteira.** Com um `psql` por
arquivo, a trava rodava segundos antes de cada leitura. Com a corrente única, os três são
conferidos de uma vez e o de **dados** — o que carrega `auth.users`, com hash de senha e
refresh token — só é lido depois de papéis, `defaults-004.sql` e schema: dezenas de segundos,
e muito mais com uma origem de produção. (As cargas da §7.9 levaram 19 e 23 segundos **no
total**, e na forma por arquivo; o intervalo desta corrente não foi medido.) Nesse intervalo
quem responde pelos arquivos é a ACL do cofre (§3.1), não a trava.

**O `defaults-004.sql` vem entre os papéis e o schema, e a ordem é o ponto.** Ele carrega as
duas últimas linhas da migration `004`, que revogam os privilégios padrão de tabela em
`public`. Medido em 13 de setembro de 2026 (§7.4): o projeto novo nasce com `anon=Dxtm` no
default de tabelas, e **toda tabela que a carga do schema cria herda isso**. Os `GRANT` do
dump só acrescentam, então as tabelas restauradas ficavam com `TRUNCATE`, `REFERENCES`,
`TRIGGER` e `MAINTAIN` para `anon`, `authenticated` e `service_role` — 36 grants que a
origem não tem, e que o comparador recusa, com razão. Rodar as mesmas linhas **depois** da
carga, como a §5.5 fazia sozinha, não alcança tabela que já existe: `ALTER DEFAULT
PRIVILEGES` muda o que as próximas tabelas herdam, e nada do que já foi criado. A §5.5
continua rodando o mesmo arquivo no fim — as linhas são idempotentes, e lá elas valem para
tabela criada fora do dump. Com o passo nesta posição, medido em 16 de setembro de 2026 na
variante da §7.3 (§7.5), que roda os mesmos arquivos na mesma ordem numa transação só, o
alvo sai com os mesmos cinco grants da origem, e o default de tabela volta a ter só o dono.
**Confirmado no gerenciado** em 17 de setembro de 2026 (§7.9): com o arquivo nesta posição, o
comparador aprovou as duas passagens. Na Fase H ele recusou (§7.8), mas por privilégio padrão
de **sequence** e de **função** da origem local — a linha de tabela já saía com só o dono.

O arquivo é cópia do fim de uma migration, e cópia diverge: o
`scripts/defaults-004.test.mjs` recusa qualquer diferença entre os dois, e roda no
`npm run verify`.

As duas travas vêm encadeadas com `&&`, porque um bloco colado inteiro não para num comando
que falhou, e só o `&&` impede a carga de passar por cima de uma trava fechada. A do alvo roda
uma vez: é esta execução que escreve a última linha do carimbo, logo antes da carga, e depois
dela o alvo já não está vazio — rodada de novo, ela recusaria com razão. O
`"${URL_DO_ALVO:?}"` protege o `--dbname`: com a variável vazia, o shell recusa em vez de
entregar `psql ""`, que conecta no banco local sem avisar. E o `--no-psqlrc` impede que um
`~/.psqlrc` com `\set ON_ERROR_STOP off` desfaça o `--variable` e deixe a carga seguir depois
de um erro.

O `-v ON_ERROR_STOP=1` não é enfeite: **sem ele o `psql` sai com código 0 mesmo tendo
falhado em todas as linhas.** Isso não é teoria — foi medido ao escrever este documento,
com o `scripts/verifica-banco.sql`: um erro de tipo abortou a consulta inteira, a saída
saiu vazia, e o processo retornou 0. O `--single-transaction` garante que uma carga que
falha no meio não deixe o banco pela metade.

Sobre os papéis: o dump `--role-only` **do banco local** não cria role nenhuma. Medido em
12 de setembro de 2026: zero `CREATE ROLE` — um `SET default_transaction_read_only = off`,
três `ALTER ROLE ... SET statement_timeout`, um `GRANT SET ON PARAMETER` e o `RESET ALL`. A
previsão de `42710 role already exists` que esteve aqui era falsa para esse arquivo. O da
nuvem não foi lido, e deve ser diferente: o guia oficial da Supabase documenta nele um
erro na linha `GRANT "postgres" TO "cli_login_postgres"`, o que sugere que a role vem
junto (§7.3, M4). O que pode falhar, então, é privilégio para executar essas linhas no alvo.

**Se qualquer carga falhar — papéis, `defaults-004.sql`, schema ou dados —, a decisão segura
é parar.** Com `ON_ERROR_STOP=1` e `--single-transaction`, **nada dos quatro arquivos foi
gravado**: o alvo continua vazio, e a segunda tentativa não precisa de limpeza. O histórico da
§5.5 é a exceção, porque roda numa transação própria (§7.3, M6) — uma falha lá deixa de pé o
que esta seção carregou. Não tire o `ON_ERROR_STOP` e não rode o resto do arquivo à mão. Comentar linha só é admitido em três
casos — dois que o guia oficial documenta, e um que o ensaio mediu —, e cada linha comentada
vai anotada para o `status.md`.

**Comentar é tirar a linha numa cópia, nunca editar o arquivo do cofre.** O original tem de
continuar batendo com o manifesto (§5.3), e a diferença entre os dois tem de ser só a linha
admitida — por igualdade exata, e não por um editor, onde apagar uma linha a mais passa
despercebido. Para o arquivo de papéis:

```bash
LINHA='GRANT SET ON PARAMETER "log_min_messages" TO "supabase_realtime_admin";'
grep -vxF -- "$LINHA" "${COFRE:?}/dump-$DATA-papeis.sql" > "$COFRE/dump-$DATA-papeis-carga.sql"
diff "$COFRE/dump-$DATA-papeis.sql" "$COFRE/dump-$DATA-papeis-carga.sql"
```

O `diff` tem de imprimir **uma** linha removida, a do `$LINHA`, e nada mais. Qualquer outra
coisa — nenhuma linha removida, porque o texto do arquivo é outro, ou mais de uma — é caso de
parar. Com a cópia conferida, a corrente acima roda de novo com `dump-$DATA-papeis-carga.sql`
no lugar do original, nas duas linhas que o citam — a da `trava.sh carga` e o `--file`: a
transação inteira voltou, o alvo continua vazio, e a trava do alvo abre. Para uma linha de `OWNER TO` no schema, o mesmo, com
`dump-$DATA-schema-carga.sql`.

**O `diff` é para quem lê; quem decide é a `trava.sh carga`.** Ela aceita a cópia só se ela
for o original do manifesto com linhas a menos, e cada linha a menos for uma das três
admitidas abaixo — por texto exato, ou pela forma escrita de cada caso. Uma linha a mais, uma
alterada, ou uma removida que não seja das três, e ela recusa, nomeando a linha. **Medido**
em 16 de setembro de 2026 (§7.5, "A revisão independente"), pela variante da §7.3: o `diff`
imprimiu exatamente a linha, e a carga com a cópia completou. A recusa da `carga` foi medida
depois, na revisão da Fase G (§7.7).

**Por que a disciplina, e não confiança.** O retrato não lê nada do que o arquivo de papéis
carrega (§6.5): uma linha a mais tirada dele não apareceria em veredito nenhum. E a linha mais
fácil de tirar por analogia, sob pressão, é um `ALTER ROLE "anon" SET "statement_timeout"` —
o limite de tempo de consulta do papel que o PostgREST expõe a qualquer um.

Os três casos:

- **A linha `GRANT "postgres" TO "cli_login_postgres"`**, no arquivo de papéis, e só ela,
  quando o erro for o que o guia documenta para ela: `permission denied to grant role
  "postgres"`. Depois da carga, confira se a role ficou no alvo
  (`select 1 from pg_roles where rolname = 'cli_login_postgres'`). O guia trata disso num
  erro à parte — a CLI falhando ao recriar a role clonada (`0LP01`) —, e ali a resposta é
  apagá-la (`drop role if exists cli_login_postgres`) para a CLI recriá-la com os
  privilégios certos. Conferir antes é prudência, não passo do guia.
- **Uma `ALTER ... OWNER TO "supabase_admin"`** no arquivo de schema — só a que falhou, não
  todas — e **só no ensaio**, nunca numa restauração de verdade. A troca faz o objeto passar
  a ser de quem carregou o dump. O retrato lê dono de schema, de extensão, e de relação e
  função de `public` (§6.3), então a troca aparece como divergência. O comparador só a
  aceita **declarada antes da carga**, no arquivo de exceções da §6.2, e recusa a que for
  anotada depois de ver o resultado. Dono de objeto fora dessas seções continua invisível
  (§6.5; §7.3, M9). Numa restauração de verdade, erro de ownership segue sendo caso de
  parar: ainda não se sabe quais linhas o gerenciado recusa, e não dá para declarar antes
  uma exceção que ninguém previu.
- **A linha `GRANT SET ON PARAMETER "log_min_messages" TO "supabase_realtime_admin"`**, no
  arquivo de papéis, e só ela, quando o erro for `permission denied for parameter
  log_min_messages`. Este caso não vem do guia: foi medido, em 13 e 16 de setembro de 2026
  (§7.4, §7.5), e no local ele é **determinístico** — o `postgres` do alvo nunca consegue
  executar essa linha, e ela aborta a carga inteira antes de qualquer schema. O que fica sem
  carregar é um `GRANT` de parâmetro para uma role da plataforma, que o projeto novo local
  já tem — e sem ele `supabase_realtime_admin` fica com menos privilégio, não com mais. O
  retrato não lê isso (§6.5), então a linha comentada não vira exceção no comparador — vira
  anotação no `status.md`. **O arquivo da nuvem não foi lido** (§7.3, M4):
  se ele trouxer mais linhas recusadas, elas não estão cobertas aqui, e a decisão segura
  continua sendo parar.

Qualquer outro erro diz que o procedimento está errado, e a resposta é voltar a este
documento, não contornar o erro.

**A carga de dados é a última linha da mesma corrente**, e não pede preparo nenhum a mais: o
preparo foi o `defaults-004.sql` antes do schema, e a primeira linha do próprio arquivo de
dados já traz o `SET session_replication_role = replica` de que ela precisa. O `--command` que
o bloco acima põe entre o schema e os dados é o do guia oficial (§7.3, M5) — redundante com o
arquivo, e de graça; o que ele muda é o ponto de falha, se um dia o `SET` for recusado.

**Nada colidiu, nos dois ambientes.** No local, medido em 13 e 16 de setembro de 2026 (§7.4,
§7.5); contra projeto novo da nuvem, em 16 e 17 de setembro (§7.8, §7.9). O dump não traz
`auth.schema_migrations` nem `storage.migrations`, que era a colisão que o `C1.2` previa, e o
bookkeeping que um projeto novo já tem não bateu com nada do arquivo. **O `C1.2` cai** — com a
ressalva de que toda origem de ensaio foi sintética, e de que projeto novo de outra versão da
plataforma pode nascer com linha que o de hoje não tem.

**Não desligue triggers à mão.** A primeira linha do dump já é
`SET session_replication_role = replica`, e o `RESET ALL` no fim a religa — medido em 12
de setembro de 2026. Isso resolve sozinho o problema óbvio: sem ele, cada linha de
`auth.users` que entrasse dispararia `handle_new_user()`, que inseriria um `profiles`, e
as linhas de `profiles` do próprio dump colidiriam na chave primária.

**O que ele compra junto é o problema não óbvio, e é o que você precisa saber:**
`session_replication_role = replica` desliga também a **checagem de chave estrangeira**.
Uma carga com dados faltando ou fora de ordem não falha — ela entra. Se, por qualquer
motivo, as linhas de `auth.users` não vierem, `profiles` carrega mesmo assim, apontando
para contas que não existem, e `quiz_submissions` atrás dela. O banco sobe, o `psql` sai
com zero, e os órfãos só aparecem quando alguém tentar entrar.

É a mesma classe de falha silenciosa que este documento inteiro existe para caçar. Por
isso o retrato conta órfão de toda chave estrangeira dos quatro schemas que a carga toca
(§6.3, seção `B-orfao`), e o comparador recusa qualquer um: **conferir que não sobrou
órfão** é verificação obrigatória depois de toda carga, não zelo extra.

### 5.5. Recrie o que o dump deixou para trás

A §2 lista quatro objetos, e o histórico de migrations é um quinto, que a §2 não
catalogava. Depois da carga, recrie o que faltar — os quatro, copiando os comandos das
migrations que os criaram, que são a fonte e estão versionadas; o histórico, pelo dump
próprio da §3.3:

| O que | De onde copiar | Situação |
| --- | --- | --- |
| Trigger `on_auth_user_created` em `auth.users` | `20260804000002_profiles.sql` | **Obrigatório.** Medido em 12/09/2026: não está no dump de schema |
| `alter default privileges` do schema | `scripts/defaults-004.sql`, que é o final de `20260908000004_grants_explicitos.sql` | **Rode sempre** — é idempotente. O dump de schema traz `ALTER DEFAULT PRIVILEGES`, mas só `GRANT`: o `REVOKE` da `004` não viaja (§2.2). E **contagem de comando não é estado**: seis comandos no dump do banco local, medido em 12 de setembro de 2026, e nove no de produção (`status.md` §4, lido de `db dump --linked`) — nenhum dos dois números é valor esperado, e nenhum dos dois prova que o default está fechado. O estado foi lido direto de `pg_default_acl` em produção, em 16 de setembro de 2026 (§7.8): em `public`, para `postgres`, a regra de tabela tem só o dono — fechada, como a `004` quis — e as de sequence e função ainda abrem para `anon`, `authenticated` e `service_role` (issue #31), o que este passo não trata. Depois, confira no retrato (§6.3, seção 6) pelo critério da §2.2: na linha `public\|postgres\|tipo=r`, só o dono dentro dos colchetes, sem `anon`, `authenticated` ou `service_role` — exigido também com o retrato aprovado pelo comparador (§6.2), e não no lugar dele. **Este passo sozinho não bastava** (§7.4): as tabelas que a carga cria herdavam os defaults do projeto novo, e ele não as alcança. Por isso o mesmo arquivo passou a rodar **antes do schema** (§5.4) — aqui ele fica valendo para tabela criada fora do dump |
| Extensão `postgis` em `extensions` | Nada a copiar — o dump de schema a traz (§2.3) | **Só conferir.** No retrato, seção 1: a extensão e o dono. **O dono não é determinístico:** a Fase H mediu a carga criando-a com `postgres` e a Fase I.1 com `supabase_admin`, que é o de produção (§7.8, §7.9). Por isso a §6.2 declara a exceção dessa linha em toda carga de produção — sobrando como aviso, ou cobrindo a divergência |
| Histórico de migrations (`supabase_migrations.schema_migrations`) | Os dois arquivos `historico` da §3.3, num `psql` próprio, pelo comando do guia oficial (§7.3, M6), precedido da `trava.sh carga` com os dois (§5.4) | **Obrigatório.** Medido em 12/09/2026: o ledger não está em nenhum dos três dumps de sempre. Sem ele, o próximo `db push` reaplica as cinco migrations no banco restaurado e bate `42P07` — e o caminho normal da §4 fica fechado depois de restaurar. Confira no retrato: `A-contagem\|supabase_migrations.schema_migrations` igual à de antes. Sem a carga, ela sai `?ausente`, e o comparador recusa. **Percorrido** em 16/09/2026 (§7.5): num alvo novo, os dois arquivos carregam, e o ledger sai com as cinco versões. Num alvo que já tenha o ledger, o `ADD CONSTRAINT` falha (§7.3, M6) |

As roles (§2.4) o projeto Supabase já traz — não se recriam.

O trigger é o único da lista que **não** aparece no retrato como ausente por acidente:
ele vai faltar sempre, em toda restauração, porque nunca esteve no arquivo. Recriá-lo é
passo do procedimento, não conserto de imprevisto.

**E uma conferência, que não é passo de carga.** A tabela acima recria o que foi criado por
migration, que é a fonte versionada. O que foi criado **pelo painel** não está em migration
nenhuma, e nenhum dos cinco dumps o traz. Quem o enxerga é o `db diff` com o motor `migra`
(§7.3, M7) — o motor padrão, `pg-delta`, não o emitiu quando isso foi medido:

```bash
# Contra a ORIGEM, e é leitura. Sobe um banco-sombra e aplica as migrations do
# repositório nele, então precisa do Docker no ar e leva alguns minutos.
PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx &&
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db diff --db-url "${URL_PRODUCAO:?}" --schema auth,storage --use-migra
```

A trava vem de novo porque a esta altura a janela de terminal costuma ser outra, e a URL e a
senha foram lidas outra vez (§3.2). A senha vai em `PGPASSWORD`, como em todo comando deste
documento: se o `db diff` falhar em autenticação, a saída **não** é pô-la na URL, onde ela
fica na lista de processos enquanto o banco-sombra sobe.

**Saída vazia — `No schema changes found` — é o esperado hoje, e foi o que saiu** em 16 de
setembro de 2026, contra o banco local (§7.5). Saída com conteúdo quer dizer que existe em
`auth` ou `storage` um objeto que nenhuma migration criou, e que a restauração não vai
recriar sozinha. **Nada daqui se aplica direto ao alvo.** É lista para alguém ler e decidir,
e a decisão vai anotada no `status.md` — carregar SQL gerado por uma ferramenta contra um
banco recém-restaurado é exatamente o tipo de passo não exercitado que este documento
existe para não ter. Este comando **não** substitui a linha do trigger na tabela acima: o
trigger nasce na migration `002`, existe dos dois lados, e o `diff` não o emite (§7.3, M7).

### 5.6. Verifique, religue, e apague o snapshot

Rode a §6 inteira. Só depois reaponte a Vercel para o projeto novo, ponha o app de volta no
ar, e registre no `status.md` o que se perdeu e por quê. O projeto velho continua fechado
pela §5.1 — não o abra — até ser apagado.

**Depois, o snapshot sai do cofre, e sai conferido.** Os dumps carregam hash de senha e
refresh token (§3.1), e um arquivo que ninguém lembra que existe é o próximo incidente.
Apague quando o `status.md` estiver escrito e o app estiver no projeto novo — não antes:
enquanto a restauração puder ter de ser refeita, o snapshot é a segunda tentativa.

```bash
test -d "${COFRE:?}" && find "$COFRE" -maxdepth 1 -type f -name "*-${DATA:?}[-.]*" | wc -l   # pelo menos 8
find "${COFRE:?}" -maxdepth 1 -type f -name "*-${DATA:?}[-.]*" -print -delete
test -d "${COFRE:?}" && find "$COFRE" -maxdepth 1 -name "*${DATA:?}*" | wc -l               # tem de ser 0
```

O padrão pega tudo o que este documento escreve com aquele `$DATA`: os dumps e as cópias de
carga da §5.4, os retratos, o carimbo, as exceções e o manifesto. O `${DATA:?}` e o
`${COFRE:?}` não são enfeite: com `$DATA` vazia, o padrão viraria `*-[-.]*` e levaria arquivo
de outros snapshots; com `$COFRE` vazia ou apontando para outro lugar, a conferência do fim
contaria zero numa pasta que nunca teve os dumps. Por isso a primeira linha conta **antes**:
um snapshot da §3.3 são oito arquivos — cinco dumps, dois retratos e o manifesto —, mais o
carimbo, as exceções e as cópias quando houve carga. Menos de oito antes quer dizer pasta ou
`$DATA` errados, e aí não se apaga nada. **Medido** em 16 de setembro de 2026, no cofre do
ensaio local (§7.5): 12 arquivos, zero depois. Sobra zero, e não "nenhum erro": `find` sem
nada para apagar também sai com 0.

**Um snapshot tirado durante o incidente** — o dump do estado atual da §5.1, por exemplo —
é um snapshot da §3.3 com o próprio `$DATA`, e sai do mesmo jeito, junto com o usado na
carga.

**E o projeto velho.** Num comprometimento, a §1 manda apagá-lo assim que a evidência estiver
preservada e o alvo, verificado. Num incidente só de dados, ele fica fechado (§5.1) e com
todo o PII, inclusive o posterior ao snapshot: apague-o quando o app estiver no projeto novo
há tempo bastante para ninguém precisar voltar, com a data da decisão escrita no
`status.md`. **O ref de produção, depois de uma restauração.** Desde a Fase I.1 a
`scripts/trava.sh` tem uma lista, `REFS_DE_PRODUCAO`, com todo ref que já foi produção, e
nenhum deles é alvo nem descartável. O ref de hoje sai do `project_id` de `[remotes.producao]`
no `supabase/config.toml`, e a trava para se ele não estiver na lista. **A ordem importa:** só
depois da carga, do comparador, da §6.4 e do reaponte, um commit só acrescenta o ref novo à
lista e troca o `project_id` — antes disso, a trava do alvo recusaria o próprio alvo. O ref
velho **fica** na lista: é ele que impede a `descartavel` de abrir para o projeto velho, com
o PII e os backups. Apagá-lo é tirar o ref da lista num commit com a decisão da §1 escrita, e
só então a §7.2, passo 6.

**E os refs escritos neste documento.** O `fwveqgtatklrgfaeamfx` aparece literal nos blocos e
no texto da §3.3, da §4, da §5.1, da §5.3, da §5.5, desta §5.6 e da §7.3, e isso é de propósito:
num incidente o operador confere o ref com os olhos antes de colar, e um bloco que só diz
`$REF_PRODUCAO` não deixa conferir nada. Quem **decide** é a trava, que lê o `project_id`; o
texto é para quem lê. Então a troca é um passo escrito, no mesmo commit da lista e depois de
tudo o que está acima:

1. acrescentar o ref novo ao `REFS_DE_PRODUCAO` do `scripts/trava.sh`, **sem tirar o velho**;
2. só então trocar o `project_id` de `[remotes.producao]` no `supabase/config.toml`. **A ordem
   é esta, e não a inversa:** a trava lê o `project_id` ao carregar e para se ele não estiver
   na lista — feito o contrário, toda trava morre no intervalo, inclusive a `origem` e a
   `apagado`;
3. substituir neste documento todas as ocorrências do ref velho pelo novo, inclusive as dos
   hosts `https://<ref>.supabase.co` da §5.1, e a linha do `docs/backlog.md` P0 #2, que nomeia
   o projeto de produção **atual**;
4. conferir com `grep -rF <ref-velho>` no repositório: só devem sobrar a linha do
   `REFS_DE_PRODUCAO` e os registros históricos — o `deploy.md` e o `status.md` contam o que
   foi feito naquele projeto, e reescrevê-los seria apagar história.

**O que o `-delete` não alcança**, e é preciso saber: apagar não sobrescreve — em SSD, o
bloco continua no disco até ser reaproveitado —, e uma cópia de segurança da máquina (Histórico
de Arquivos, Time Machine) que cubra o cofre guarda os dumps com a política dela. A trava do
cofre recusa pasta sincronizada, e só por nome (§3.1). Se a máquina tem backup, o cofre fica
fora dele.

---

## 6. A verificação: o que a restauração tem que provar

São três peças, e nenhuma basta sozinha. O `scripts/verifica-banco.sql` imprime o estado do
banco em linhas ordenadas e comparáveis: o **retrato**. O `scripts/compara-retratos.mjs`
compara o retrato de antes com o de depois e dá o veredito pelas regras da §6.3, que antes
ficavam na cabeça de quem lia o `diff`. E a §6.4 é o que se confere à mão, porque retrato
nenhum vê.

### 6.1. Com qual role, e de qual banco

**Quem tira o retrato precisa enxergar através da RLS.** `auth.users` e as três tabelas de
`public` têm RLS ligada, e role que não a contorna conta **zero sem dar erro**: as
políticas comparam com `auth.uid()`, nulo fora de uma requisição. Contornam a RLS o
superusuário, a role com `bypassrls` e o **dono** da tabela (ou membro do papel dono),
desde que a RLS não seja `force`. Role sem `select` não conta zero: dá erro. Esta seção
dizia "a role precisa de `bypassrls`", e isso não é necessário, porque o dono escapa, nem
é o único modo de falha.

O retrato não depende de quem roda acertar isso. Antes de contar, cada contagem confere
schema, privilégio e RLS, e no lugar do número imprime `?ausente`, `?sem-acesso` ou `?rls`.
O comparador recusa qualquer `?`. **Medido** em 12 de setembro de 2026, no local:

- com `postgres` (`bypassrls=true`), saem os números;
- com `authenticated`, `?rls` em `public` e `?sem-acesso` em `auth`;
- com `anon`, `?sem-acesso` até em `profiles`.

Nos três o retrato foi até o fim.

**E o retrato diz de qual banco veio.** As primeiras linhas:

```
0-identidade|cluster=7683658533009788967|banco=postgres|oid=5|servidor=127.0.0.1
0-leitor|role=postgres|superuser=false|bypassrls=true
0-servidor|127.0.0.1:5432
0-versao|PostgreSQL 17.6
```

`current_database()` e `current_user` são `postgres` em todo projeto Supabase, e o endereço
pode ser o do pooler (§7.3, M14): nenhum dos três distingue produção do alvo. Quem distingue
são **três campos, e os três são necessários**:

- **`cluster`**, o identificador gravado no `initdb` e lido de `pg_control_system()`. No
  local, até `authenticated` o lê; no gerenciado, a `postgres` o lê pelo session pooler
  (§7.8). Se a leitura falhar, sai `cluster=?`, e a trava da §5.3 e o comparador recusam:
  identidade que não se prova diferente não é diferente.
- **`oid`**, o do banco dentro do cluster. Dois bancos do mesmo cluster são bancos diferentes.
- **`servidor`**, o `inet_server_addr()` — que, pelo session pooler, é o endereço da
  **instância**, e não o do pooler.

**O `servidor` entrou porque os dois primeiros não bastavam, e isso foi medido, não suposto.**
Os projetos da nuvem nascem de imagens com o diretório de dados já inicializado: na Fase H,
quatro projetos de ensaio tiveram dois identificadores de cluster, e **produção tem o mesmo de
dois deles** (§7.8). O `oid` do banco `postgres` é 5 em todo cluster do PostgreSQL 15 em
diante, então, sozinhos, `cluster` e `oid` não distinguem nada dentro de uma leva — e o
estrago tem dois lados: a trava recusaria toda restauração real num alvo da leva de produção,
e o comparador aprovaria o retrato de um projeto contra o carimbo de outro. Com o `servidor`,
os dois projetos do reensaio, que saíram com o mesmo `cluster`, foram distinguidos, e a
passagem 6 da §7.9 recusou o retrato do projeto apagado.

**Retrato tirado antes da Fase I.1 não tem `servidor`, e é recusado.** Um snapshot daquela
época não serve de retrato de antes: tira-se outro.

**Só o session pooler foi medido.** Por outro caminho — um pooler na máquina do banco, por
exemplo — todo projeto poderia responder `127.0.0.1`, e a identidade voltaria a ser só o
`cluster` da leva. Por isso a trava do alvo **recusa `servidor` de loopback ou `socket` quando
o host da URL não é local**. Três resíduos conhecidos dessa regra (§7.9): um túnel SSH até o
banco dá host e servidor locais e passa por ela; um alvo local escrito como `[::1]` é recusado
em falso; e um retrato de antes de origem remota que saísse com `servidor` de loopback perderia
a camada "o mesmo banco", sobrando a lista de refs e o alvo vazio.

**O que o `servidor` não garante:** que ele não muda para o mesmo banco num reinício ou numa
troca de instância — não medido. Se mudar entre o carimbo e o retrato de depois, o comparador
recusa; se mudar na origem, a trava do alvo deixa de reconhecê-la como a origem. Nos dois
casos a falha é **recusa**, nunca aprovação falsa.

**E um clone físico herda o `cluster`.** A restauração do backup do painel para um projeto novo
é um deles. A `recarga`, que não exige alvo vazio, exige `cluster` **ou** `oid` diferente — e,
como o `oid` é sempre 5, ela recusa alvo da mesma leva e clone físico. Ela segue sem chamador
(§7.2).

**Quando a trava recusar por "o mesmo banco", leia antes de reagir.** A mensagem é a mesma do
caso perigoso de verdade — o alvo ser a origem —, e a trava só reconhece produção pelo ref
quando ele está na URL. Confira que a URL do alvo traz o ref do projeto **novo**, e que esse
ref aparece no painel como o projeto que você acabou de criar. Só então a saída é apagar o alvo,
**pela §7.2, passo 6**, com as travas `descartavel` e `apagado`, que recusam o ref de produção,
e criar outro. Não mexa na trava.

### 6.2. Como rodar

Da raiz do repositório, com o mesmo `$DATA` dos dumps, e tudo no cofre:

```bash
# ANTES da carga da §5.4 — de preferência depois da trava da §5.3 e antes da corrente da §5.4:
# o arquivo de exceções existe sempre, vazio quando não há divergência prevista (ver abaixo).
touch "${COFRE:?}/excecoes-$DATA.txt"
"${EDITOR:-nano}" "$COFRE/excecoes-$DATA.txt"

# Depois da §5.5:
PGPASSWORD="$SENHA_ALVO" psql "${URL_DO_ALVO:?}" -X -q -At -f scripts/verifica-banco.sql > "${COFRE:?}/retrato-$DATA-depois.txt"
node scripts/compara-retratos.mjs "$COFRE/retrato-$DATA-antes.txt" "$COFRE/retrato-$DATA-depois.txt" \
  --excecoes "$COFRE/excecoes-$DATA.txt"
```

**O retrato de antes é o da §3.3, tirado junto com o dump, e não produção ao vivo.** Num
incidente, produção é o estado quebrado: igualdade contra ela significa que a restauração
reproduziu o estrago fielmente. E rodar o retrato duas vezes contra a mesma URL dá
igualdade perfeita, que o comparador recusa pela identidade.

**O carimbo amarra o retrato de depois à carga.** O comparador lê o
`$COFRE/carimbo-$DATA-alvo.txt` que a trava da §5.3 escreve, e exige duas coisas: que o
retrato de depois venha do banco da última linha, e que o arquivo de exceções tenha o hash
gravado na última linha de carga do **primeiro** banco que recebeu carga — o instante logo
antes da primeira carga deste snapshot. Sem carimbo, sem linha de carga, ou com linha
ilegível, ele sai com código 2: se a trava da corrente não abriu o portão, não houve carga
que valha comparar. E o arquivo de exceções tem nome e lugar — `excecoes-$DATA.txt`, ao lado
do retrato de antes —, ou sai com código 2 também: a trava só calcula o hash desse caminho.

Os caminhos são absolutos, no cofre, e os nomes casam com os padrões do `.gitignore`. O
`-q` não é opcional: sem ele, o `psql` injeta `SET` na saída. E o `-X` impede que um
`~/.psqlrc` mude o formato.

O comparador sai com **0** quando o retrato não acusa defeito, **1** quando acusa e **2**
quando a entrada não serve. Zero não quer dizer "restauração verificada": falta a §6.4, e a
§6.5 lista o que ele não vê.

#### As exceções, declaradas antes

Toda divergência estrutural esperada vai escrita **antes da carga**, no
`$COFRE/excecoes-$DATA.txt`, com a linha exata do retrato. O caso previsto por este
documento é o do ensaio, quando comentar um `ALTER ... OWNER TO "supabase_admin"` (§5.4)
deixa o objeto com quem carregou o dump:

```
# o ensaio comentou o ALTER TABLE public.profiles OWNER TO "supabase_admin" (§5.4)
- 2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=supabase_admin
+ 2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=postgres
```

`-` marca a linha que se espera só no antes; `+`, só no depois. A troca de dono aparece
numa linha só, porque em toda ACL do retrato o dono sai como `(dono)`, e não pelo nome
(§6.3). Quem aplica as regras é o comparador, não o operador:

- **Exceção gravada depois da primeira carga é recusada — inclusive num alvo novo.** A regra
  só pesa quando o arquivo declara alguma exceção: vazio, ou só com comentário, ele não
  aprova nada, e o `touch` do bloco acima pode rodar depois da carga sem problema. Escrita
  olhando o resultado, a exceção não prevê nada: é a declaração arbitrária de sucesso que
  esta seção existe para impedir. O critério é o sha256 do arquivo contra o gravado no
  carimbo — até a Fase I.1 era a data de modificação, que um `touch` contornava —, e tirar o
  retrato de depois de novo não muda nada. Carimbar de
  novo também não: a trava recusa banco já carregado, e contra um **alvo novo** — que é o
  caminho normal depois de uma recusa (§6.4, §7.2) — ela acrescenta uma linha sem mexer na
  referência, que continua sendo a do primeiro alvo carregado. Antes da primeira carga, a
  referência ainda não existe: entre a trava avulsa da §5.3 e a da corrente da §5.4, com um alvo
  abandonado antes de carregar, ou depois de uma carga que voltou inteira — a trava da
  corrente escreve uma linha de carga nova, mais tarde —, ainda dá para declarar. **Mudar
  as exceções depois da primeira carga não tem saída honesta**, e é de propósito: o que se
  viu no retrato de depois não vira previsão. A saída é o snapshot novo ou a decisão da §1,
  como no órfão da §6.4. Editar o carimbo à mão contorna a regra, então ela pega o engano e
  o atalho, não a má-fé; o hash tirou do caminho o `touch` com data forjada. **Medido** em 16 de setembro de 2026 (§7.5, "A revisão
  independente"): exceção escrita entre dois alvos do mesmo `$DATA`, recusada no segundo; o
  mesmo arquivo só esvaziado, aprovado.
- **Identidade, contagem e órfão não aceitam exceção.** Uma exceção nessas seções é erro de
  entrada (código 2).
- **Exceção que não cobriu nada vira aviso, não falha.** Quase sempre é erro de digitação,
  e nesse caso a divergência verdadeira aparece como falha.

**Como prever antes da carga o que o projeto novo já traz.** Depois da trava da §5.3, com o
alvo ainda vazio, tire um retrato dele (`retrato-$DATA-alvo-vazio.txt`). As linhas
`1-extensao` que ele tem e o antes não tem são extensões que o projeto novo instala por
conta própria, e viram exceções `+`. **Não copie dali nenhuma linha `-`:** o que falta no
alvo vazio é justamente o que a carga e a §5.5 têm de trazer, e o trigger
`on_auth_user_created` estaria entre elas.

**Uma exceção é fixa, e vai declarada em toda carga de produção: a do dono do `postgis`.**

```
# o postgis: produção o tem com dono supabase_admin; a carga do dump já o criou no alvo com
# dono postgres (§7.8) e com supabase_admin (§7.9). A exceção cobre o primeiro caso e, no
# segundo, sobra como aviso — que é o preço certo a pagar (§2.3)
- 1-extensao|postgis|extensions|dono=supabase_admin
+ 1-extensao|postgis|extensions|dono=postgres
```

**O motivo é a assimetria de custo, e ela é grande.** Exceção que não cobre nada vira **aviso**,
pela regra acima. Exceção que falta, quando o caso da Fase H acontece, não tem conserto dentro
desta seção: a regra recusa exceção gravada depois da primeira carga, e a saída passa a ser
snapshot novo e carga inteira de novo — no meio de um incidente de produção. Um aviso por carga
contra uma carga refeita não é troca difícil.

**As outras extensões não entram.** As três que o ensaio da §7.9 precisou declarar —
`pg_stat_statements`, `pgcrypto` e `uuid-ossp` — só divergiram porque a origem era o Supabase
**local**, onde elas pertencem a `supabase_admin`; num projeto novo da nuvem elas pertencem a
`postgres`, e **em produção também** (§7.9). Numa carga de produção os dois lados coincidem.
Com origem local, elas se preveem pelo retrato do alvo vazio, como o resto.

### 6.3. Como ler: o oráculo

A regra que esteve aqui dizia que a seção 0 divergia de propósito, que as seções 1 a 9 eram
estruturais e que a A divergia legitimamente. Estava errada em duas das três categorias: a
seção 0 nunca divergia de verdade, e a A era liberada justamente onde igualdade é a prova.
A regra de agora:

| Categoria | Linhas | Regra |
| --- | --- | --- |
| **Tem de divergir** | `0-identidade`: o trio `cluster`, `oid` e `servidor` | Igualdade dos três é o mesmo banco dos dois lados: **falha**. `?` também é falha. E o depois tem de ser o banco do carimbo |
| **Para ler** | `0-leitor`, `0-servidor`, `0-versao`, `1-extensao-versao` | Fora do veredito. Em `0-leitor`, os dois retratos devem vir da mesma role. A versão de extensão é do projeto de destino, porque o dump traz `create extension` sem versão |
| **Tem de coincidir, sem exceção** | `A-contagem`, `B-reverso` | Qualquer diferença é defeito, e nenhuma pode ter saído `?` |
| **Tem de ser zero** | `B-orfao` | Órfão no depois é defeito, mesmo que o antes tivesse o mesmo. Não se compara com o antes: há uma linha por FK, e as de `auth` e `storage` mudam com a plataforma |
| **Tem de coincidir, salvo exceção declarada antes** | Todas as outras | Divergência não prevista é defeito |

Antes das regras, o comparador confere a integridade dos dois arquivos: nenhum pode estar
vazio, a primeira linha tem de ser `0-identidade` e a última, `Z-fim|retrato completo`. Dois
arquivos vazios, ou dois truncados, davam `diff` limpo.

O que cada seção cobre. O critério de escopo é o que vem do dump e das migrations. O que é
da plataforma muda de uma versão do Supabase para outra, e compará-lo recusaria restauração
correta sem saída (§6.5):

| Seção | O quê | Por quê |
| --- | --- | --- |
| `1-extensao` | Extensão, schema e dono | A v2 depende de `postgis` em `extensions` |
| `1b-schema`, `1b-schema-grant` | Dono e ACL de `public` e `supabase_migrations` | O `usage on public` não vem de migration nenhuma. Sem ele, `anon` e `authenticated` não alcançam tabela nenhuma, e todo o resto sai idêntico (§7.3, M13) |
| `2-relacao` | Tabelas, views, matviews e sequences de `public`, com RLS, opções e dono | O dono escapa da RLS e é quem concede |
| `2b-coluna` | Tipo, `not null`, default, identidade e geração | Carga que caia num schema de outra versão passa por todas as outras seções |
| `2c-indice` | Definição inteira de cada índice | Inclui os que sustentam chave primária e `unique` |
| `3-politica` | Políticas verbo a verbo, com modo e expressão inteira | `RESTRICTIVE` virando `PERMISSIVE` troca um AND por OR, com a mesma expressão |
| `4-grant`, `5-grant-coluna` | Privilégio por papel, e **por coluna**, com o dono como `(dono)` | É onde a `004` e a `005` vivem. O dono sai sem nome para que a troca de dono apareça só em `2-relacao` |
| `6-default-acl` | Privilégios padrão de `public` e os globais | §2.2 |
| `6b-config-role` | Configuração (`ALTER ROLE ... SET`) de `anon`, `authenticated` e `authenticator`, um parâmetro por linha | O `statement_timeout` deles protege a API pública, e vem no arquivo de papéis, em que a §5.4 comenta linha. Iguais no local, num projeto novo da nuvem e em produção (§7.9) |
| `7-trigger` | Triggers do projeto — em tabela de `public`, ou que chamam função de `public` —, com a definição | O `on_auth_user_created` (§2.1), que mora em `auth.users` e chama `public.handle_new_user` |
| `8-funcao` | Funções de `public` pela assinatura, com `security definer`, `search_path`, ACL (dono como `(dono)`), dono e hash da definição | `handle_new_user` roda como o dono |
| `9-constraint` | Toda constraint de `public` pela definição (colunas, `check`, referência, `on delete`) e se foi validada | FK `not valid` não garante as linhas que já estavam lá |
| `A-contagem` | Linhas de `cities`, `profiles`, `quiz_submissions`, `auth.users`, `auth.identities` e do histórico de migrations | O alvo tem de reproduzir os números de antes. Diferença é dado perdido ou sobrando |
| `B-orfao` | Órfãos de toda FK de `public`, `auth`, `storage` e `supabase_functions` | A carga desliga a checagem de FK nos quatro, não só em `public` |
| `B-reverso` | Contas sem identidade, e contas sem perfil | O avesso das FKs, que FK nenhuma vigia |

**A igualdade de contagem depende dos dois retratos da §3.3.** Ela só é prova se o retrato
de antes descreve o mesmo estado que os dumps, e é para isso que a §3.3 tira um retrato
antes e outro depois deles, e exige que sejam idênticos. Sem essa conferência, um cadastro
entre o retrato e o dump de dados faria o comparador recusar uma restauração correta, e
contagem não aceita exceção.

**Depois de `db push` o uso é outro.** Tira-se um retrato antes e outro depois contra o
**mesmo** banco, e o `diff` entre eles é exatamente o que a migration mudou. Isso não é
veredito, e o comparador recusaria com razão: a identidade coincide e as contagens mudam.

### 6.4. O que o retrato não cobre, e se confere à mão

Quatro coisas, e elas fecham a verificação à mão:

1. **Um cadastro novo produz perfil?** Crie uma conta no banco restaurado e confirme que
   nasceu a linha em `profiles`. É o único teste que pega a §2.1 de ponta a ponta — o
   retrato mostra que o trigger existe, não que ele funciona.
2. **A RLS barra o que deve barrar?** Com a chave `anon` do projeto restaurado, um
   `delete` em `profiles` pelo PostgREST tem que responder 401, não 204. É literalmente
   a medição que gerou a `004`.
3. **Sobrou órfão?** A carga de dados roda com a checagem de FK desligada (§5.4), então
   inconsistência entra sem reclamar. Quem conta agora é o retrato, na seção `B-orfao`, sob
   a mesma role e as mesmas conferências da §6.1, e o comparador recusa qualquer órfão. As
   três consultas que ficavam aqui liam `profiles` e `quiz_submissions` direto, e com uma
   role que não contornasse a RLS as três voltavam zero: não havia como distinguir "nenhum
   órfão" de "não enxerguei nada". **Órfão zero, porém, não prova que houve um snapshot
   só.** Um `public` de um instante carregado com o `auth` de outro entra sem órfão nenhum
   (§1, linha 2). Quem reduz esse risco é a quinta conferência da trava do alvo (§5.3): os
   cinco arquivos presentes e batendo com o manifesto que a §3.3 escreveu. Ela fecha o caso
   mais provável — arquivo faltando, completado com o de outro snapshot —, e não prova que
   os cinco saíram de um instante só (§6.5).

   **E se a contagem não for zero: descarte o alvo e refaça a carga.** Esta é a remediação,
   e é a única que este documento admite. Não apague as linhas órfãs:

   - **Órfão é sintoma, não sujeira.** Ele é o único sinal que sobra de uma carga que
     misturou instantes ou perdeu linhas de `auth`. Apagá-lo produz um banco que passa no
     retrato e continua errado — que é a falha silenciosa que este documento inteiro existe
     para caçar.
   - **Não há caminho de exclusão pelo app, e isso é de propósito.** A `004` não dá `delete`
     em `profiles` a papel nenhum do app, porque o perfil some por cascade com a conta; sem
     pai, o cascade não dispara. **Medido** em 16 de setembro de 2026 (§7.5): como
     `authenticated`, o `delete` de um órfão plantado é recusado com `permission denied for
     table profiles`. Quem faz a restauração conecta como `postgres`, que é dono das tabelas
     e apaga a linha sem obstáculo nenhum — e é exatamente por isso que a regra está escrita:
     o que impede a limpeza à mão é esta seção, não o banco. Abrir um caminho de exclusão
     no schema para limpar um alvo defeituoso trocaria um alvo que se descarta de graça por
     uma mudança permanente em produção.
   - **Um órfão de `profiles` é PII viva.** A RLS casa em `auth.uid() = id`, então o dia em
     que nascer uma conta com aquele UUID, o perfil velho volta a ser legível por ela.
   - **O alvo é descartável, e por construção.** A §5.2 manda restaurar em projeto novo, e
     toda passagem parte de um alvo novo (§7.2, passo 5). Refazer custa um projeto; limpar à
     mão custa a confiança no veredito.

   **Se a segunda passagem recusar igual, pare: refazer não é mais remediação.** Descartar o
   alvo resolve órfão que nasce de algo que muda entre uma passagem e outra. Com os mesmos
   arquivos, o mesmo órfão de novo diz que a causa **não está na carga** — está nos
   arquivos ou na plataforma —, e uma terceira passagem só gasta um projeto. Três causas
   possíveis, e nenhuma delas se resolve neste documento:

   - **Órfão que já existe na origem.** A regra do comparador para `B-orfao` é **zero no
     depois**, e não igualdade entre os dois lados: a seção fica fora da comparação, porque
     as FKs de `auth` e `storage` são da plataforma e mudam de versão (§6.5). Um órfão de
     produção é restaurado fielmente e recusado sempre, sem defeito nenhum na carga — e o
     comparador **não aceita** exceção em `B-orfao` (§6.2). Confira no retrato de antes: se
     ele já acusa, é isto.
   - **FK nova na plataforma do alvo**, que o dado antigo viola, sem órfão nenhum no retrato
     de antes porque a FK não existia na origem.
   - **Arquivos que passaram pela trava e não são de um instante só** (§5.3, o que o hash
     não prova).

   Nos três, o caminho é o da §1: a recuperação para, e quem responde por ela decide —
   corrigir a origem, aceitar outra forma de recuperação, ou o backup do painel (§8) —, com
   a decisão escrita no `status.md` antes de qualquer outra carga. **O que não é caminho**
   é mexer no retrato de depois: o comparador o lê como texto, e apagar dele uma linha
   `B-orfao` é mais fácil do que apagar a linha órfã do banco. É a mesma declaração
   arbitrária de sucesso que a §6.2 existe para impedir, feita um passo adiante.

   **Confira antes do incidente.** Se o retrato de antes da §3.3 acusar órfão em qualquer
   linha `B-orfao`, toda restauração daquele snapshot vai parar aqui. É defeito de dado em
   produção, e vai para o `backlog.md` no dia em que aparecer, não no dia em que se precisar
   restaurar. **Em produção isso não foi medido:** o único retrato que existe com zero nas
   29 FKs é o da origem do ensaio local (§7.5), que é o Supabase deste repositório semeado
   com três contas.

4. **A mutação indesejada sumiu?** Se a restauração existe para desfazer algo, confirme
   que aquilo não está mais lá.

### 6.5. O que este artefato não prova

Um retrato aprovado diz que estrutura, privilégio e contagem voltaram como estavam. Não diz
nada disto:

- **O conteúdo das linhas.** A seção A conta, não compara. Um e-mail trocado, um `answers`
  corrompido ou um `recovery_token` ressuscitado mantêm a contagem, e o retrato aprova.
- **Que houve um snapshot só**, pelo motivo do item 3 da §6.4. O manifesto que a trava confere
  (§5.3) diz que os arquivos não mudaram desde a §3.3; os dois retratos de lá dizem que o
  banco não mudou de contagem nem de estrutura durante os dumps. Nenhum dos dois é snapshot
  único do Postgres.
- **O que é da plataforma.** A estrutura de `auth` e `storage` — tabela, coluna, política,
  grant, trigger do próprio Supabase —, a ACL e o dono dos schemas `auth`, `storage`,
  `extensions`, `vault`, `realtime` e `graphql_public`, os privilégios padrão desses
  schemas, e a versão das extensões. Tudo isso muda de uma versão do Supabase para outra, e
  compará-lo recusaria restauração correta. Desses schemas, o retrato lê só os triggers do
  projeto e os órfãos das FKs.
- **Uma FK da plataforma que sumiu.** Os órfãos não se comparam entre os dois lados, então
  FK de `auth` ou `storage` que exista na origem e não no alvo passa sem aviso. As de
  `public` estão em `9-constraint`, e essas se comparam.
- **O dono de objetos fora das seções 1, 1b, 2 e 8:** tabela e função de `auth`, `storage` e
  `extensions`, tipo e sequence fora de `public`.
- **Privilégio sobre parâmetro de configuração** (`pg_parameter_acl`, o que um
  `GRANT SET ON PARAMETER` concede) e **as configurações de role** (`ALTER ROLE ... SET`)
  fora de `anon`, `authenticated` e `authenticator`. O retrato lê só essas três (seção
  `6b-config-role`, desde a Fase I.1), e o arquivo de papéis é feito quase só disso. É o que
  torna aceitável comentar a linha de `log_min_messages` na §5.4 — e também o que faz essa
  linha comentada **não aparecer em lugar nenhum** do veredito, nem qualquer outra que se
  tirasse junto. Quem responde por ela é a cópia conferida por `diff` da §5.4 e a anotação no
  `status.md`, não o comparador.
- **Definição de view, tipo e domínio de `public`, collation de coluna, comentário,
  publicação e event trigger.** Hoje o projeto não cria nenhum desses.
- **O que não mora no banco:** a configuração de auth do painel (§1), a chave-raiz do Vault
  (§7.3, M10), os objetos de Storage (§8) e as variáveis da Vercel.
- **Que o alvo é o projeto certo.** O retrato prova que o alvo não é o banco de origem, mas
  não diz qual é. Isso quem diz é a URL, e o painel.
- **O comportamento.** O retrato mostra que o trigger existe, não que ele dispara, e que a
  política está lá, não que ela barra. Para isso existem os itens 1 e 2 da §6.4.

**Esta é a lista final** — o `C2.3` da issue #30 —, fechada depois do ensaio gerenciado. Ela
mudou duas vezes desde que foi escrita: o `pg_db_role_setting` de `anon`, `authenticated` e
`authenticator` saiu dela e entrou no retrato (§6.3, `6b-config-role`, Fase I.1), e o
ownership no gerenciado — que era justamente o que a §7.2 existia para provar — ficou provado:
o retrato o lê nas seções 1, 1b, 2 e 8, e o comparador o recusa quando diverge sem exceção
declarada antes (§7.9). O resto continua fora **por escolha**: cada item acima diverge
legitimamente entre dois projetos Supabase, e compará-lo recusaria restauração correta.

**E a lista não é o veredito.** O que este documento chama de restauração verificada é o
retrato aprovado **mais** os quatro itens à mão da §6.4. O retrato sozinho, não.

---

## 7. O ensaio — registro

O ensaio tem duas metades, e elas se separam por uma linha clara: **o que depende do que
o CLI emite** corre no local, e é a §7.1; **o que depende do Postgres gerenciado** precisa de
um projeto na nuvem, é a §7.2, e correu duas vezes, com origem sintética — na Fase H (§7.8) e,
depois de corrigida a origem e a identidade, na Fase I.1 (§7.9), onde o comparador aprovou.
As duas metades estão executadas.

As outras subseções são o caminho entre uma e outra. A §7.3 não é metade nenhuma: é o que o
ensaio ia executar, escrito antes de ele correr, com a matriz de divergências contra o guia
oficial. A §7.4 é a primeira execução dela, no local, e registra onde ela quebra; a §7.5 é a
mesma variante corrigida a partir daquilo, repetida até o comparador aprovar — no local, e só
no local. A §7.6 é outra coisa: o que parar as escritas (§5.1) fecha e não fecha, medido no
local. A §7.7 é a revisão da Fase G, e as travas que ela acrescentou, exercitadas.

### 7.1. A metade do CLI — feita em 12 de setembro de 2026

Os três dumps da §3 foram rodados contra o Supabase local, com `--db-url` explícito. O
CLI estava linkado a produção no momento, o que é exatamente o acidente que a §3.3
manda travar: sem o `--db-url`, os comandos teriam ido para a nuvem.

| | |
| --- | --- |
| **Ambiente** | Supabase local (`supabase start`), PostgreSQL 17.6, `pg_dump` 17.6 |
| **Dados presentes** | `cities` = 4, `profiles` = 0, `auth.users` = 0 |
| **Arquivos** | schema 12,3 KB · dados 48,0 KB · papéis 370 B |

**O que ficou provado.** As três perguntas da §2, e as respostas estão lá. Em resumo: o
dump de dados declara tabelas de `auth`, `public`, `storage` e `supabase_functions`,
`auth.users` entre elas; o trigger
`on_auth_user_created` não está no dump de schema; e a carga roda com
`session_replication_role = replica`.

**O que o ensaio corrigiu neste documento** — que é a parte que justifica tê-lo feito:

- a §5.4 mandava desligar o trigger à mão, o que é **desnecessário**;
- a §5.4 previa uma carga que falharia com `23503`, e ela **não falha** — aceita órfão em
  silêncio, que é pior. Daí o item 3 novo da §6.4;
- a §5.5 listava recriar o trigger como conferência; ele é **sempre** necessário;
- a §2.5 tratava a recuperação de contas como incerta. Ela não é.

**Uma segunda passagem, no mesmo dia, mediu o que o contrato da §1 precisava.** Com um
usuário real logado no banco local — signup, sessão, banimento pela API de admin e
recuperação de senha pelo link que chega no Mailpit:

| O que se perguntou | O que se mediu |
| --- | --- |
| O dump de dados carrega sessão? | Sim. `auth.sessions` e `auth.refresh_tokens` são declaradas e emitem `INSERT` linha a linha, junto de `users`, `identities` e `mfa_amr_claims` |
| O refresh token é JWT? | Não. Doze caracteres, sem ponto: valor opaco conferido contra o banco. Trocar a chave de assinatura invalida o **acesso**, não ele |
| Banir apaga sessão? | Não. As linhas de `auth.sessions` e `auth.refresh_tokens` continuam lá; o que muda é a resposta do GoTrue, que passa a recusar o `grant_type=refresh_token` com `user_banned` |
| Conta banida consome o link de recuperação? | Não — `user_banned`, 403 pela API e `error_code=user_banned` no redirect do link do e-mail. A mesma conta desbanida recebe sessão pelo mesmo caminho. **E o e-mail sai mesmo assim**, com o `recovery_token` gravado: o link nasce morto |
| A configuração de auth sai em dump? | Não. Zero ocorrência de `site_url`, `redirect_urls`, `smtp`, `jwt_expiry` ou provedor externo nos dois arquivos — ela só existe no painel |

As quatro primeiras sustentam a ordem da sequência do incidente misto na §1; a última é o
que transforma "anote a configuração de auth" em pré-requisito, e não em conferência.

**E o roteiro de contenção da linha 4 foi percorrido, até onde o local alcança.** O
cenário: uma conta com sessão viva, uma troca de e-mail pendente para o endereço do
"atacante", uma identidade federada `google` e um fator de MFA `verified` plantados — os
dois últimos inseridos direto no banco, porque o enroll de TOTP está desligado no
`config.toml`; o que se mediu aqui é a **persistência** deles, não o fluxo de enroll.

| Passo | O que se mediu |
| --- | --- |
| **1** conter | Banir recusa o `grant_type=refresh_token` com `user_banned` e recusa o consumo do link de recuperação — mas **não apaga** sessão nem refresh token, que voltam a valer quando o banimento cair |
| **2** revogar | O `signOut` global, chamado com a sessão de um usuário, zerou as **duas** sessões dele e não tocou na do outro. Apagar `auth.sessions` e `auth.refresh_tokens` é o que revoga de verdade: o refresh passa a responder `refresh_token_not_found`, inclusive com a conta desbanida |
| **4** devolver a conta | Com o fator de MFA plantado, o reset **não acontece**: a sessão do link é AAL1 e o `PUT /auth/v1/user` responde *"AAL2 session is required"*, com o hash da senha inalterado. Removido o fator, a mesma sequência troca a senha. Identidade federada e `email_change` atravessam a troca de senha intactos |
| **5** reset | Depois do passo 4, o link de recuperação emite sessão e a senha muda; a antiga passa a dar `invalid_credentials`. E o link de troca de e-mail que o "atacante" tinha em mãos morre com a troca de senha — **medido com controle**: a mesma operação, num usuário que não trocou a senha, confirma o novo endereço normalmente |

O que o local não alcança: o passo 3, porque rotação de chave de assinatura e o efeito dela
sobre as chaves do projeto e sobre a Vercel são coisa do gerenciado. Os usuários de teste,
os dumps e as caixas de e-mail foram apagados; o banco local voltou a zero.

**O que esta metade não prova:** nada sobre privilégio, ownership ou role no ambiente
gerenciado. O banco local é justamente o que a §2.4 diz não servir para isso.

**E uma afirmação desta subseção estava errada pela raiz.** Ela dizia que as três perguntas
eram sobre o que o CLI emite, "não sobre o ambiente" — e não é verdade: o que o `pg_dump`
emite de um schema de `supabase_auth_admin` depende do privilégio de quem conecta. Pior, o
que se fez aqui foi **ler** três arquivos `.sql`, e a §5 foi reescrita como se um restore
tivesse acontecido. Ler um arquivo e executá-lo contra um banco são coisas diferentes, e a
conclusão "exclusão em massa é recuperável" (§2.5) saiu da primeira. Era o `C1.1` da issue
#30, e ele tinha propagado daqui para o `backlog.md` e para o `status.md`.

**Fechado por execução, não por redação.** Nas passagens gerenciadas de 16 e 17 de setembro de
2026 (§7.8, §7.9) o dump de dados carregou `auth` inteiro num projeto Supabase novo, a §6.4
criou conta pela API de admin e ela nasceu com perfil, e **a conta restaurada entrou com a
senha de antes** — 200 no login. A recuperação de contas está provada no ambiente que importa,
com a ressalva que vale para tudo neste documento: a origem era sintética, e uma carga de
produção de verdade nunca foi feita.

### 7.2. A metade gerenciada — o procedimento, executado duas vezes

> **Executada duas vezes, e aprovada na segunda.** Na Fase H, em 16 de setembro de 2026,
> contra quatro projetos da nuvem (§7.8): a carga completou, a §6.4 passou e a restauração
> desfez a mutação, mas o comparador **não aprovou** — os privilégios padrão do Supabase local,
> que era a origem, diferem dos de produção e dos de um projeto novo da nuvem, que coincidem
> entre si —, e a execução derrubou uma premissa da identidade do retrato (§6.1). Na Fase I.1,
> em 17 de setembro, com a origem alinhada e a identidade redesenhada, **o comparador aprovou
> as duas passagens** (§7.9). O que está escrito abaixo é o procedimento do ensaio, e é o que
> foi percorrido nas duas; o que cada uma mediu está na subseção dela.

Ela corre contra um projeto Supabase **descartável e gerenciado**. De onde vêm os dados foi
decisão da Fase H, e a decisão foi **origem sintética**: o Supabase local semeado, com produção
entrando só por leitura de catálogo. Os controles abaixo valem para qualquer origem, e mais
ainda no dia em que ela for um dump de produção, com hash de senha e refresh token dentro — o
que nunca foi feito.

**"Nenhum passo altera produção" era asserção, e precisa ser controle (`S8`).** Três coisas
antes do passo 2, e nenhum passo mutante roda sem elas:

```bash
# 1. Nada linkado. Desde a Fase I.2 a §3.3 não linka (M1), mas um link de outra sessão ou de
#    outro trabalho continua valendo: com ele, todo comando mediado pela CLI sem --db-url —
#    db push, db reset --linked — vai para o projeto linkado. Se algo linkou, desfaça e
#    confira. E confira a validade da `cli_login_postgres` depois de cada link (§7.9).
RAIZ=$(git rev-parse --show-toplevel)   # o link mora na raiz do repositório, não na pasta atual
[ ! -e "${RAIZ:?}/supabase/.temp/project-ref" ] || npx supabase --workdir "$RAIZ" unlink
[ ! -e "$RAIZ/supabase/.temp/project-ref" ] && echo "sem link"

# 2. Produção sai do shell depois do dump — a URL, a senha e as duas chaves da API, que a
#    §5.1 lê para conferir o fechamento. Nenhum passo mutante roda numa janela que ainda
#    tenha qualquer uma delas: a service_role abre uma cópia de auth.users e apaga projeto.
unset URL_PRODUCAO SENHA_PRODUCAO SERVICE_ROLE_PRODUCAO ANON_PRODUCAO
unset EMAIL_TESTE SENHA_TESTE JWT_TESTE RT_TESTE UUID_TESTE   # a conta de teste da §5.1
[ -z "${URL_PRODUCAO+x}${SENHA_PRODUCAO+x}${SERVICE_ROLE_PRODUCAO+x}${ANON_PRODUCAO+x}${RT_TESTE+x}" ] && echo "produção fora do shell"
```

O `unset` vale só para esta janela. Outra janela aberta com a §3.3 continua com a URL e a
senha: feche-a antes do passo 2.

**E a terceira: as chaves e a senha do projeto de ensaio não vão para lugar nenhum que
dure.** Nada de `.env*`, nada de Vercel, nada de histórico do shell — lidas com `read -rs`,
como as de produção (§3.2). Com os dados carregados, elas abrem uma cópia de `auth.users`.

1. Dump da origem pela variante da §7.3, e o retrato de antes. A conferência do
   `--use-migra` da §5.5 é contra a origem: roda aqui, antes de a produção sair do shell.
2. Criar o projeto de ensaio e restaurar nele, pela §5 **da §5.2 à §5.6**. A §5.1 fica de
   fora: ela fecha o banco de **produção** para escrita, e o controle 2 acabou de tirar
   produção do shell justamente para que nenhum passo a alcance. Ela é medida à parte — no
   local, na §7.6, e no gerenciado, percorrida inteira num projeto de ensaio na §7.9, com os
   valores trocados como diz o fim desta lista.
3. Verificação da §6 completa, incluindo os quatro itens à mão.
4. **Mutação controlada, no projeto de ensaio** — nunca em produção: criar uma tabela
   descartável, alterar um grant e inserir uma linha marcada.
5. **Apagar o projeto de ensaio e restaurar o mesmo snapshot num projeto novo.** A mutação
   do passo 4 não vai estar lá, e é isso que prova que a restauração *desfaz*, e não só que
   carrega. Nada de novo a rodar: é a §5.2 à §5.5 outra vez, contra um alvo novo, com os
   mesmos arquivos do mesmo `$DATA` — o cofre fica, e só sai no fim.

   **Apagar, não pausar.** Pausar também devolveria a vaga — projeto pausado não conta na
   cota de dois projetos gratuitos ativos —, e é exatamente por isso que a cota não é o
   motivo. O motivo são os dados: projeto pausado continua com eles, e o protótipo
   `incxtmuqqdrsfdpqygoo` está aí para provar. Apagar aqui, e não no fim, faz a destruição
   acontecer no meio do ensaio, onde a conferência do passo 6 roda antes de alguém dar o
   trabalho por encerrado (`S8`).

   **Esta é a única forma que sobrou, e a mudança é da Fase F.** O que estava escrito aqui
   era esvaziar o alvo com `drop schema public cascade; create schema public` e recarregar
   por cima, para não gastar um projeto por passagem. **Executado no local, não completa**
   (§7.4): a recarga bate `23505` nas linhas de `auth`, que o `drop` de `public` não toca, e
   o `cascade` leva junto o trigger `on_auth_user_created`. Consertá-la exigiria esvaziar
   `auth` também — um passo destrutivo que **o contrato da §1, linha 3, não admite em
   produção**, e que nenhuma recuperação real percorreria. Um caminho que só existe para o
   ensaio não prova o procedimento: prova o ensaio. A variante da §7.3 nunca esvaziou alvo
   nenhum (M13), e agora o ensaio também não.

   **Medido em 16 de setembro de 2026**, no ensaio local (§7.5): um segundo alvo novo, o
   mesmo snapshot, e as duas mutações plantadas no primeiro — uma conta criada depois da
   carga e um perfil órfão — não estavam lá. Contagens, ledger e trigger iguais aos da
   origem, e o comparador aprovou.

   O `scripts/trava.sh recarga` era o portão desse caminho, e ficou **sem nenhum chamador**.
   A Fase G decidiu mantê-lo, marcado como tal no cabeçalho do script: não é aval para
   recarregar, e o motivo de ele existir está escrito lá.
6. **Apagar cada projeto de ensaio, e conferir que apagou** — no passo 5 e no fim. É o único
   comando deste documento que apaga um projeto, e apagar leva os backups diários junto, sem
   volta; o ref de produção está na mesma lista, a um copiar-e-colar. Por isso ele vem atrás
   de uma trava, e a conferência é outra trava:

   ```bash
   read -r REF_ENSAIO                              # o ref do projeto de ensaio, do painel
   scripts/trava.sh descartavel "$REF_ENSAIO" &&
   npx supabase projects delete "$REF_ENSAIO"
   scripts/trava.sh apagado "$REF_ENSAIO"
   ```

   A `descartavel` recusa o ref de produção e os proibidos, e exige o ref na lista de
   projetos. A `apagado` exige o ref **fora** da lista — com status nenhum, nem pausado — e só
   aceita a lista se ela funcionou: a CLI com código 0 e o ref de produção aparecendo nela uma
   vez. Sem isso, uma CLI deslogada devolveria lista vazia, e "não está na lista" leria como
   "apagado".

   **O cofre sai só no fim**, pela §5.6, com o `$DATA` do ensaio: dumps, cópias de carga,
   retratos, carimbo, exceções e manifesto, conferidos por contagem. No passo 5 ele ainda é o
   snapshot que o alvo novo vai receber.

   **Rodou contra a nuvem na Fase H (§7.8), quatro vezes.** Como a Fase G as escreveu, as
   duas travas recusavam sempre, porque a CLI fora de terminal lista em JSON e o ref de
   produção sai três vezes; agora elas leem o campo `ref` do `-o json`. A lista mostra projeto
   pausado. Sem terminal, o `projects delete` cancela sem `--yes` — a `apagado` pega isso,
   porque o projeto continua listado.

**E o que da §5.1 só o gerenciado decidia** foi medido à parte, num projeto de ensaio e nunca
em produção — na Fase H em pedaços, e na Fase I.1 como sequência inteira (§7.9). As quatro
perguntas que estavam aqui, e o que elas responderam:

- **a consulta do passo 3** — no ensaio, nenhuma role do app tem `default_transaction_read_only`
  próprio, e o banco traz `app.settings.jwt_exp=3600`;
- **o fechamento pelo `ALTER DATABASE`**, que fecha o GoTrue — mas só depois de derrubar as
  conexões, e a conferência é pela API de admin, não pelo cadastro público, que recusa
  `.invalid` com 400 antes de tocar o banco;
- **a Data API desligada no painel fecha o PostgREST**, com 503, e é a única coisa que fecha;
- **o pooler e o GoTrue seguram conexão**, e ela segue fechada depois da volta: sem derrubar de
  novo, o app voltaria sem login.

A §5.1 já está escrita com isso.

Os comandos da §5.1 trazem a URL, a senha, a chave e o ref **de produção**. No ensaio, cada um
leva os do projeto de ensaio: `URL_DO_ALVO` e `SENHA_ALVO` no lugar de `URL_PRODUCAO` e
`SENHA_PRODUCAO`, as chaves `anon` e `service_role` **do projeto de ensaio** no lugar de
`ANON_PRODUCAO` e `SERVICE_ROLE_PRODUCAO`, o host `<ref-do-ensaio>.supabase.co` no `curl`, e a
trava como
`scripts/trava.sh origem "$URL_DO_ALVO" "$REF_ENSAIO"` — que confere a URL contra o ref do
ensaio. Copiada sem trocar, a trava da origem recusa, porque produção saiu do shell no
controle 2; é essa recusa que impede o fechamento de cair em produção.

O que ficou registrado das duas execuções está na §7.8 e na §7.9: data, versão da CLI, refs
dos projetos de ensaio, duração, o veredito do comparador, e **as correções que o próprio
ensaio impôs a este documento** — que são a parte mais valiosa. A §7.1 já tinha mostrado o
tamanho disso, com quatro afirmações caindo numa tarde; as duas passagens gerenciadas
derrubaram a identidade do retrato, a conferência do fechamento da §5.1 e as duas travas de
projeto, e cada uma delas era procedimento que alguém teria seguido.

### 7.3. A variante candidata, e onde a §5 diverge do guia oficial

> **Escrita como candidata; hoje é o que a §5 faz.** Os fatos marcados como medidos nesta
> subseção vêm de **ler os arquivos** que os comandos geram contra o banco local — não de
> carregá-los num alvo. Foi exatamente a confusão entre as duas coisas que derrubou a §5 da
> primeira vez, e por isso a distinção continua marcada aqui linha a linha. Quem executou a
> variante foi o ensaio: no local, para ver onde ela quebra (§7.4); corrigida e repetida até o
> comparador aprovar (§7.5); e no gerenciado, que é a §7.2, em duas passagens (§7.8, §7.9).
>
> **A §5 absorveu tudo.** A Fase F levou para lá as cinco correções da §7.5 — a linha de papéis
> comentada, os defaults antes do schema, o `-x` no dump de rotina, o passo 5 da §7.2 por alvo
> novo, e o `--use-migra` como conferência. A Fase I.2 levou o resto: a §3.3 sem `supabase link`
> (M1), e a §5.4 numa transação só (M3). **A §5.4 e a variante são hoje a mesma corrente**, e
> onde esta subseção diz "a §5 antes desta subseção", é história, não alternativa viva.

A Supabase publica o procedimento que a §5 construiu à mão: [Backup and Restore using the
CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore),
lido em 12 de setembro de 2026. A variante abaixo é o guia oficial adaptado a este projeto
— cofre, travas de URL e os passos da §5.5 que o guia não conhece. A matriz depois dela
registra cada ponto em que a §5 se afasta do guia, por que se afasta e como cada lado
deve falhar. Descartar a §5 sem medir por que ela falhava perderia justamente a evidência
que o ensaio existe para produzir.

**Medido para esta subseção**, em 12 de setembro de 2026: Supabase CLI 2.111.0,
PostgreSQL e `pg_dump` 17.6, banco local com zero usuários. Todos os comandos de dump da
variante rodaram com `--db-url` apontado para o local. Os arquivos foram inspecionados e
apagados.

#### A variante

```bash
# Origem. Nada de `supabase link`: toda chamada leva a URL explícita (M1), sem senha, e a
# senha vai em PGPASSWORD (§3.2). As duas travas saem com código 1 e PARE: rode-as
# sozinhas, e só siga com "ok".
scripts/trava.sh cofre
PGPASSWORD="$SENHA_PRODUCAO" scripts/trava.sh origem "$URL_PRODUCAO" fwveqgtatklrgfaeamfx

DATA=$(date +%Y%m%d%H%M%S)
# O retrato de antes vem primeiro, e o de conferência fecha o bloco: os dois cercam os dumps (§3.3).
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -q -At -f scripts/verifica-banco.sql > "${COFRE:?}/retrato-$DATA-antes.txt"
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-papeis.sql" --role-only
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-schema.sql"
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-dados.sql" \
  --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-historico-schema.sql" \
  --schema supabase_migrations
PGPASSWORD="$SENHA_PRODUCAO" npx supabase db dump --db-url "${URL_PRODUCAO:?}" -f "${COFRE:?}/dump-$DATA-historico-dados.sql" \
  --use-copy --data-only --schema supabase_migrations
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At -c "select count(*) from vault.secrets"
#    M10: tem de ser 0. Diferente de zero, ou erro: pare antes de qualquer carga.
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -v ON_ERROR_STOP=1 -At -c "select (select count(*) from storage.buckets_vectors) + (select count(*) from storage.vector_indexes)"
#    As tabelas que o -x deixa de fora (§8): tem de ser 0, pelo mesmo motivo.
PGPASSWORD="$SENHA_PRODUCAO" psql "${URL_PRODUCAO:?}" -X -q -At -f scripts/verifica-banco.sql > "${COFRE:?}/retrato-$DATA-conferencia.txt"
cmp "$COFRE/retrato-$DATA-antes.txt" "$COFRE/retrato-$DATA-conferencia.txt" && echo "snapshot coerente"
#    Diferentes: entrou escrita ou DDL durante os dumps. Apague os arquivos deste $DATA e repita.
scripts/trava.sh manifesto "$COFRE/retrato-$DATA-antes.txt"
#    O hash dos cinco, que a trava do alvo confere (§3.3, passo 6; §5.3).

# Alvo: projeto novo. As exceções previstas vão escritas antes daqui (§6.2). A trava da §5.3
# vem encadeada com a carga, e acrescenta a linha do carimbo: se ela fechar, nada carrega.
# Uma transação para papéis, defaults, schema e dados (M3). Com a linha de papéis que a §5.4
# admite tirar, o arquivo é a cópia conferida de lá, `dump-$DATA-papeis-carga.sql`.
R="${COFRE:?}/retrato-$DATA-antes.txt"
PGPASSWORD="$SENHA_ALVO" scripts/trava.sh alvo --carga "$URL_DO_ALVO" "$R" &&
scripts/trava.sh carga "$R" "$COFRE/dump-$DATA-papeis.sql" "$COFRE/dump-$DATA-schema.sql" "$COFRE/dump-$DATA-dados.sql" &&
PGPASSWORD="$SENHA_ALVO" psql \
  --no-psqlrc \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --file "${COFRE:?}/dump-$DATA-papeis.sql" \
  --file scripts/defaults-004.sql \
  --file "${COFRE:?}/dump-$DATA-schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "${COFRE:?}/dump-$DATA-dados.sql" \
  --dbname "${URL_DO_ALVO:?}"

# O histórico, numa transação própria (M6).
scripts/trava.sh carga "$R" "$COFRE/dump-$DATA-historico-schema.sql" "$COFRE/dump-$DATA-historico-dados.sql" &&
PGPASSWORD="$SENHA_ALVO" psql \
  --no-psqlrc \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --file "${COFRE:?}/dump-$DATA-historico-schema.sql" \
  --file "${COFRE:?}/dump-$DATA-historico-dados.sql" \
  --dbname "${URL_DO_ALVO:?}"
```

O `scripts/defaults-004.sql` entra **antes do schema**, e a posição é o achado da Fase F:
sem ele ali, toda tabela que a carga cria herda os privilégios padrão do projeto novo, e o
mesmo arquivo rodado depois não as alcança (M12, §7.4, §7.5).

Depois da carga vem a §5.5 inteira (o trigger `on_auth_user_created`, o final da `004` de
novo — agora para tabela criada fora do dump — e a conferência do `--use-migra`, M7 e M12),
e depois a §6. O `--help` da CLI pede a URI **percent-encoded**, mas com a senha
fora da URL isso não chega à senha, e o usuário do pooler, `postgres.<ref>`, não tem
caractere que precise de codificação.

**A senha saiu do argv.** Com a senha dentro da URL do `--db-url`, a URI inteira ficava na
lista de processos enquanto cada dump rodava. Agora a URL não traz a senha (as regras da
§3.2 recusam URL que traga), e ela vai em `PGPASSWORD`, no ambiente só daquele comando. **Duas coisas não
foram verificadas:** como a CLI repassa a senha ao container do `pg_dump`, e se o caminho
linkado da §3.3 a expõe em algum argv.

**As travas da origem saem com código 1, mas um bloco colado inteiro continua na linha
seguinte assim mesmo**, porque o shell interativo não para em erro. Rode as duas sozinhas e
leia a saída antes de seguir. Na carga esse risco não existe: a trava do alvo está
encadeada com `&&`.

Se o `psql` único falhar, vale a decisão escrita na §5.4: parar. Pelo manual do `psql`,
`--single-transaction` com vários `--file` e `--command` abre um `BEGIN` antes do primeiro
e manda `ROLLBACK` no lugar do `COMMIT` quando algum falha sob `ON_ERROR_STOP` — então o
alvo continua vazio, e a segunda tentativa não precisa de limpeza.

#### A matriz de divergências

A coluna **"por que a §5 era assim"** é honesta: na maioria das linhas a resposta é que a §5
foi escrita sem conhecer o guia. A terceira coluna descreve a §5 como estava antes desta
subseção existir; o que a §3.3, a §5.4 e a §5.5 já absorveram dela está dito na previsão. A **previsão** é o que o ensaio tem de confirmar ou
derrubar, e **quem decide** diz se o local basta ou se é preciso o gerenciado.

| | Ponto | A §5 antes desta subseção | O guia oficial | Por que a §5 era assim | Previsão | Quem decide |
| --- | --- | --- | --- | --- | --- | --- |
| **M1** | Como o dump alcança a origem | §3.3: `supabase link` na produção, dumps pelo projeto linkado | `--db-url` nos dumps, sem link (o guia só linka para o `db diff`, M7) | O link fazia as vezes de trava de projeto (conferir o ref antes) | A §5 deixa o CLI linkado a produção pelo resto do procedimento: foi assim o quase-acidente da §7.1, e é o `S8`. A variante não linka. A conferência do ref da **origem** passa a ser o `scripts/trava.sh origem`, feita sobre a própria URL, e a trava do **alvo** é a da §5.3. A senha, que com `--db-url` iria para o argv, vai em `PGPASSWORD` (§3.2). **Hipótese, não verificada:** o erro do `cli_login_postgres` que o guia documenta sugere que a CLI cria essa role no projeto quando opera por ele — se for assim, o caminho linkado da §3.3 escreve em produção. A frase da §7.2 que dizia "nenhum passo altera o banco de produção" virou, na Fase G, três controles antes do primeiro passo mutante, e o primeiro é não haver link. **Confirmada (§7.8):** `cli_login_postgres` existe em produção, criada pela CLI linkada — o caminho linkado escrevia mesmo lá. **Adotada (Fase I.2):** a §3.3 deixou de linkar, e os cinco dumps dela levam `--db-url`, como aqui. A role tem validade vencida em 8 de setembro de 2026 (§7.9), e a consulta de `rolvaliduntil` depois de cada link ficou escrita no passo 1 da §3.3 | Adotada; a hipótese, confirmada no gerenciado |
| **M2** | Formato e alcance do dump de dados | `INSERT`, sem exclusões | `--use-copy`, com `-x storage.buckets_vectors -x storage.vector_indexes` | Nenhum motivo escrito | **Medido:** as duas tabelas existem no local; o dump `INSERT` as declara, e o `--use-copy` com `-x` não. O guia não diz por que as exclui. No local, o dono das duas é `supabase_storage_admin`, e `postgres` tem `select` mas não `insert` nelas. Previsão: sem `-x`, a carga delas pode colidir ou ser recusada por privilégio, se houver linha (`C1.2`/`S9`). Segunda hipótese: na nuvem a falha pode vir já no **dump**, e aí o dump de rotina da §3.3, que não usa `-x`, também quebra. E `COPY` falha por tabela, não por linha — o que numa transação única dá no mesmo. **Executada (§7.4):** a carga sem `-x` é recusada por privilégio — no `INSERT`, quando há linha; no `COPY`, até com a tabela vazia. **Adotada (Fase F):** o dump de rotina da §3.3, que era `INSERT` sem exclusões, passou a ser `--use-copy` com os dois `-x`, igual a esta linha — um procedimento só. As duas tabelas não são restauráveis por este caminho de jeito nenhum, e a perda foi escrita na §8 | Local para a carga; gerenciado para o dump e para o privilégio |
| **M3** | Quantas transações | Três `psql`, cada um com a sua | Um `psql` para papéis, schema e dados | Nenhum motivo escrito | Na §5, uma falha na carga de dados (a colisão do `C1.2`) deixa papéis e schema **já confirmados** no alvo, e a segunda tentativa exige projeto novo ou limpeza — e limpeza é o `C3.4`. No guia, qualquer falha desfaz tudo. **Executada (§7.4):** confirmada dos dois lados. **Adotada (Fase I.2):** a §5.4 passou a ser esta corrente, pelo guia oficial e pelo que a Fase F mediu no local (§7.5). **No gerenciado ela não foi exercitada:** a §7.8 e a §7.9 carregaram pela forma por arquivo, que era a §5.4 daquele dia — o que a nuvem exercitou foi a ordem dos arquivos, não a contagem de transações | Ensaio local |
| **M4** | Papéis | Carga à parte, com previsão de `42710 role already exists` | Carregados junto, com um erro conhecido: `permission denied to grant role "postgres"` na linha `GRANT "postgres" TO "cli_login_postgres" ...`, que o guia manda comentar | A §5 supôs `CREATE ROLE` no dump | **Medido:** zero `CREATE ROLE`. O arquivo local tem `SET default_transaction_read_only = off`, três `ALTER ROLE` (`anon`, `authenticated`, `authenticator` com `statement_timeout`), `GRANT SET ON PARAMETER "log_min_messages" TO "supabase_realtime_admin"` e `RESET ALL`. Não tem a linha do `cli_login_postgres` — a role só existe onde a CLI fez login, então ela deve aparecer no dump da nuvem. Previsão: as linhas candidatas a recusa para `postgres` são o `GRANT SET ON PARAMETER` e a do `cli_login_postgres`. É o `C3.3`: a decisão segura, parar, está na §5.4. **Executada (§7.4):** o `GRANT SET ON PARAMETER` é recusado, e o resto do arquivo o projeto novo local já tem. **Resolvida (Fase F):** comentar essa linha, e só ela, virou o terceiro caso admitido da §5.4 — os outros dois vêm do guia, este veio da medição. Com ela comentada, a carga inteira passa. O arquivo da nuvem continua não lido, e o que ele recusar não está coberto | Local para o arquivo local; gerenciado para o da nuvem |
| **M5** | `session_replication_role = replica` | Confia na primeira linha do dump de dados | `--command` explícito entre o schema e os dados | Medido que a linha está no dump (§2) | **Medido:** a linha continua sendo a primeira também no dump `--use-copy`, e no de histórico. O `--command` do guia é redundante com o arquivo — a diferença está no ponto de falha, se o `SET` for recusado (`C1.3`): na §5, depois de papéis e schema já confirmados (M3); no guia, antes de qualquer dado, e tudo volta | Gerenciado — `C1.3` só se prova lá |
| **M6** | Histórico de migrations | Não existia (`C4.1`) | Dump próprio `--schema supabase_migrations`, schema e dados, num `psql` à parte | A §5 não sabia do ledger | **Medido:** zero ocorrência de `supabase_migrations` nos dumps de schema e de dados. O de histórico traz `CREATE SCHEMA IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, e um `ADD CONSTRAINT "schema_migrations_pkey" PRIMARY KEY` **sem** `IF NOT EXISTS`; o de dados traz as cinco versões por `COPY`, e a tabela tem três colunas — `version`, `statements` (o texto das migrations, que já está no repositório) e `name`; nenhuma identifica conta. Os dois arquivos já entraram na §3.3 (3b) e na §5.5. Previsão: num alvo que já tenha o ledger com chave primária, o `ADD CONSTRAINT` falha e a transação volta. Projeto novo da nuvem não tem ledger antes do primeiro `db push`; **o local tem**, porque o `supabase start` aplica as migrations (ver o fim desta subseção). **Executada (§7.4):** confirmada, com `multiple primary keys for table "schema_migrations" are not allowed` | Ensaio local, com alvo sem migrations aplicadas |
| **M7** | Objetos em `auth` e `storage` criados pelo projeto | Recria o trigger `on_auth_user_created` copiando da migration `002` (§5.5) | `supabase db diff --linked --schema auth,storage` com link no projeto **antigo**, e restaurar à parte | A fonte versionada existe, e é exata | **Os dois não dão no mesmo.** O `db diff` compara o banco com as migrations do repositório (`--help`: *"Diffs local migration files against the linked project"*). O trigger nasce na `002`, existe dos dois lados, e o `diff` não o emite — seguindo só o guia, **o trigger continua faltando**. O `diff` pega só o que foi criado fora de migration, pelo painel, que a §5 não vê: é complemento, não substituto. A variante mantém a §5.5. O caminho do guia linka a produção (M1), mas a CLI instalada aceita `--db-url` no `db diff` — **não exercitado**. **Medido:** o dump de schema não tem trigger nenhum em `auth`. **Executada (§7.4):** com `--db-url`, o motor padrão (`pg-delta`) não pegou uma política criada fora de migration, e o `--use-migra` pegou. **Adotada (Fase F):** o `--use-migra` entrou na §5.5 como **conferência que alguém lê**, nunca como SQL que se aplica ao alvo. Medida em 16/09/2026 contra o local: `No schema changes found`, que é o esperado hoje. O passo custa um banco-sombra e alguns minutos | Ensaio local, para o complemento |
| **M8** | Extensões e webhooks | A §2.3 diz que o projeto novo não traz a extensão; a §5.5 manda conferir `postgis` **depois** da carga | Habilitar extensões não padrão e webhooks **antes** da carga | A §2.3 foi escrita pelo schema, sem ler o dump | **Medido:** o dump de schema traz `CREATE EXTENSION IF NOT EXISTS` para `pg_net`, `pg_stat_statements`, `pgcrypto`, `postgis`, `supabase_vault` e `uuid-ossp`. Previsão: no local passa; no gerenciado, `CREATE EXTENSION` dentro da carga pode ser recusado para `postgres`, e a transação inteira volta. Webhooks: nenhuma migration os usa | Gerenciado |
| **M9** | Ownership `supabase_admin` | Silêncio | Se der erro de permissão, comentar `ALTER ... OWNER TO "supabase_admin"` no schema | A §5 não sabia | **Medido:** no dump local, zero linhas `OWNER TO "supabase_admin"` — todo `OWNER TO` é `"postgres"`. Previsão: não aparece no local; pode aparecer no dump da nuvem. Comentar a linha muda o dono do objeto para quem carregou o dump. Quando esta linha foi escrita, o retrato só via isso de viés, pela ACL, e só em `public`. Hoje ele lê o dono de schema, de extensão, e de relação e função de `public` (§6.3), e o comparador só aceita a troca se ela estiver declarada antes, no arquivo de exceções (§6.2). Dono de objeto fora dessas seções continua invisível (§6.5). Por isso a §5.4 só admite comentar no ensaio, e só a linha que falhou, com anotação | Gerenciado |
| **M10** | Vault e chave-raiz | Silêncio | Copiar a chave-raiz do projeto antigo para o novo **antes** de pausar ou apagar o antigo | A §5 não sabia | **Medido:** `supabase_vault` instalada no local, `vault.secrets` com zero linhas; nenhuma migration usa vault. Previsão: se produção tiver segredo, ele volta cifrado e ilegível, e a chave some com o projeto velho — que a §1 manda apagar num incidente de comprometimento. Por isso a contagem entrou na §3.3, com a instrução de não apagar nem pausar projeto sem resolver o que não der zero, e na variante, com a ordem de parar antes da carga; e a chave-raiz entrou na lista do que anotar antes de apagar o projeto (§1). **Com uma ressalva:** num incidente de comprometimento, copiar a chave-raiz leva ao alvo segredos possivelmente vazados, sob a mesma chave — ali eles são para rotacionar, não para migrar | Leitura em produção — metadado, sem restauração |
| **M11** | Publicações do Realtime | Silêncio | Reabilitar as publicações das tabelas que as usavam | A §5 não sabia | **Medido:** a publicação `supabase_realtime` existe; o dump de schema só traz `ALTER PUBLICATION ... OWNER TO "postgres"`; nenhuma migration põe tabela nela. Não se aplica hoje, e vira passo no dia em que uma tabela entrar | Não se aplica |
| **M12** | Default privileges | Roda o final da `004` sempre (§5.5) | Silêncio | Medido na §2.2: o dump só traz `GRANT` | O guia sozinho entrega o alvo com os defaults do projeto novo. A variante mantém o passo da §5.5. **Executada (§7.4):** não basta — as tabelas que a carga cria já nascem com os defaults do projeto novo, e o passo da §5.5, rodado depois, não as alcança. **Resolvida (Fase F):** o mesmo arquivo, agora `scripts/defaults-004.sql`, passou a rodar **também antes do schema**, na §5.4 e na variante. Medido em 16/09/2026 (§7.5): os 36 grants a mais sumiram, o alvo saiu com os mesmos cinco grants da origem, e o default de tabela de `public` voltou a ter só o dono | Gerenciado, para o estado de um projeto novo |
| **M13** | Recarregar o mesmo alvo | O ensaio da §7.2 esvazia com `drop schema public cascade; create schema public` e recarrega | Sempre projeto novo | Provar que a restauração desfaz sem criar um projeto por passagem | É o `C3.4`. **Medido:** o dump de schema traz `GRANT USAGE ON SCHEMA "public"` para `postgres`, `anon`, `authenticated` e `service_role` — a previsão de que `anon` e `authenticated` ficariam sem alcançar tabela nenhuma pode não se confirmar, porque a recarga devolve o `USAGE`. O que o `drop` leva e a recarga não devolve: o `REVOKE` da `004` (M12) e as regras de default do `supabase_admin` em `public` (issue #31). A variante não esvazia: toda passagem é contra um alvo novo. **Executada (§7.4):** o `USAGE` volta, e o `REVOKE` da `004` também; o dono de `public`, o `USAGE` de `PUBLIC`, as regras do `supabase_admin` e o trigger `on_auth_user_created` não voltam. **Encerrada (Fase F):** o `C3.4` deixa de ter caso de uso. O passo 5 da §7.2 era o único lugar que esvaziava alvo, e passou a ser "alvo novo, projeto anterior apagado" — o mesmo que a variante sempre fez. Ninguém recarrega alvo carregado neste documento | Ensaio local |
| **M14** | Conexão | §3.2: a URI do painel | *Session pooler* por padrão; direta só com IPv6 ou com o add-on de IPv4 | A §3.2 não distinguiu os dois | Pelo pooler, o usuário da URI é `postgres.<ref>` e a conexão passa por um intermediário. A trava da §5.3 e a identidade do retrato já não dependem do endereço: leem o identificador do cluster (§6.1), e a trava acha o ref nas duas formas de URI. Duas coisas ainda não foram medidas (§6.1): se `pg_control_system()` é legível pelo pooler, com a role do gerenciado, e se dois projetos têm identificadores de cluster diferentes. Se a leitura falhar, as duas recusam (`cluster=?`). Se os identificadores forem iguais, as duas recusam toda restauração real. Nos dois casos a falha é para o lado seguro, mas trava o procedimento. A direta pode nem conectar sem IPv6 | Gerenciado |

**Fora da matriz, por não se aplicarem hoje:** papéis customizados com `LOGIN` (nenhuma
migration cria role), Edge Functions (o projeto não tem) e objetos de Storage (não há bucket
— §8).

#### O que o ensaio local precisa saber antes de começar

- **O alvo local não pode ter as migrations aplicadas.** O `supabase start` e o `db reset`
  aplicam as cinco. Um alvo assim já tem `public` inteiro e o ledger com chave primária: o
  dump de schema usa `CREATE TABLE IF NOT EXISTS`, então passa pelas tabelas e falha na
  primeira constraint que já existe, e o histórico falha no `ADD CONSTRAINT` (M6) — e a falha não diria
  nada sobre o procedimento, só sobre o alvo. O alvo precisa ser o que um projeto novo é:
  com `auth` e `storage` do Supabase, e sem nada deste repositório.
- **O comparador precisa do carimbo, e a trava exige nomes.** O retrato de antes tem de se
  chamar `retrato-<DATA>-antes.txt`, e o comparador só roda com o carimbo que a trava do alvo
  grava ao lado dele. Uma passagem que carregue sem a trava não tem veredito.
- **A trava do alvo é o critério de "limpo".** O `scripts/trava.sh alvo` recusa alvo com
  relação em `public`, conta em `auth.users` ou migration no histórico, e recusa também
  alvo sem `auth.users` (§5.3). O banco `postgres` do `supabase start` não passa, porque
  tem as migrations aplicadas.
- **O alvo não pode ser outro banco no mesmo cluster da origem.** Para a trava e para o
  comparador, dois bancos do mesmo cluster são bancos diferentes, porque o `oid` distingue
  um do outro. Mas eles não servem de alvo, por dois motivos:
  1. **O banco novo nasce sem `auth` e sem `storage`.** O GoTrue e o Storage do Supabase
     local criam seus schemas só no banco `postgres`, e a trava recusa alvo sem
     `auth.users`. Criar `auth.users` à mão, como fez o teste da trava na §5.3, faz a trava
     passar, mas não reproduz o bookkeeping de um projeto novo, que é justamente o que o
     `C1.2` precisa encontrar.
  2. **Papel é do cluster, não do banco.** O arquivo de papéis traz `ALTER ROLE ... SET`
     sem `IN DATABASE` (medido no dump local, 12 de setembro de 2026: os três
     `statement_timeout` de `anon`, `authenticated` e `authenticator`), e carregá-lo num
     segundo banco altera as roles da origem também.
     O ensaio mudaria o banco que depois serve de referência.

  O alvo tem de ser **outro cluster**: um segundo Supabase local, noutro container e noutras
  portas, e sem as migrations deste repositório. Um `supabase start` noutro diretório, com
  `project_id` e portas próprias no `config.toml` e sem `supabase/migrations`, parecia o
  caminho, e **é**: verificado na §7.4, e montado por `scripts/ensaio-local.sh alvo sobe`.
  Com uma condição que só a execução mostrou: as imagens do alvo têm de ser as da origem.
- **A origem local precisa ter forma.** Hoje o banco local tem zero usuários, zero perfis e
  zero submissões. Uma carga que não tem linha de `auth.users` não testa o `C1.2`. O
  `scripts/ensaio-local.sh origem semeia` dá essa forma, e o `origem limpa` a tira.
- **Nenhuma linha acima vira "funciona" no local.** M5, M8, M9, M10, M12 e M14 só se decidem
  no gerenciado.

### 7.4. A variante executada no local — onde ela quebra

> **Caracterização, não validação.** Esta subseção registra a primeira execução da variante
> da §7.3 contra um alvo de verdade, em 13 de setembro de 2026, deixando cada passo falhar onde
> falha. Nada aqui diz "funciona", e nenhuma passagem foi aprovada pelo comparador. A §5 não
> mudou por causa dela: o que segue é a evidência que a correção do procedimento vai usar —
> e usou, na §7.5, que é onde essas quebras viraram correções e o comparador aprovou.

#### O ambiente

| | |
| --- | --- |
| **CLI** | Supabase CLI 2.111.0 |
| **Origem** | O Supabase local deste repositório, com as cinco migrations, no papel de produção: `URL_PRODUCAO=postgresql://postgres@127.0.0.1:54322/postgres`, e `scripts/trava.sh origem` com `local` |
| **Forma da origem** | `scripts/ensaio-local.sh origem semeia`: três contas pela API de admin do GoTrue, duas delas com login. Deu 3 `auth.users`, 3 `auth.identities`, 2 `auth.sessions`, 2 `auth.refresh_tokens`, 3 `profiles` (pelo trigger) e 3 `quiz_submissions`, além do log de auditoria que o banco já tinha |
| **Alvo** | `scripts/ensaio-local.sh alvo sobe`: um segundo `supabase start`, noutro diretório fora do repositório, com `project_id` e portas próprias (55322) e sem `supabase/migrations`. É outro cluster, com `auth` e `storage` do Supabase e sem ledger |
| **`psql`** | O host Windows não tem. `scripts/ensaio-local.sh shim` grava um `psql` que repassa ao do container do cluster certo, escolhido pela porta da URL, e copia para dentro dele os arquivos de `--file` |
| **Cofre** | Fora do repositório, fechado por `scripts/trava.sh cofre` |

**Montar o alvo como outro cluster funcionou.** Era o passo que a §7.3 deixava sem verificação.
O alvo sobe em cerca de 45 segundos, com identificador de cluster diferente do da origem. Tem
`auth.users` e as tabelas de `storage`, e não tem o schema `supabase_migrations`. A trava do
alvo o aceitou vazio e gravou o carimbo.

```bash
scripts/ensaio-local.sh alvo sobe "$ALVO"    # $ALVO: absoluto, novo ou vazio, fora do repositório
scripts/ensaio-local.sh origem semeia
scripts/ensaio-local.sh shim "$BIN"          # $BIN: absoluto, fora do PATH
(
  export PATH="$BIN:$PATH"                   # só nesta subshell
  # ... a variante da §7.3, com as duas URLs locais ...
)
scripts/ensaio-local.sh origem limpa
scripts/ensaio-local.sh alvo desce "$ALVO"   # derruba containers e volumes, e apaga o que o sobe criou
```

#### A primeira quebra foi do ambiente, e ela é o `C1.1`

**O alvo local nasceu mais velho que a origem.** O checkout linkado a produção grava em
`supabase/.temp` as versões dos serviços do projeto remoto, e o `supabase start` da origem sobe
com elas. O alvo, sem link, subiu com as imagens padrão da CLI:

| Serviço | Origem | Alvo com as versões da CLI |
| --- | --- | --- |
| `postgres` | 17.6.1.166 | 17.6.1.156 |
| `gotrue` | v2.196.0 | v2.194.0 |
| `storage-api` | v1.73.1 | v1.67.20 |

Com esse alvo, a carga passou pelo schema e pelas tabelas de `auth` e de `public`, e parou em
`storage.buckets`: `column "versioning_status" of relation "buckets" does not exist`. **A
tabela não tinha linha nenhuma.** O `COPY` leva a lista de colunas da origem, e ela é conferida
contra a tabela do alvo antes de qualquer linha. É o mecanismo do `C1.1`: o DDL de `auth` e de
`storage` nunca é restaurado, e o dump de dados só entra num alvo cuja plataforma tenha as
colunas da origem.

No local o sentido é o inverso do provável na nuvem, onde o projeto novo tende a ser o mais
novo. Ali, uma coluna acrescentada que aceite nulo ou tenha default não deveria quebrar a
carga; uma `not null` sem default, removida ou renomeada, sim. Nenhum desses casos foi medido. Por padrão, o `alvo sobe` passou a fixar no alvo as
imagens que a origem está rodando. Todas as passagens abaixo, salvo a 1 e a 2, usam esse alvo.

#### As passagens

Dois desvios foram declarados antes de rodar, e só para alcançar a quebra seguinte. Nenhum dos
dois é procedimento. **D1:** carga sem o arquivo de papéis. **D2:** recarga com um dump de dados
só de `public`, tirado da mesma origem, com o retrato de conferência idêntico ao de antes.

| # | Alvo | O que rodou | Onde parou |
| --- | --- | --- | --- |
| **1** | Versões da CLI | A variante inteira | Papéis, linha `GRANT SET ON PARAMETER "log_min_messages" TO "supabase_realtime_admin"`: `permission denied for parameter log_min_messages` |
| **2** | Versões da CLI | A variante, com D1 | Dados, `storage.buckets`, pela coluna que o alvo não tinha |
| **3** | Versões da origem | A variante inteira | Papéis, com o mesmo erro da 1 |
| **4** | Versões da origem | A variante com D1, o histórico e a §5.5 | Não parou: as três cargas saíram com 0. O comparador **recusou**, com 36 grants a mais (ver abaixo) |
| **5** | O da 4, carregado | O passo 5 da §7.2: `trava.sh recarga`, `drop schema public cascade`, e a carga de novo | Dados, `auth.audit_log_entries`: `23505 duplicate key`. A transação voltou, e o `public` ficou vazio |
| **5b** | O mesmo | A recarga com D2, e o retrato | Não parou. O comparador **recusou**, com 14 divergências |
| **6** | Novo, contra um snapshot com uma linha plantada em `storage.buckets_vectors` | Três cargas: a variante com D1 e um dump `--use-copy` sem `-x`; a §5.4 como escrita; e a §5.4 com D1, com o dump de rotina da §3.3 | Nas duas com D1, dados: `permission denied for table buckets_vectors`. Na §5.4 como escrita, papéis, com o erro da 1 |

As cargas cronometradas levaram de 3 a 5 segundos, com a trava, e cada dump, uns 4.

#### O que se confirmou, o que caiu, e o que fica para o gerenciado

| Previsão | Resultado no local |
| --- | --- |
| **`C3.3` / M4** — papéis recusados para `postgres` | **Confirmada**, na linha do `GRANT SET ON PARAMETER`. Os três `ALTER ROLE` passaram. E o arquivo não traz nada que o alvo já não tenha: `statement_timeout` de `anon`, `authenticated` e `authenticator`, e a ACL de `log_min_messages`, são idênticos no projeto novo. **No local, carregar o arquivo de papéis só consegue falhar.** O arquivo da nuvem, com o `cli_login_postgres`, fica para o gerenciado |
| **M3** — uma transação ou três | **Confirmada dos dois lados.** Na variante, toda falha deixou o alvo vazio, e a trava do alvo o aceitou de novo. Na §5.4, o schema ficou confirmado e os dados falharam. Na segunda tentativa a trava do alvo recusou ("3 relações em public"), e sem a trava a carga bateu `relation "cities_name_state_key" already exists`. A corrente `&&` da §5.4 funcionou: com os papéis falhando, o schema nem rodou |
| **`C1.2`** — colisão com as linhas próprias do projeto novo | **Caiu no local.** O dump de dados não traz `auth.schema_migrations` nem `storage.migrations`, e as outras tabelas de `auth` e `storage` nascem vazias. As 160 linhas do log de auditoria, as contas, as sessões e os refresh tokens entraram sem `23505`. Projeto novo da nuvem pode ter linha própria: gerenciado |
| **`S9`** — a recarga de §7.2 bate em índice único | **Confirmada**, em `auth.audit_log_entries`, a primeira tabela de `auth` do arquivo. `session_replication_role = replica` não desliga índice único, e o `drop` de `public` não toca `auth` |
| **`C1.1`** — conta restaurada autentica? | **Metade confirmada, metade caiu.** O conjunto de colunas é o de cima: alvo de outra versão recusa a carga. Com versões iguais, **a conta restaurada entra com a senha dela** pelo GoTrue do alvo (senha errada dá 400), porque `auth.identities` veio junto. E **o refresh token restaurado foi trocado por sessão**, com 200. Não é propriedade desejável: é o risco que a §1 descreve, agora medido, e é por ele que apagar `auth.sessions` e `auth.refresh_tokens` antes do reaponte, no incidente de duas linhas, é obrigatório |
| **`C1.3`** — `SET session_replication_role` sem superusuário | **Passou, e agora se sabe por quê.** O parâmetro é de contexto `superuser`. `postgres` é membro de `supabase_privileged_role`, e o `supautils` libera o parâmetro para esse papel em `supautils.privileged_role_allowed_configs`. `authenticated` recebe `permission denied`. Se o gerenciado tem a mesma configuração, só ele diz |
| **M2** — tabelas de vetor sem `-x` | **Confirmada, com fixture, e o `COPY` falha mesmo sem linha.** Com uma linha em `storage.buckets_vectors`, o `postgres` recebe `permission denied for table buckets_vectors` tanto no `INSERT` do dump de rotina da §3.3 quanto no `COPY`. O dump `--use-copy` emite `COPY` também para tabela vazia, e o privilégio é conferido antes da primeira linha: um `COPY` em `storage.vector_indexes`, com zero linhas, foi recusado igual. O dump de `INSERT` não emite comando para tabela vazia, e só quebra quando há linha. Com o `-x` da variante, as duas tabelas nem vão para o arquivo. Se o dump da nuvem falha antes, fica para o gerenciado |
| **M6** — histórico em alvo que já tem ledger | **Confirmada.** No alvo sem ledger, o histórico entrou e a contagem bateu 5. Carregado de novo, falhou em `multiple primary keys for table "schema_migrations" are not allowed` |
| **M7** — o `db diff` como complemento | **Depende do motor.** Uma política em `storage.objects`, criada na origem fora de migration, **não** saiu em `supabase db diff --db-url ... --schema auth,storage` com o motor que a CLI usou por padrão, o `pg-delta` (o `config.toml` deste repositório liga `[experimental.pgdelta]`): "No schema changes found", nas duas vezes. Com `--use-migra`, o mesmo comando a emitiu inteira, como `create policy`. O complemento existe, mas só com o motor escolhido de propósito. O `--linked` não foi testado, porque liga a CLI a produção |
| **M13 / `C3.4`** — o que o `drop schema public cascade` leva | **A previsão do `C3.4` caiu, e a lista do M13 estava incompleta.** A recarga devolve o `USAGE` de `anon`, `authenticated` e `service_role`. Não devolve o dono (`pg_database_owner` vira `postgres`), o `USAGE` de `PUBLIC`, as três regras de default do `supabase_admin` (issue #31) e **o trigger `on_auth_user_created`**, que o `cascade` leva junto com `public.handle_new_user`. O `REVOKE` da `004` não se perde: o `drop` apaga as regras de default de `public` inteiras, e a recarga devolve só as do dump, em que a de tabela tem só o dono |
| **O trio retrato-trava-comparador** | **Julgou uma carga de verdade pela primeira vez, e recusou as duas que completaram.** A trava do alvo aceitou o alvo vazio e gravou o carimbo, e depois recusou o alvo carregado. Na passagem 4, contagens, órfãos e `B-reverso` bateram. As 36 divergências eram reais, e nenhuma estava prevista |
| **O `cmp` dos dois retratos da §3.3** | Idênticos nos dois snapshots, pela conexão direta. Pelo pooler segue não medido |

#### O que ninguém tinha previsto

**1. A carga entrega às tabelas os defaults do projeto novo.** O projeto novo local nasce com
esta regra de default em `public`:

```
6-default-acl|public|postgres|tipo=r|[postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=Dxtm/postgres]
```

O `CREATE TABLE` do dump herda essa regra, e os `GRANT` do dump só acrescentam. As três tabelas
saíram com `TRUNCATE`, `REFERENCES`, `TRIGGER` e `MAINTAIN` para `anon`, `authenticated` e
`service_role`: 36 linhas de `4-grant` que a origem não tem. **O final da `004`, que a §5.5
manda rodar depois da carga, não conserta isso.** Ele muda a regra para as tabelas futuras e não
toca nas que a carga já criou. O comparador recusou a passagem 4 inteira por essas linhas.

Na passagem 5b a mesma carga não produziu grant a mais, porque o `drop` tinha apagado a regra de
default antes do `CREATE TABLE`. É a pista para a correção: **ajustar os defaults antes do
schema**, e não depois. O caminho não foi percorrido.

**Esses grants não são inofensivos, e não viram exceção.** O PostgREST não expõe `TRUNCATE`
nem `LOCK`, e o `delete` de `anon` em `profiles` continuou dando 401 — mas o 401 mede o
`DELETE`, não o que sobrou. `TRUNCATE` ignora RLS, e `MAINTAIN` inclui `LOCK TABLE`: valem para
qualquer SQL executado como `anon` ou `authenticated`, como uma função `security invoker`. O
comparador os recusou com razão, e declará-los no arquivo de exceções para fazer passar seria
recriar a classe de erro da `004`.

**2. O passo 5 da §7.2 derruba o trigger que a §5.5 recria.** "`drop schema public cascade` não
toca `auth`" vale para as linhas, e não para o trigger `on_auth_user_created`, que mora em
`auth.users` e depende de função de `public`. Uma recarga por esse caminho precisa da §5.5 de
novo.

**3. As versões do Supabase local seguem o projeto linkado**, e não a CLI. Ver acima.

**4. O comparador pegou a mistura de instantes.** Uma conta criada no alvo depois da carga, no
teste de cadastro da §6.4, sobreviveu ao `drop` de `public` e perdeu o perfil na recarga. O
retrato a acusou em `A-contagem` e em `B-reverso|auth.users|sem-perfil`. É, em miniatura, o
cenário da linha 2 da §1: `public` de um instante e `auth` de outro.

#### O que a §6.4 mediu à mão, na passagem 4

Um cadastro novo pelo GoTrue do alvo produziu perfil, pelo trigger recriado na §5.5. O `delete`
de `anon` em `profiles` pelo PostgREST respondeu 401, e as contagens não mudaram. A mutação
controlada da passagem 5 (tabela descartável e grant de `insert` a `anon` em `cities`) não
sobreviveu ao `drop`. A linha marcada que devia ir com ela foi recusada por `not null` em
`cities.state`, e não entrou.

#### O que o local não decide

`C1.3` definitivo, o arquivo de papéis da nuvem (M4), `CREATE EXTENSION` na carga do gerenciado
(M8: no local, a carga criou o `postgis`), ownership (M9), Vault (M10), os defaults de um projeto
novo da nuvem (M12), o pooler (M14) e a direção das versões entre produção e projeto novo.

**Limpeza.** O `origem limpa` devolveu a origem a zero contas, zero perfis e zero submissões,
e o log de auditoria às 155 linhas que já tinha antes do ensaio. A linha de vetor e a política
plantada foram apagadas, com contagem zero conferida depois. O alvo foi derrubado pelo
`alvo desce`, sem sobra de container nem de volume, e o cofre, com dumps, retratos e carimbos,
foi apagado.

### 7.5. A variante corrigida — o que o local passou a aprovar

> **Aprovada no local, e só no local.** O comparador deu veredito positivo, e os quatro
> itens da §6.4 passaram. Isso quer dizer que o procedimento funciona contra um segundo
> Supabase local — não que ele funcione contra o gerenciado. `C1.3`, ownership, `CREATE
> EXTENSION` na carga, Vault, pooler e o arquivo de papéis da nuvem continuam sem prova, e a
> §7.2 ficou para a Fase H (§7.8). A redação definitiva da §5 saiu na Fase I.2, e é o texto
> de hoje.

Feita em 16 de setembro de 2026, com a CLI 2.111.0 e PostgreSQL 17.6. Nada tocou a nuvem.

#### O que mudou no procedimento, e por quê

Cinco correções, todas nascidas do que a §7.4 mediu. As decisões de desenho foram do
mantenedor, e estão no comentário de fechamento da fase.

| # | O que quebrava (§7.4) | O que passou a valer |
| --- | --- | --- |
| **1** | O arquivo de papéis aborta a carga inteira em `GRANT SET ON PARAMETER "log_min_messages"`, sempre | Comentar essa linha, e só ela, virou o **terceiro caso admitido** da §5.4. Os outros dois vêm do guia oficial; este veio da medição |
| **2** | As tabelas carregadas herdam os defaults do projeto novo — 36 grants a mais —, e o passo da §5.5 rodado depois não as alcança | O `scripts/defaults-004.sql` roda **antes do schema** (§5.4, e na variante da §7.3). A §5.5 continua rodando o mesmo arquivo depois, agora para tabela criada fora do dump |
| **3** | O dump de rotina da §3.3 é `INSERT` sem exclusões, e a carga das tabelas de vetor é recusada por privilégio | A §3.3 passou a usar `--use-copy -x storage.buckets_vectors -x storage.vector_indexes`, igual à variante. Um procedimento só, e a perda escrita na §8 |
| **4** | O passo 5 da §7.2 esvazia o alvo e recarrega, e não completa: `23505` em `auth`, e o `cascade` leva o trigger | Passou a ser **alvo novo, projeto anterior apagado**. Consertar a recarga exigiria esvaziar `auth`, que o contrato da §1, linha 3, não admite em produção |
| **5** | Objeto criado pelo painel não está em migration nem em dump, e o motor padrão do `db diff` não o vê | O `--use-migra` entrou na §5.5 como **conferência que alguém lê**, nunca como SQL que se aplica |

E uma sexta, que não vem da §7.4 e sim do `S4`: a trava do alvo ganhou a **quinta
conferência**, que é sobre os arquivos e não sobre o banco — os cinco dumps do `$DATA` têm
de estar no cofre, e não vazios (§5.3). A remediação para órfão passou a estar escrita na
§6.4, item 3, e ela é descartar o alvo, nunca apagar as linhas.

#### O ambiente

Origem: o Supabase do repositório, na porta 54322, `cluster=7683658533009788967`, com as
imagens de produção que o checkout linkado fixa. Semeada pelo `ensaio-local.sh origem
semeia`: 3 contas, 3 identidades, 2 sessões, 2 refresh tokens, 3 perfis, 3 submissões, e o
log de auditoria em 160 linhas.

Alvo: `sportify-ensaio-alvo`, na porta 55322, montado pelo `alvo sobe` com as imagens da
origem. **Dois deles**, um por vez: `cluster=7686171698688237606` e, depois de derrubado o
primeiro, `cluster=7686173370534993958`.

Snapshot: `$DATA = 20260916133355`, cinco dumps e os dois retratos. O `cmp` dos retratos de
antes e de conferência deu idêntico, e `vault.secrets` deu 0.

#### As passagens

| # | Alvo | O que rodou | Resultado |
| --- | --- | --- | --- |
| **1** | 1 | A variante corrigida, com o arquivo de papéis **como saiu do dump** | Parou em `permission denied for parameter log_min_messages`. A transação voltou, e o alvo continuou vazio — M3 de novo |
| **2** | 1 | O mesmo, com a linha comentada | Completou. **Comparador: código 0.** O `diff` bruto dos dois retratos acusa **uma linha só**, a `0-identidade` — que é a que *tem* de divergir |
| **3** | 1 | §6.4, itens 1 e 2 | Cadastro novo produziu perfil (3 → 4): o trigger recriado dispara. `DELETE` anônimo em `profiles` pelo PostgREST: **401** |
| **4** | 1 | `S4`: um perfil órfão plantado com a FK desligada | Comparador **recusou**, com `B-orfao\|public.profiles\|profiles_id_fkey\|1`. E como `authenticated`, apagá-lo é recusado: `permission denied for table profiles` |
| **5** | 2 | O passo 5 da §7.2 na forma nova: alvo 1 derrubado, alvo 2 novo, **o mesmo snapshot** | Completou. **Comparador: código 0.** As duas mutações do alvo 1 — a conta criada depois da carga e o órfão — **não estavam lá**. Contagens 3/3/3 iguais à origem, ledger com as cinco migrations, trigger presente |
| **6** | 2 | §6.4 de novo, mais a entrada com a senha restaurada | Perfil nasceu (3 → 4); `DELETE` anônimo **401**; login de `ana@ensaio.invalid` com a senha da origem: **200** |

#### O que os 36 grants viraram

Na §7.4, o comparador recusava por 36 grants que a origem não tinha. Depois da correção 2,
no retrato de depois:

- grants para `anon`, `authenticated` e `service_role`: **5**, exatamente os 5 da origem;
- `6-default-acl|public|postgres|tipo=r`: `[postgres=arwdDxtm/postgres]` — **só o dono**, que
  é o critério que a §2.2 e a §5.5 pedem.

As regras de default do `supabase_admin` continuam com os três papéis (issue #31). Elas são
da plataforma, e o projeto novo nasce com elas dos dois lados.

#### O portão novo da trava, pelo lado da recusa

Três recusas pelo portão novo contra o alvo do ensaio, com código 1 e nomeando o arquivo
ausente: um dump faltando, dois faltando, e um dump de zero byte. Um quarto cenário, com os
cinco presentes, recusou pela conferência 4, por alvo já carregado — aí não há arquivo a
nomear. O aceite não foi um cenário à parte: é o das passagens 2 e 5. É a única das cinco
que não abre conexão — e, desde a revisão da fase, com o `sha256` do manifesto, deixou de
ser a mais barata.

#### O que o `--use-migra` disse

`No schema changes found`, contra a origem local, com `--schema auth,storage`. É a saída
esperada hoje: nenhum objeto de `auth` ou `storage` foi criado fora de migration neste
banco. O passo sobe um banco-sombra e aplica as cinco migrations nele, então **custa alguns
minutos e exige Docker no ar** — o que importa para quem o rodar durante um incidente.

#### A revisão independente, depois

A Fase F fechou revisada só por quem a executou. Duas lanes independentes, uma de correção
e uma de segurança, leram o commit dela no mesmo dia, 16 de setembro de 2026, e nenhuma
achou bloqueador. **Quatro achados mudaram o procedimento**, com as
decisões do mantenedor:

| Achado | O que estava errado | O que passou a valer |
| --- | --- | --- |
| **O carimbo se refazia** | Com "alvo novo, mesmo `$DATA`" virando o caminho normal, a trava regravava o carimbo, e uma exceção escrita olhando a recusa do primeiro alvo passava como prevista no segundo | O carimbo virou registro, e o prazo das exceções é a última linha do primeiro alvo (§5.3, §6.2) |
| **A quinta conferência lia o nome** | Um dump de outro snapshot copiado com o nome certo passava. E o parágrafo sobre snapshot antigo mandava gerar o histórico tarde, com o `$DATA` antigo — o próprio padrão do `S4` —, num cenário que nem chegava àquela conferência | Manifesto `sha256` gravado na §3.3 e conferido pela trava; retrato exigido no `$COFRE`; snapshot que não passe não é restaurável por este procedimento (§5.3) |
| **O arquivo de papéis sem disciplina** | "Comentar a linha" não dizia onde, e tirar qualquer outra linha do arquivo não apareceria em veredito nenhum | Cópia por igualdade exata, conferida por `diff`, com o original intacto (§5.4) |
| **Órfão sem saída** | Com causa nos arquivos ou na plataforma, a segunda passagem recusa igual, e o incentivo passava a ser editar o retrato de depois | Segunda recusa igual é caso de parar e decidir pela §1 (§6.4) |

O resto foi texto: uma frase sobre a origem local escrita como se fosse produção (§6.4), a
§5.4 creditada por uma carga que só a variante fez, o `db diff` da §5.5 sem `PGPASSWORD` nem
trava, as tabelas de vetor sem contagem na §3.3, e referências que a Fase F deixou velhas.

**Medido em 16 de setembro de 2026**, com a CLI 2.111.0, contra a origem semeada (3 contas, 3
perfis, 3 submissões) e dois alvos novos, um por vez, com as imagens da origem. Snapshot
`$DATA = 20260916150040`, `cmp` idêntico, `vault.secrets` = 0 e as tabelas de vetor = 0.

| # | O que rodou | Resultado |
| --- | --- | --- |
| **1** | `trava.sh manifesto`, e de novo | Gravou os cinco hashes; a segunda vez recusou regravar |
| **2** | Trava do alvo sem manifesto; com o manifesto de quatro linhas; com uma linha acrescentada ao dump de dados; com o retrato copiado para fora do cofre; com `COFRE` vazia | Cinco recusas, cada uma pelo motivo certo. A do dump alterado nomeou o arquivo (`FAILED`). Nenhuma escreveu carimbo |
| **3** | Alvo 1: a variante com o arquivo de papéis original | Parou em `permission denied for parameter log_min_messages`, como na §7.5 |
| **4** | A cópia da §5.4 por `grep -vxF`, e o `diff` | O `diff` imprimiu **uma** linha, a admitida. A carga com a cópia completou, e o histórico também. **Comparador: código 0** |
| **5** | Exceção escrita depois da carga do alvo 1; alvo 1 derrubado, alvo 2 novo, a mesma carga | **Comparador: código 1**, pela exceção posterior à primeira carga. O carimbo tinha quatro linhas: três do alvo 1 e uma do alvo 2 |
| **6** | O mesmo arquivo de exceções, só esvaziado | **Comparador: código 0** |
| **7** | §6.4 no alvo 2 | Login da conta restaurada com a senha da origem: **200**. `DELETE` anônimo em `profiles`: **401** |

Limpeza: os dois alvos derrubados, sem container nem volume; a origem de volta a zero
contas, perfis e submissões; o cofre apagado com os 12 arquivos do snapshot, conferido por
contagem.

#### O que esta fase não decidiu, e por quê

- **Nada do gerenciado.** A lista é a mesma da §7.4, e não encolheu: `C1.3` definitivo, o
  arquivo de papéis da nuvem (M4), `CREATE EXTENSION` na carga (M8), ownership (M9), Vault
  (M10), os defaults de um projeto novo da nuvem (M12), o pooler (M14), a direção das
  versões, e se projeto novo da nuvem tem linha própria em `auth`/`storage` (`C1.2`).
- **O `C3.4` deixou de ter caso de uso**, em vez de ter sido resolvido: ninguém mais
  recarrega alvo carregado neste documento. O `scripts/trava.sh recarga` ficou sem chamador;
  a Fase G decidiu mantê-lo, marcado como tal.
- **O alvo local não é projeto novo da nuvem.** Ele nasce com o `supabase start`, não com o
  provisionamento da Supabase. Que os defaults de `public` sejam os mesmos nos dois é
  hipótese, e está na lista da Fase H.
- **Coluna `not null` sem default, removida ou renomeada entre versões** continua não
  medida: as duas pontas deste ensaio rodam as mesmas imagens.

**Limpeza.** O `origem limpa` devolveu a origem a zero contas, zero perfis e zero submissões,
e o log de auditoria às 155 linhas de antes. Os dois alvos foram derrubados pelo `alvo
desce`, sem sobra de container nem de volume, e o cofre — dumps, retratos, carimbos e a cópia
do arquivo de papéis com a linha comentada — foi apagado.

### 7.6. Parar as escritas — o que o local mediu

> **Remediação candidata, rebaixada em parte.** A issue #30 trazia o
> `ALTER DATABASE postgres SET default_transaction_read_only = true` como o que "fecha o
> banco por baixo dos dois serviços de uma vez". No local, ele fecha o GoTrue e não fecha o
> PostgREST. O que a §5.1 escreveu a partir disso é a soma dele com a expiração do JWT, e o
> gerenciado ainda tem de confirmar (§7.2).

Feita em 16 de setembro de 2026, no Supabase local deste repositório, com PostgREST v14.15,
GoTrue v2.194.0 e PostgreSQL 17.6. As contas eram de fixture, em `ensaio.invalid`. Nada tocou
a nuvem.

**Os passos 1 a 15 rodaram com o banco local só com as migrations `001` e `002`** — sem
`quiz_submissions` e sem os grants da `004` e da `005`, o que só se notou no fim. Nada do que
eles mediram depende de grant: é o comportamento de GoTrue, PostgREST e Postgres diante do
`default_transaction_read_only`. Mesmo assim, o que a §5.1 afirma sobre escrita pelo
PostgREST foi medido de novo no passo 16, com as cinco aplicadas.

**Antes de fechar**, o estado de partida: `postgres` é dono do banco, sem superusuário e com
`bypassrls`, membro de `pg_signal_backend`. Nenhuma role do app tem
`default_transaction_read_only` própria em `pg_db_role_setting` — só
`supabase_read_only_user`, com `on`. É o que torna o `ALTER DATABASE` a configuração que
vale para elas, e é o que a §5.1 manda conferir antes de fechar (passo 3), porque configuração de role
passa por cima da de banco. O PostgREST tinha duas conexões abertas, e o GoTrue, nenhuma.

| # | O que rodou | Resultado |
| --- | --- | --- |
| **1** | Linha de base: conta criada pela API de admin, login, `PATCH` do próprio perfil | 200, sessão, 204 |
| **2** | `ALTER DATABASE ... = true`, e `show` num `psql` novo | `on` |
| **3** | Um segundo `ALTER` num `psql` novo | **Recusado:** `cannot execute ALTER DATABASE in a read-only transaction` |
| **4** | Sem reciclar nada: `PATCH` pelo PostgREST; cadastro e login pelo GoTrue; `GET` em `cities` | `PATCH` **204**, e o valor mudou. Cadastro **500** (`Database error saving new user`), login **500**. `GET` 200 |
| **5** | `pg_terminate_backend` nas conexões de `authenticator` e `supabase_storage_admin`, como `postgres`; e numa de `supabase_admin` | As duas primeiras derrubadas. A de superusuário, **recusada** |
| **6** | `PATCH` de novo, com as conexões novas | Uma resposta 503 (a conexão derrubada), e depois **204** três vezes, com o valor mudando |
| **7** | PostgREST reiniciado; `PATCH` | **204**. Um `psql` novo com `begin isolation level read committed read write`, `update`, `commit` gravou também |
| **8** | Banimento pela API de admin (contenção da linha 4) | **500** |
| **9** | `delete` em `auth.sessions` e `auth.refresh_tokens` num `psql` com `SET default_transaction_read_only = off` antes; e o mesmo `delete` sem o `SET` | O primeiro apagou; o segundo, **recusado** |
| **10** | Dump de dados da §3.3 e o retrato, com o banco fechado | Os dois completaram |
| **11** | GoTrue reiniciado com o banco fechado | Subiu: migrations já aplicadas, nada a gravar. Saúde 200 |
| **12** | `ALTER ROLE authenticator CONNECTION LIMIT 0`, como `postgres` | **Recusado:** `"authenticator" is a reserved role, only superusers can modify it` |
| **13** | A volta: `ALTER DATABASE ... RESET` num `psql` novo; depois com `SET ... = off` antes, no mesmo `psql` | O primeiro, **recusado**; o segundo passou, e um `psql` novo respondeu `off` |
| **14** | Três cadastros logo depois da volta, sem reciclar o GoTrue | 200 nos três |
| **15** | Sessão aberta com o banco aberto; banco fechado; renovação pelo refresh token, `PATCH` com o JWT já emitido, logout | Renovação **500** (`error finding refresh token for update`); `PATCH` **204**; logout **500**. Depois da volta, a mesma renovação deu 200 |
| **16** | As cinco migrations aplicadas. Sessão aberta; banco fechado; conexões de `authenticator` e `supabase_auth_admin` derrubadas; `PATCH` na coluna que a `005` libera, `INSERT` em `quiz_submissions`, `DELETE` anônimo em `profiles`, renovação e cadastro | `PATCH` **204** e `INSERT` **201**, os dois gravados no banco; `DELETE` anônimo **401**; renovação **500**; cadastro **500** |
| **17** | Depois da revisão da Fase G, com as cinco aplicadas: a consulta de configuração de role do passo 3 da §5.1; banco fechado; `BEGIN READ WRITE; delete ...; delete ...; COMMIT;` num `-c` só, e na mesma sessão um `delete` sem transação; a volta com `BEGIN READ WRITE; ALTER DATABASE ... RESET ...; COMMIT;` | Só `supabase_read_only_user` com configuração própria, fora da lista do app. A transação gravou (`DELETE 0` duas vezes, `COMMIT`); o `delete` seguinte foi **recusado**, então a sessão não ficou gravável. A volta passou, e um `psql` novo respondeu `off` |

**Os quatro riscos que a issue listou, contra o que se mediu:**

1. **O estado persiste se o procedimento abortar** — sim, e com um agravante que ninguém
   tinha previsto: a volta ingênua é recusada (passo 13). A §5.1 escreve a volta certa.
2. **Só afeta conexões novas** — confirmado para a conexão aberta do PostgREST (passo 4), mas
   irrelevante para ele, que grava também por conexão nova (passos 6, 7 e 16). O GoTrue não
   guardava conexão nenhuma no local.
3. **Conexão aberta durante o fechamento segue fechada depois** — não apareceu no GoTrue
   (passo 14), pelo mesmo motivo. Não medido no gerenciado.
4. **Configuração de role tem precedência** — não se aplica a nenhuma role do app no local.
   A conferência é o passo 3 da §5.1, e lê-la no gerenciado é item da §7.2.

**O que isso mudou na §5.1:** a Vercel sozinha deixou de ser o passo; o `ALTER` entrou, com a
conferência por conexão nova e a volta que funciona; a janela do JWT passou a ser a hora que
vai para o `status.md`; e a contenção da linha 4 passou a vir **antes** do fechamento, porque
com ele a API de admin não bane ninguém.

Limpeza: as contas de fixture apagadas pelo `ensaio-local.sh origem limpa`, o banco local sem
o `default_transaction_read_only` em `pg_db_role_setting`, e o log de auditoria em zero, como
estava. As migrations `003` a `005`, que faltavam no banco local, ficaram aplicadas — é o
estado que o repositório descreve.

### 7.7. A revisão da Fase G, e o que ela mudou

A Fase G fechou com duas lanes de revisão independentes, uma de correção e uma de segurança,
sobre ela e sobre a revisão da Fase F que veio antes. Nenhuma achou bloqueador. Quatro
achados mudaram desenho, com as decisões do mantenedor; o resto foi correção de texto e de
comando.

| Achado | O que estava errado | O que passou a valer |
| --- | --- | --- |
| **Apagar projeto sem trava** | O `projects delete` da §7.2 era o único comando que ainda alcançava produção, e apagar leva os backups junto. A conferência `grep -c` dava 0 com a CLI deslogada | `trava.sh descartavel` antes, `trava.sh apagado` depois, esta só com a lista comprovadamente inteira (§7.2, passo 6) |
| **Alvo abandonado queimava o prazo** | A trava avulsa da §5.3 contra um alvo que nunca carregou fixava o prazo das exceções, e o alvo seguinte as recusava sem saída | A trava da corrente escreve linha marcada `carga`, e só ela fixa prazo (§5.3, §6.2) |
| **Manifesto gerável tarde** | A trava do manifesto aceitava um snapshot antigo, e a mensagem de recusa apontava para ela. Os retratos ficavam fora do hash | Janela de tempo dos dumps, conferência com menos de meia hora, os dois retratos no hash, escrita atômica e `--strict` (§3.3) |
| **Nada reconferia na hora da carga** | Entre a trava do alvo e cada `psql`, um dump podia ser trocado, e a cópia de papéis, editada de novo. As exceções vinham de qualquer caminho | `trava.sh carga` antes de cada `psql` que lê do cofre, aceitando só os dumps do manifesto ou a cópia com as linhas admitidas (§5.4); o comparador exige `excecoes-$DATA.txt` ao lado do retrato (§6.2) |

As correções sem escolha de desenho: a §5.1 ganhou a conferência de configuração de role que o
texto citava e não tinha, o cadastro de teste que prova o GoTrue fechado, a contenção e a
volta numa transação `READ WRITE` num `-c` só, e a janela condicionada ao que vazou; a §7.2
deixou de mandar rodar "a §5 inteira", que agora fecharia produção, e de apagar o cofre no
meio do ensaio; a §5.6 conta antes de apagar; a linha da `001` da §4 deixou de trazer comando.

**Medido em 16 de setembro de 2026**, com a CLI 2.111.0, contra a origem semeada e dois
alvos novos, com as imagens da origem. Snapshot `$DATA = 20260916153526`, `cmp` idêntico,
`vault.secrets` = 0, tabelas de vetor = 0, manifesto com sete linhas.

| # | O que rodou | Resultado |
| --- | --- | --- |
| **1** | Alvo 1: só a trava avulsa, e o alvo derrubado. Exceção escrita depois disso | Linha sem marca no carimbo |
| **2** | Alvo 2: a **§5.4 como está escrita**, um `psql` por arquivo, com `alvo --carga` e `carga` antes de cada um, e o arquivo de papéis original | `carga ok` no original; o `psql` parou em `permission denied for parameter log_min_messages` |
| **3** | A cópia por `grep -vxF`, e a mesma corrente com ela, até os dados; o histórico com a `carga` dos dois; a §5.5 | `carga ok` na cópia (uma linha admitida) e nos dumps. **A §5.4 literal completou**, pela primeira vez |
| **4** | O comparador, com as exceções escritas depois do alvo abandonado | **Código 0**, com a exceção como aviso de não usada. O carimbo tinha uma linha avulsa do alvo 1 e duas de carga do alvo 2 |
| **5** | §6.4 no alvo 2 | Login da conta restaurada **200**; `DELETE` anônimo **401** |
| **6** | A §5.6: contagem antes, `-delete`, contagem depois | 12, 12 apagados, 0 |

**Fora do banco, num diretório temporário e com a CLI simulada**, no mesmo dia: a trava do
manifesto recusou regravar, snapshot com duas horas, dump modificado fora da janela, e deixou
nada para trás quando o hash falhou; a `carga` recusou manifesto com linha sem
hash e retrato de antes alterado; a `carga` recusou cópia que tira o `statement_timeout` de
`anon`, cópia com linha acrescentada, cópia igual ao original e arquivo fora do cofre; a
`descartavel` recusou o ref de produção, o proibido e um ref fora da lista; a `apagado`
recusou ref ainda listado, CLI com erro e lista vazia com código 0. O comparador ganhou
testes para linha avulsa, carimbo sem carga, `touch` no carimbo e exceções fora do nome.

Limpeza: os dois alvos derrubados, sem container nem volume; a origem de volta a zero
contas, perfis e submissões; o cofre apagado pela §5.6.

### 7.8. A metade gerenciada — o que a Fase H mediu

> **Validação gerenciada, com origem sintética.** Esta subseção registra a primeira execução
> da §7.2 contra projetos da nuvem, em 16 de setembro de 2026. A origem foi o Supabase local
> semeado (`scripts/ensaio-local.sh origem semeia`), e não produção: decisão do mantenedor, e
> a prevista na issue #30. Produção entrou só por uma leitura de catálogo, no fim, dentro de
> `BEGIN TRANSACTION READ ONLY`. **Nenhuma restauração foi aprovada pelo comparador**, pelos
> motivos da tabela de passagens — e o que ela mediu mudou duas premissas do instrumento.

**Ambiente.** CLI 2.111.0; quatro projetos free em `sa-east-1`, na org de produção, criados e
apagados um de cada vez (`sportify-ensaio-h1` a `h4`); conexão pelo session pooler
(`aws-0-sa-east-1.pooler.supabase.com:5432`, usuário `postgres.<ref>`) — o `aws-1` responde
`tenant/user not found`, e a conexão direta é só IPv6. O host Windows não tem `psql`: as
chamadas foram para o `psql` 17.6 da imagem `supabase/postgres:17.6.1.166`, num container
descartável, com o arquivo de `-f` entrando pelo stdin — e, por isso, os dois arquivos de
histórico da §5.5 entraram concatenados numa cópia temporária, com o conteúdo que a
`trava.sh carga` tinha acabado de conferir, e não como dois `--file`. As senhas dos projetos
de ensaio foram geradas na hora e ficaram num arquivo do scratchpad da sessão, apagado no fim —
desvio do `read -rs` da §7.2, porque a sessão não era interativa. **E a senha de cada projeto
foi para o argv**, no `--db-password` do `projects create`: fica na lista de processos e, num
shell interativo, no histórico. Sem o `--db-password`, a CLI pede a senha num terminal; isso
não foi exercitado. Numa restauração de verdade o projeto novo recebe `auth.users` de produção
com os hashes: crie-o pelo painel ou deixe a CLI perguntar, e não copie o comando deste
registro.

#### As passagens

| # | Alvo | O que rodou | Resultado |
| --- | --- | --- | --- |
| **1** | `h1` | Snapshot A pela variante (§3.3). Retrato do alvo vazio, trava avulsa, exceções, e a **§5.4 literal** | Papéis: `permission denied for parameter log_min_messages`, a mesma linha do local. Com a cópia, `defaults-004.sql` e schema **completaram**. Dados: `relation "storage.iceberg_namespaces" does not exist` |
| **2** | `h2` | Snapshot B, com `-x` nas três tabelas que o projeto novo não tem | Dados: `relation "supabase_functions.hooks_id_seq" does not exist` — o `-x` tira as linhas da tabela, não o `setval` da sequence |
| **3** | `h3` | Snapshot C, com `-x` também na sequence. Corrente inteira da §5.4, §5.5, §6.2 e §6.4 | **Carga completa**: 3 contas, 3 perfis, 3 submissões, trigger, ledger com as cinco versões. **Comparador: código 1**, dez falhas, todas de privilégio padrão (abaixo) |
| **4** | `h3` | Passo 4 da §7.2, mutação: tabela nova, conta nova, submissão nova — e as medições da §5.1 | Tabela abaixo |
| **5** | `h4` | `h3` apagado; o **mesmo** snapshot C num projeto novo, pela mesma corrente | **A restauração desfaz:** tabela, conta, submissão e as escritas feitas com o banco fechado não estão lá, e o perfil alterado voltou ao original. Comparador: as **mesmas** dez falhas. §6.4 de novo: perfil nasce, `DELETE` anônimo 401, login 200 |

**O desvio das passagens 2 e 3 é só do ensaio.** As três tabelas (`storage.iceberg_namespaces`,
`storage.iceberg_tables`, `supabase_functions.hooks`) e a sequence estavam vazias na origem
local, e o `COPY` falha por tabela inexistente mesmo sem linha. A plataforma local e a da nuvem
divergem **nos dois sentidos**: o local tem essas tabelas e o schema `supabase_functions`; a
nuvem tem `auth.mfa_recovery_codes`, `auth.mfa_recovery_code_sets`, `auth.scim_tokens` e
`auth.scim_users`, que o local não tem. **Produção não tem nenhuma das três nem o schema**, e
tem as tabelas de `auth` da nuvem (leitura abaixo): num dump de produção o `-x` a mais não se
aplica. Um snapshot tirado do local, para restaurar na nuvem, precisa dele.

**Um erro do ensaio, e ele fica escrito.** A mutação do passo 4 tinha também "alterar um grant":
`grant select on public.cities to anon`. `anon` já tinha esse `SELECT` na origem, então essa
parte não mudou nada e não prova nada. As outras três mutações provam o desfazer.

#### As dez falhas do comparador

Iguais nas passagens 3 e 5. Nenhuma é de carga: contagens, órfãos, `B-reverso`, políticas,
grants de tabela, trigger e ledger bateram, e as seis linhas de dono de extensão estavam
declaradas antes (abaixo).

- `6-default-acl|public|postgres|tipo=S` e `tipo=f`: o projeto novo da nuvem nasce com
  `anon`, `authenticated` e `service_role` nos defaults de sequence (`rwU`) e de função (`X`)
  de `public`, e o de tabela, com `arwdDxtm` para os três. O `defaults-004.sql` só revoga
  tabelas. A origem local tinha `w` para os três papéis em sequence, e só o dono em função.
- `8-funcao` das três funções de `public`: carregadas no alvo, elas herdam `EXECUTE` explícito
  para os três papéis, onde a origem local tinha a ACL padrão.

**Contra produção, nenhuma das dez seria falha.** A leitura de produção mostrou os defaults de
sequence e de função **iguais aos do projeto novo**, e as três funções já com `EXECUTE`
explícito para os três papéis. O default de tabela de produção tem só o dono, que é o que a
`004` e o `defaults-004.sql` garantem. As dez falhas são da origem sintética, não do
procedimento. **Nada disso foi declarado como exceção depois de visto:** seria exatamente a
declaração arbitrária de sucesso que o carimbo existe para recusar (§6.2).

**As exceções declaradas antes**, e o motivo. O retrato do alvo vazio, tirado antes da carga,
mostrou `pg_stat_statements`, `pgcrypto` e `uuid-ossp` já instaladas, com dono `postgres`; o
`CREATE EXTENSION IF NOT EXISTS` do dump as pula, e o dono da origem local era
`supabase_admin`. Em produção o dono das três também é `postgres`. **O que essas exceções não
cobrem, numa carga de produção:** lá o `postgis` tem dono `supabase_admin`, e no ensaio a carga
o criou com dono `postgres` — uma restauração de produção num projeto novo deve acusar essa
linha, e não há exceção escrita para ela. Era para a Fase I decidir. **Não se sustentou
(§7.9):** nas duas cargas da I.1, `postgis` e `pg_net` saíram com dono `supabase_admin`, e a
exceção declarada para eles não foi usada. A §6.2 acabou sem exceção nenhuma de extensão.

#### O que a §5.1 fecha no gerenciado

Medido no `h3`, com o snapshot C carregado, a URL e a senha **do ensaio** e a trava da origem
com o ref dele — nunca produção.

| Pergunta da §7.2 | Resposta |
| --- | --- |
| **Configuração de role** (passo 3) | A primeira consulta saiu vazia; a segunda trouxe `app.settings.jwt_exp=3600`. `supabase_read_only_user` é a única role com `default_transaction_read_only`, igual ao local. Produção: igual |
| **O cadastro de teste do passo 5** | **Não serve na nuvem.** O GoTrue gerenciado recusa `fechamento@ensaio.invalid` no cadastro público (`400 email_address_invalid`) antes de tocar o banco — um 400 que não prova nada. A API de admin com a chave `service_role` aceita endereços do mesmo domínio `.invalid`, e foi por ela que o fechamento foi conferido |
| **"Um `psql` novo tem de responder `on`"** | **Não pelo pooler.** Logo depois do `ALTER`, uma conexão nova respondeu `off`, e depois outras três, todas com o mesmo `backend_start`, anterior ao `ALTER`: o Supavisor em modo session devolvia o mesmo backend. Só depois de derrubar o próprio backend (`pg_terminate_backend(pg_backend_pid())`) uma conexão respondeu `on` |
| **O pooler segura conexão do GoTrue?** | **O GoTrue segura.** Logo depois do `ALTER`, login e renovação de sessão responderam **200**, pela conexão de `supabase_auth_admin` aberta antes. Com os backends de `supabase_auth_admin`, dos dois `authenticator`, do `auth_query` do Supavisor e do `pg_net` derrubados pelo `postgres` (todos com `true`) — o backend `postgres` do Supavisor, que era a própria sessão, ficou de fora —, criar conta pela API de admin e login responderam **500** (`Database error checking email`, `Database error granting user`). No local o GoTrue não guardava conexão nenhuma |
| **O PostgREST fecha?** | **Não**, igual ao local: `PATCH` em `profiles` 204 e `INSERT` em `quiz_submissions` 201 com JWT já emitido, antes e depois de derrubar as conexões — a do `authenticator` depois disso abriu já com o banco fechado |
| **Desligar a Data API no painel fecha o PostgREST na hora?** | **Fecha, na primeira chamada medida depois do aviso do mantenedor.** Com a Data API desligada, `PATCH` respondeu **503** (`PGRST002`), e `GET` e GraphQL, **503** — também com o banco já aberto, o que separa a causa do `ALTER`. Religada, o `PATCH` respondeu 204 na primeira tentativa. O intervalo entre o clique e a primeira chamada não foi medido |
| **A volta** | A ingênua é recusada (`cannot execute ALTER DATABASE in a read-only transaction`), igual ao local. A da §5.1, `BEGIN READ WRITE; ... RESET ...; COMMIT;`, passa, e o GoTrue voltou sem reciclar nada (admin 200, login 200). **Mas o backend do pooler aberto durante o fechamento continuou respondendo `on` depois da volta** — é o risco 3 da issue #30, que no local não apareceu. Reciclado, respondeu `off` |

**O que isso muda na §5.1, e que a Fase I.2 escreveu lá:** o fechamento pelo `ALTER` só vale
para o GoTrue depois de derrubar as conexões dele; a conferência do passo 5 precisa reciclar o
próprio backend do pooler e usar a API de admin; e desligar a Data API fecha o PostgREST sem
esperar o `JWT expiry` — a janela da §5.1 pode ir a zero para o app, somando o painel.

#### A identidade do retrato: uma premissa caiu

A §6.1 listava duas premissas não verificadas. **A primeira vale:** pelo pooler, a `postgres`
do gerenciado lê `pg_control_system()`, e o retrato sai com `cluster=` numérico.

**A segunda não vale.** Os quatro projetos tiveram dois identificadores, e produção tem um deles:

| Banco | `system_identifier` | Inicializado em |
| --- | --- | --- |
| `h1` e `h4` | `7678071634733212629` | 25/08/2026 20:39:20 UTC |
| `h2`, `h3` **e produção** | `7678069749886157684` | 25/08/2026 20:32:01 UTC |
| Local (origem) | `7683658533009788967` | 09/09/2026 21:59:21 UTC |

Os projetos saem de imagens com o diretório de dados já inicializado — produção foi criada em
8 de setembro, e `h1` nasceu `ACTIVE_HEALTHY` com `created_at` uma hora antes do comando. O
`oid` é 5 em todos. **Consequências:**

- **Numa restauração real, a `trava.sh alvo` recusa todo alvo da mesma leva que produção**,
  como "o mesmo banco da origem do retrato" — dois dos quatro projetos criados aqui. O
  comparador recusaria pela mesma linha. A falha é para o lado seguro, e bloqueia a
  recuperação.
- **O carimbo não distingue dois projetos da mesma leva.** Um retrato de depois tirado de outro
  projeto com o mesmo identificador passaria pela conferência de origem do comparador.
- **O que distinguiu as instâncias foi o endereço do servidor**: pelo pooler, o
  `inet_server_addr()` é o IPv6 da instância, diferente em `h1`, `h3`, `h4` e produção (o de
  `h2` não foi anotado), e o `0-servidor` de produção saiu idêntico em dois retratos por duas
  conexões (o `cmp` da §3.3 fica de pé). Nenhuma configuração do banco contém o ref. Se isso
  vira identidade, e como, ficou como decisão de desenho da Fase I — e **virou** (§7.9,
  §6.1). Enquanto não virava, **a §5.3 recusava todo alvo da mesma leva que produção** — aqui, dois dos quatro —, e o que fazer está na §6.1: conferir
  o ref na URL e no painel, e só então apagar pela §7.2, passo 6.

#### O que a leitura de produção respondeu

Uma passagem, com `BEGIN TRANSACTION READ ONLY` antes de cada comando e `ROLLBACK` depois
(conferido: um `CREATE TEMP TABLE` foi recusado), e a `trava.sh origem` antes. Nada de dado de
usuário saiu: catálogo, contagens e retrato.

- **`C4.2`:** o estado de `pg_default_acl` de produção, não a contagem de comandos. Em
  `public`, para `postgres`: tabela só com o dono; sequence `rwU` e função `X` para `anon`,
  `authenticated` e `service_role`. Para `supabase_admin`, os três tipos abertos. **O default de
  sequence de produção dá `anon=rwU`**, mais do que o `anon=w` do local que a issue #31
  registrou. **E toda função criada em `public` por `postgres` nasce com `EXECUTE` explícito para
  `anon`** — as três de hoje já estão assim. As três são funções de trigger, que o PostgREST não
  expõe como RPC; uma função comum criada numa migration futura ficaria chamável por `anon`
  pelo `/rpc` sem `revoke` próprio, e o `REVOKE ... FROM PUBLIC` sozinho não basta. O
  `defaults-004.sql` só trata tabelas, então uma restauração reproduz esse estado no alvo. É a
  mesma classe da issue #31, e vai para ela.
- **M1 confirmado:** `cli_login_postgres` existe em produção. A CLI linkada criou a role lá —
  o caminho linkado da §3.3 escreve em produção, e o `GRANT "postgres" TO "cli_login_postgres"`
  deve vir no arquivo de papéis de produção, que continua não lido. **Os atributos dela não
  foram lidos** — se tem `LOGIN`, senha ou `rolvaliduntil` —, então não se sabe se ela é uma
  credencial viva com os privilégios de `postgres`. **Lida na Fase I.1** (§7.9): `LOGIN`,
  com senha, membro de `postgres` com `SET`, e validade vencida em 8 de setembro de 2026.
- **Órfãos:** zero nas 32 linhas `B-orfao`, e zero nos dois `B-reverso`. Uma restauração de
  produção não para no item 3 da §6.4 por órfão que já existe.
- **Plataforma:** as tabelas de `auth` são as do projeto novo; `storage.migrations` vai a 67,
  como no novo e no local; nada de `iceberg_*` nem `supabase_functions`. `pg_net` não está
  instalado. `vault.secrets` e as tabelas de vetor: zero.
- **Configuração de role:** igual à do projeto novo, inclusive os `statement_timeout` de `anon`
  (3s), `authenticated` (8s) e `authenticator` (8s) — o valor que a §6.5 esperava medir antes
  de pôr `pg_db_role_setting` no retrato.

#### As travas de projeto contra a CLI de verdade

- **A `descartavel` e a `apagado`, como a Fase G as escreveu, recusavam sempre.** Fora de um
  terminal, a CLI imprime o `projects list` em JSON sem pedir, e o ref de produção sai três
  vezes (`id`, `ref` e o host do banco); na tabela, o protótipo tem o ref também como nome. A
  contagem por texto exigia uma ocorrência. **Corrigido nesta fase:** a trava pede `-o json` e
  conta o campo `ref`, e recusa se a saída não for JSON com um `ref` por projeto. Exercitada
  contra a CLI real: abriu para o ensaio, recusou produção, o protótipo, ref fora da lista, ref
  ainda listado, e a CLI com credencial inválida.
- **A lista mostra projeto pausado**, nos dois formatos: o protótipo aparece com `INACTIVE`.
- **O `projects delete` sem terminal cancela** (`context canceled`) e sai com código 1: a
  confirmação precisa de `--yes`. A `apagado` pegou o cancelamento — o projeto continuava na
  lista. Num terminal humano, a CLI pergunta.
- **Apagado é apagado:** depois do `delete` do `h4`, a API de gestão responde `404 Resource has
  been removed`; com a chave `anon` dele, o `auth/v1/health` devolve uma página HTML de erro, e
  o `rest/v1`, **530**; o pooler, `tenant/user not found`. Sem chave, o `auth/v1/health`
  responde 401, do gateway — e isso sozinho não prova nada. Os quatro passaram pela `apagado`.

#### Duração, limpeza e o que ficou de fora

Criar projeto levou segundos. A corrente da §5.4 levou 16 e 20 segundos pelo pooler, nas
passagens 3 e 5. Do primeiro snapshot ao último projeto apagado, com três snapshots e
quatro projetos, foram uns 25 minutos (23h14 a 23h38 UTC); a leitura de produção veio depois.

Limpeza: os quatro projetos apagados e conferidos; os três snapshots destruídos pela §5.6 (12,
12 e 14 arquivos, zero depois) e a pasta do cofre removida; a origem de volta a zero contas,
perfis e submissões, com o log de auditoria nas 155 linhas de antes; as credenciais dos
ensaios apagadas.

**Não medido:**

- o arquivo de papéis **de produção**;
- um `ALTER ... OWNER TO "supabase_admin"` recusado (o dump local não tem nenhum, M9);
- um `CREATE EXTENSION` recusado — `postgis` e `pg_net` passaram como `postgres` (M8);
- uma carga de produção de verdade;
- o comparador dando código 0 no gerenciado — medido na Fase I.1 (§7.9).

### 7.9. A metade gerenciada outra vez — o que a Fase I.1 mediu

> **O comparador aprovou no gerenciado**, em 17 de setembro de 2026, duas vezes, com a identidade
> nova e a origem sintética alinhada aos privilégios padrão da nuvem. A §5.1 foi percorrida
> inteira num projeto de ensaio, do fechamento à volta. Produção entrou só por uma leitura de
> catálogo, rodada pelo mantenedor. Esta subseção é registro; a §5 de hoje já a absorveu
(Fase I.2).

**Ambiente.** CLI 2.111.0; dois projetos free em `sa-east-1`, na org de produção, um por vez:
`sportify-ensaio-i1a` e `sportify-ensaio-i1b`. Conexão, `psql` e senha no argv do
`projects create`, como na §7.8 — desvio aceito só porque os dados eram sintéticos: com
produção como origem, o projeto novo se cria pelo painel ou deixando a CLI pedir a senha.
**O classificador de permissões da sessão bloqueou o
`projects create`**, como transação real; o mantenedor criou os dois projetos por um script
rodado no próprio terminal. Conexão aos projetos de ensaio e o `projects delete` passaram.

#### O instrumento, antes do reensaio

Quatro mudanças de código, com testes, cada uma de uma decisão do mantenedor:

- **A identidade é `cluster`, `oid` e `servidor`** (§6.1). As alternativas eram uma marca
  gravada no alvo pela trava — prova mais forte, mas a trava passaria a escrever, e produção,
  como origem, não teria marca — ou as duas juntas.
- **O carimbo grava o sha256 das exceções**, e o comparador confere o hash no lugar da data de
  modificação (§6.2).
- **O retrato lê a configuração de `anon`, `authenticated` e `authenticator`** (seção
  `6b-config-role`, §6.3).
- **O ref de produção sai do `supabase/config.toml`** (§5.6). As alternativas eram mantê-lo
  fixo com um passo escrito, ou uma variável de ambiente obrigatória.

#### A leitura de produção

Rodada pelo mantenedor, porque o classificador bloqueia conexão a produção vinda da sessão.
Tudo dentro de `BEGIN TRANSACTION READ ONLY` (conferido: o `CREATE TEMP TABLE` de prova foi
recusado), com a `trava.sh origem` antes, conferindo a URL contra o ref passado à mão. A
`origem` não lê o ref do `config.toml`: ela serve também ao ensaio, com o ref dele.

- **`cli_login_postgres`:** `LOGIN`, com senha, e membro de `postgres` com `SET` — sem
  `INHERIT` nem `ADMIN`, concedido por `supabase_admin` —, dono de nada. **A validade venceu em
  8 de setembro de 2026, às 19:31:45 UTC**, o dia em que produção foi criada. Com a validade
  vencida, o Postgres recusa o login por senha — **inferido da validade, não testado**: ninguém
  tentou entrar com ela. Se um `supabase link` novo renova a validade também não foi medido.
  Até lá, trate-a como credencial em potencial, e confira `rolvaliduntil` depois de cada link.
- **O arquivo de papéis de produção** (`--role-only`): 15 linhas, sem senha nenhuma, com os três
  `statement_timeout` e o `GRANT SET ON PARAMETER "log_min_messages"` do local. **Não traz
  `cli_login_postgres`:** o `--dry-run` mostra que a CLI roda `pg_dumpall --roles-only
  --no-role-passwords` e apaga as linhas das roles reservadas, `cli_login_*` entre elas. O
  `GRANT "postgres" TO "cli_login_postgres"` que a §7.8 esperava nesse arquivo não vem.
- **Extensões:** `postgis` com dono `supabase_admin`; `pg_stat_statements`, `pgcrypto` e
  `uuid-ossp` com dono `postgres`; `pg_net` não instalado.
- **O retrato novo, duas vezes:** idênticos no `cmp`, com o mesmo `servidor`. A configuração de
  role é a mesma do local e do projeto novo.

#### A origem alinhada

As dez falhas da §7.8 vinham dos privilégios padrão de `public` do Supabase local. Antes do
snapshot, a origem local recebeu três comandos: `GRANT USAGE, SELECT, UPDATE ON SEQUENCES` e
`GRANT EXECUTE ON FUNCTIONS` nos defaults de `postgres` em `public`, e `GRANT EXECUTE` explícito
nas três funções, os três para `anon`, `authenticated` e `service_role`. Depois deles, as linhas
`6-default-acl` e `8-funcao` do local saíram iguais às do projeto `i1a` vazio e às de produção.
No fim, os três foram revogados; as funções ficaram com a ACL explícita equivalente à padrão,
em vez de nula, com o aval do mantenedor.

O snapshot saiu pela variante (§3.3), com o `-x` da §7.8: `vault.secrets` e vetores em zero,
os dois retratos idênticos, manifesto gravado. As exceções foram escritas antes da carga, a
partir do retrato do `i1a` vazio: donos de `pg_stat_statements`, `pgcrypto` e `uuid-ossp`
(`supabase_admin` na origem, `postgres` no projeto novo), e de `postgis` e `pg_net`, pela
previsão da §7.8.

#### As passagens

| # | Alvo | O que rodou | Resultado |
| --- | --- | --- | --- |
| **1** | `i1a` | Retrato vazio, trava avulsa, cópia de papéis, a corrente da §5.4 e a §5.5 | **Carga completa em 19 s. Comparador: código 0.** Seis exceções usadas, as de `pg_stat_statements`, `pgcrypto` e `uuid-ossp`; as de `postgis` e `pg_net` sobraram como aviso, porque a carga criou as duas com dono `supabase_admin` |
| **2** | `i1a` | §6.4 | Conta criada pela API de admin: **200**, com perfil. `DELETE` anônimo em `profiles`: **401**. Login da conta restaurada: **200** |
| **3** | `i1a` | A §5.1 inteira (abaixo) | Fechou e abriu |
| **4** | `i1a` | Mutação: tabela nova, `INSERT` em `cities` concedido a `anon`, submissão marcada, e as duas contas criadas depois da carga | Plantada. `i1a` apagado pela §7.2, passo 6, com as duas travas |
| **5** | `i1b` | O **mesmo** snapshot, as mesmas exceções, a mesma corrente | **Carga completa em 23 s. Comparador: código 0.** A mutação não está lá: tabela, grant, submissão e contas. §6.4 igual à passagem 2 |
| **6** | — | O retrato de depois do `i1a` contra o carimbo, cuja última linha é o `i1b` | **Código 1:** "o retrato de depois não vem do banco que a trava do alvo carimbou" |

**A identidade nova, onde a antiga falhava.** Os dois projetos saíram com o mesmo `cluster`,
`7678071634733212629` — o de `h1` e `h4` na §7.8 —, e servidores diferentes. Com a identidade
antiga, o carimbo não distinguiria os dois, e a passagem 6 aprovaria o retrato do projeto
apagado. Nenhum dos dois caiu na leva de produção, então a recusa da trava do alvo contra ela
não foi reexercitada: o que a cobre é a trava rodada nesta fase com um `psql` simulado — mesmo
`cluster` e outro servidor abre, os três iguais recusam —, e esse teste não está versionado.

#### A §5.1, percorrida inteira

No `i1a`, carregado. A Data API foi desligada e religada pelo mantenedor, no painel; o resto,
pela sessão, com a URL, a senha e as chaves do ensaio, e a `trava.sh origem` com o ref dele.
"Derrubar" é `pg_terminate_backend` em toda conexão cliente do banco, menos as de
`supabase_admin` (o `postgres_exporter`), e por último a própria.

| Hora (UTC) | Passo | Resultado |
| --- | --- | --- |
| 15:08:54 | Data API desligada | — |
| — | Passo 3 da §5.1 | Primeira consulta vazia; banco com `app.settings.jwt_exp=3600` |
| 15:08:58 | `ALTER DATABASE ... = true` | Passou |
| logo depois | Conferência, sem derrubar | `show`: **`off`**, num backend de 15:08:53, anterior ao `ALTER`. Admin cria conta: **500**. Login: **500**. Renovação: **500**. `PATCH` com JWT: **503** |
| 15:09:03 | Derrubar | Seis backends: dois `authenticator`, dois do Supavisor (`pgbouncer`), `supabase_auth_admin` e `supabase_storage_admin`, todos `true` |
| logo depois | Conferência | `show`: **`on`**. 500, 500, 500 e 503 |
| 15:09:21 | Volta: `BEGIN READ WRITE; ... RESET ...; COMMIT;` | Passou |
| logo depois | Conferência, sem derrubar | `show`: **`on`**, no backend de 15:09:03. Admin, login e renovação: **500**. `PATCH`: 503 |
| 15:09:27 | Derrubar | Três backends: os dois do Supavisor e `supabase_auth_admin` |
| logo depois | Conferência | `show`: `off`. Login e renovação: **200**. Admin cria conta: **500** na primeira chamada, **200** na seguinte, segundos depois. `PATCH`: 503 |
| 15:15:12 | Data API religada | `PATCH`: **204**; o resto, 200 |

Nenhuma conta das tentativas com o banco fechado ficou gravada.

**O que muda em relação à §7.8:**

- **O GoTrue respondeu 500 logo depois do `ALTER`, sem derrubar nada.** Na Fase H, login e
  renovação responderam 200 pela conexão aberta antes. O backend de `supabase_auth_admin`
  desta vez tinha nascido um segundo antes do `ALTER` terminar. Os dois comportamentos
  existem, e derrubar continua sendo passo, não precaução.
- **Depois da volta, o GoTrue continuou fechado até derrubar as conexões.** É o risco 3 da
  issue #30 — conexão aberta durante o fechamento segue fechada depois — medido agora também
  no GoTrue, e não só no backend do pooler. Sem derrubar, o app voltaria sem login.
- **A primeira chamada depois de derrubar pode falhar.** A conferência se repete antes de
  concluir que não abriu.

**A sequência, que a §5.1 passou a trazer** — medida aqui, num projeto de ensaio:
Vercel fora; Data API desligada; passo 3; `ALTER`; derrubar; conferir por conexão nova com
`backend_start` posterior ao `ALTER`, pela API de admin com a chave `service_role`, e por login,
renovação e `PATCH`. A volta: `RESET` numa transação `READ WRITE`; derrubar; conferir `show` e
a API de admin, repetindo; religar a Data API; conferir o `PATCH`. **A Vercel e o painel não
foram exercitados juntos**, e o tempo entre o clique na Data API e o efeito não foi medido.

#### O que o reensaio respondeu, e o que não

- **O critério de aceitação 2, no gerenciado:** comparador com código 0, restauração que
  desfaz, e a identidade distinguindo dois projetos do mesmo `cluster`.
- **`postgis`:** a exceção fixa que o mantenedor aprovou antes do reensaio não se mostrou
  necessária — a carga cria a extensão com o dono de produção. **A Fase I.2 decidiu declará-la
  assim mesmo** (§6.2), porque a Fase H mediu o contrário e o custo de errar é assimétrico: a
  leitura das duas medições está lá.
- **Um resíduo do ensaio anterior.** O worktree tinha `supabase/.temp/linked-project.json`
  apontando para o `h1`, já apagado, sem `project-ref`. O controle 1 da §7.2 confere só o
  `project-ref`, e passou. Nenhum comando desta fase usou o link.

#### A revisão independente

Correção e segurança rodaram em paralelo sobre o código e este registro. Nenhum bloqueador;
cinco achados mudaram o que está acima:

| Achado | Correção |
| --- | --- |
| Trocar o `project_id` desprotegia o ref velho: a `descartavel` abriria para o projeto velho, com o PII e os backups | `REFS_DE_PRODUCAO`, que só cresce; o ref do config tem de estar nela; a ordem escrita na §5.6 |
| Um `servidor` de loopback ou `socket` num alvo remoto faria a identidade voltar a ser só o `cluster` da leva, e o comparador aprovaria o retrato do projeto errado | A trava do alvo recusa os dois quando o host da URL não é local; §6.1 diz que só o session pooler foi medido |
| A `recarga` não exige alvo vazio: com o servidor da origem mudado, abriria para ela | A `recarga` exige `cluster` ou `oid` diferente |
| O texto dizia que a `trava.sh origem` lê o ref do `config.toml` | Corrigido acima: ela confere a URL contra o ref passado |
| "Não é credencial viva" era inferência | Marcado como inferido, com a conferência depois de cada link |

Exercitadas com `psql` simulado: loopback, `::1` e `socket` recusados em alvo remoto, e
`127.0.0.1` aceito em alvo local; `recarga` da mesma leva recusada; `project_id` fora da lista
recusado; ref de produção recusado na URL do alvo e na `descartavel`. **Esses testes da trava
não estão versionados**. A revisão de fechamento deixou três resíduos baixos, fora do fluxo
documentado: a recusa de loopback vale só para o alvo, e um retrato de antes de origem remota
com `servidor` de loopback tira a camada "o mesmo banco" (sobram a lista de refs e o alvo
vazio); um túnel SSH local até o banco dá host e servidor locais e passa por ela; e um alvo
local escrito como `[::1]` é recusado em falso.

**Limpeza:** os dois projetos apagados e conferidos pela `apagado`; o cofre destruído pela §5.6
(13 arquivos, zero depois) e a pasta removida; a origem de volta a zero contas, perfis e
submissões, com as 155 linhas de auditoria; os privilégios revogados; as credenciais de ensaio
apagadas.

**Não medido:**

- uma carga de produção de verdade, e o comparador contra ela;
- um alvo da mesma leva de produção, contra a trava do alvo;
- se o `servidor` muda num reinício ou troca de instância;
- as conexões de `supabase_admin`, que ninguém derrubou;
- a Vercel no fechamento.

---

## 8. O que este plano não cobre

- **O backup automático do painel.** Ele existe e é diário, e é o caminho mais provável
  para qualquer coisa que envolva `auth.users`. Não está descrito aqui porque nunca foi
  exercitado. Quando for, vira seção própria — e possivelmente passa a ser o caminho
  principal, com a §5 virando a alternativa. **A linha 4 do contrato da §1 vale aqui
  igual:** restaurar `auth` **como contenção** é proibido, e o painel é justamente o
  caminho mais curto para fazer isso sem passar pelo contrato. Quando o incidente também
  for de perda de dados, o caminho e o preço estão na mesma §1.
- **Point-in-time recovery.** O plano em uso não o oferece; a granularidade é a do último
  dump que alguém lembrou de tirar. É por isso que a §3 é regra, e não sugestão.
- **Storage.** Nenhum bucket existe ainda (`013` no plano do `data-model.md`). Quando
  existirem, arquivo não sai em `db dump`, e esta seção cresce.
- **As duas tabelas de vetor de `storage`.** Desde a Fase F o dump de dados sai com
  `-x storage.buckets_vectors -x storage.vector_indexes` (§3.3, §7.3 M2): elas **não são
  restauradas**, e a exclusão é escolha, não esquecimento. Elas pertencem a
  `supabase_storage_admin`, e a role que carrega o dump, `postgres`, só tem `select` nelas —
  medido em 13 de setembro de 2026 (§7.4): sem o `-x`, a carga é recusada por privilégio, no
  `COPY` até com a tabela vazia. Não há caminho por onde `postgres` as restaure, com `-x` ou
  sem ele; o que o `-x` muda é a carga falhar no fim ou nunca ter tentado. Hoje elas estão
  vazias e nenhum bucket existe, então a perda é nominal. **No dia em que houver bucket com
  busca vetorial, esta linha vira bloqueio**, e o caminho passa a ser o backup do painel.
- **Rollback do app junto com o do banco.** Reverter o deploy na Vercel e restaurar o
  banco são duas operações, e a ordem entre elas importa: schema velho com código novo
  quebra igual ao contrário.
