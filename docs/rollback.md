# Sportify — Como voltar de uma migration ruim

O [deploy.md](./deploy.md) diz como o banco vai para a nuvem. Este diz **como ele
volta**. Ele existe porque a `006` é a primeira migration desde que há usuários de
verdade em produção, e porque rede de segurança escrita depois da queda não é rede.

Escrito em 11 de setembro de 2026.

> **Ensaiado pela metade.** A §7.1 correu em 12 de setembro de 2026 e fechou tudo que
> depende do que o `supabase db dump` emite — inclusive três perguntas que este documento
> carregava em aberto, e que derrubaram quatro afirmações dele. A §7.2, que depende do
> Postgres gerenciado, não correu: privilégio, ownership e role numa restauração de
> verdade seguem sem prova.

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
| **Risco** | Baixo e conhecido | Alto: a §5 tem armadilha em cada passo |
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
perfil velho, devolve contagem de órfão zero na §6.4 e `diff` estrutural limpo na §6.2. O
banco fica errado de um jeito que nenhum dos dois instrumentos enxerga. Quem separa os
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
   auditoria depois da limpeza perde o rastro.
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
(`status.md` §4), e um projeto novo deve nascer igual — carregar `GRANT` por cima não tira
nada deles. Por isso a §5.5 manda rodar de novo o final da `004` depois de toda carga, e a
prova é a linha abaixo no retrato do alvo — só o dono dentro dos colchetes —, não a
presença do comando no arquivo.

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

**Fora da árvore do git, sempre.** O `supabase link` e o `db dump` exigem que você esteja
na raiz do repositório, onde vive o `supabase/config.toml` — então um nome relativo põe o
dump exatamente onde ele não pode estar: ao lado dos `.sql` versionados, a um `git add -A`
de distância de um commit com dados de gente real, num repositório com remote no GitHub.

```bash
export COFRE="$HOME/sportify-dumps"
mkdir -p "$COFRE"
```

O `.gitignore` também passou a cobrir `dump-*.sql` e `retrato-*.txt` — em qualquer
profundidade, porque o padrão não tem barra —, como segunda linha de defesa. Ela existe para o caso de alguém esquecer o `$COFRE` — não para
tornar aceitável escrever ali.

**O que esses arquivos contêm.** O dump de dados traz e-mail, nome, ano de nascimento e
cidade de todo mundo — e traz as linhas de `auth` (§2, pergunta 1, e §7.1): de
`auth.users`, hash de senha e os tokens de recuperação e de confirmação que estiverem
gravados; e, entre outras, `auth.identities`, `auth.sessions` e `auth.refresh_tokens`.
Refresh token é credencial viva — valor opaco conferido contra o banco, e não JWT
(§7.1). O `--role-only` pode trazer hash de senha de role. Trate os três como credencial,
não como backup: fora do repositório, fora de anexo de mensagem, e apagados assim que o
incidente fechar.

### 3.2. A string de conexão

Ela não vem do CLI. Vem do painel: *Project Settings → Database → Connection string →
URI*, e **contém a senha do banco**. Não a escreva em arquivo do repositório e não a
deixe em histórico de shell que você compartilhe.

```bash
read -rs URL_PRODUCAO && export URL_PRODUCAO   # cola a URI, não ecoa na tela
```

### 3.3. Os dumps

```bash
# 1. Confirme o projeto. Este é o passo que evita o acidente irreversível.
npx supabase projects list
#    O ref de produção é fwveqgtatklrgfaeamfx. Qualquer outro, pare.

npx supabase link --project-ref fwveqgtatklrgfaeamfx

# 2. Três dumps, porque um só não cobre o que a §2 descreve.
DATA=$(date +%Y%m%d%H%M%S)
npx supabase db dump -f "$COFRE/dump-$DATA-schema.sql"                 # estrutura de public
npx supabase db dump -f "$COFRE/dump-$DATA-dados.sql"   --data-only    # linhas de public, auth, storage... (§2)
npx supabase db dump -f "$COFRE/dump-$DATA-papeis.sql"  --role-only    # roles e privilégios

# 2b. O histórico de migrations, que nenhum dos três leva (§5.5). Comandos do guia oficial
#     da Supabase: gerados contra o banco local, nunca carregados (§7.3, M6). Sem dado de
#     usuário, mas do mesmo $DATA.
npx supabase db dump -f "$COFRE/dump-$DATA-historico-schema.sql" --schema supabase_migrations
npx supabase db dump -f "$COFRE/dump-$DATA-historico-dados.sql"  --schema supabase_migrations --data-only --use-copy

# 2c. Segredo no Vault? A chave-raiz não vem em dump nenhum e some com o projeto (§7.3, M10).
psql "$URL_PRODUCAO" -v ON_ERROR_STOP=1 -At -c "select count(*) from vault.secrets"
#    Tem de ser 0. Se não for, ou se der erro, o snapshot não basta sozinho: leia a §7.3,
#    M10, antes de apagar ou pausar qualquer projeto.

# 3. O retrato de antes, que é contra o que a restauração vai ser comparada (§6).
psql "$URL_PRODUCAO" -q -At -f scripts/verifica-banco.sql > "$COFRE/retrato-$DATA-antes.txt"

echo "$DATA"   # anote: é o sufixo de todos os arquivos deste snapshot
```

Guarde o valor de `$DATA`. Ele não sobrevive a uma janela de terminal nova, e a §5
precisa dele.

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
| `001` — `cities` + PostGIS | `drop table public.cities cascade` | O `cascade` **não é opcional**: sem ele o comando falha, porque `profiles.city_id` referencia. Com ele, a FK de `profiles` cai junto. PostGIS a v2 vai querer — não a derrube |
| `002` — `profiles` + trigger | `drop trigger on_auth_user_created on auth.users`, `drop table public.profiles cascade`, e `drop function public.handle_new_user, public.set_updated_at` | **Destrutivo, e o `cascade` engana.** Ele não leva `quiz_submissions` junto — derruba a FK dela para `profiles` e deixa a tabela de pé, com `user_id` apontando para nada. Todo perfil se perde; as contas em `auth.users` sobrevivem órfãs; e as duas funções não caem com a tabela, têm de ser derrubadas à mão (medido em 11 de setembro de 2026, no banco local) |
| `003` — `quiz_submissions` | `drop table public.quiz_submissions`, e `drop function public.enforce_submission_immutability` | **Destrutivo**: leva o histórico inteiro, que é imutável por desenho. A função fica para trás |
| `004` — grants explícitos | **Não reverta.** Corrija para a frente | Desfazê-la reabre escrita anônima na nuvem — é recriar o incidente de propósito |
| `005` — `update` por coluna | **Não reverta.** Corrija para a frente | Desfazê-la devolve `update` na tabela inteira, e qualquer sessão válida passa a reescrever `created_at` e `avatar_path` pelo PostgREST |

As duas últimas linhas não trazem comando **de propósito**: nesta tabela, a coluna do
meio é o que se digita, e as duas únicas reversões que alargam privilégio não devem ser
fáceis de colar.

**A `006` será aditiva** (`sports` + seed), e por isso a mais fácil da lista: revertê-la
é `drop table public.sports`, sem perda — o catálogo de verdade vive no repositório, em
`src/features/sports/catalog/`. A tabela é cópia, não fonte.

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

Enquanto o app estiver no ar, gente continua se cadastrando e respondendo quiz — e tudo
que entrar entre o snapshot e a restauração morre na restauração. Na Vercel, o caminho
mais rápido é despublicar o deploy ou pôr o projeto em manutenção. **A hora em que as
escritas pararam é o que define o que se perdeu**, e ela vai para o `status.md` depois.

### 5.2. Restaure num projeto novo, não por cima do estragado

Esta é a decisão mais importante da seção, e é contraintuitiva.

O `supabase db dump` emite `create table`, não `drop table if exists`. Restaurar por
cima de um banco que já tem as tabelas **falha em todas as linhas** — `42P07 relation
already exists` no schema, `23505 duplicate key` nos dados — e deixa exatamente o que
estava lá. O alvo de uma restauração precisa estar **vazio**.

Então o caminho é:

1. Crie um projeto Supabase novo.
2. Restaure nele.
3. Verifique (§6).
4. **Só então** reaponte o app: troque `NEXT_PUBLIC_SUPABASE_URL` e
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` na Vercel e redeploy.

O projeto estragado fica de pé, intocado, enquanto isso. Se a restauração correr mal,
não se perdeu nada: ele ainda está lá. É a diferença entre ter uma segunda tentativa e
não ter. **Isso protege contra restauração malsucedida, não contra quem ainda tem a
conta:** num incidente de comprometimento, a §1 manda apagá-lo depois que o alvo estiver
verificado e a evidência, preservada — e anotar antes o que só existe no painel dele.

> **Preço a saber antes:** o projeto novo tem URL e chaves novas, e as sessões ativas
> morrem — todo mundo precisa entrar de novo. E o dump de dados carrega `auth.users`
> (§2, pergunta 1), então a carga tenta levar `auth` junto. E a linha 4 do contrato da
> §1 vale aqui inteira — num incidente de comprometimento, `auth` não se restaura
> **para conter**, nem por este caminho nem pelo backup automático do painel (§8). Se houver perda de dados junto, o caminho é o do incidente de duas linhas, na §1.

### 5.3. Confirme o alvo antes de digitar

A §3 tem essa trava para o dump, que é inofensivo. Aqui ela importa dez vezes mais,
porque o comando é destrutivo e porque você acabou de trabalhar contra produção — a
variável certa pode estar exportada na mesma janela.

```bash
read -rs URL_DO_ALVO && export URL_DO_ALVO   # a URI do projeto NOVO, pela mesma regra da §3.2
psql "$URL_DO_ALVO" -q -At -c "select current_database(), inet_server_addr();"
#    Confira que NÃO é produção antes de seguir.
```

### 5.4. A ordem, e o silêncio que a carga de dados compra

```bash
psql "$URL_DO_ALVO" -v ON_ERROR_STOP=1 --single-transaction -f "$COFRE/dump-$DATA-papeis.sql"
psql "$URL_DO_ALVO" -v ON_ERROR_STOP=1 --single-transaction -f "$COFRE/dump-$DATA-schema.sql"
```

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

**Se qualquer carga falhar — papéis, schema, dados ou histórico —, a decisão segura é
parar.** Com `ON_ERROR_STOP=1` e `--single-transaction`, nada daquele arquivo foi gravado —
os carregados antes dele, sim, porque cada `psql` desta seção e da §5.5 é uma transação
própria (§7.3, M3). Não tire o
`ON_ERROR_STOP` e não rode o resto do arquivo à mão. Comentar linha só é admitido em dois
casos, os que o guia oficial documenta, e cada linha comentada vai anotada para o
`status.md`:

- **A linha `GRANT "postgres" TO "cli_login_postgres"`**, no arquivo de papéis, e só ela,
  quando o erro for o que o guia documenta para ela: `permission denied to grant role
  "postgres"`. Depois da carga, confira se a role ficou no alvo
  (`select 1 from pg_roles where rolname = 'cli_login_postgres'`). O guia trata disso num
  erro à parte — a CLI falhando ao recriar a role clonada (`0LP01`) —, e ali a resposta é
  apagá-la (`drop role if exists cli_login_postgres`) para a CLI recriá-la com os
  privilégios certos. Conferir antes é prudência, não passo do guia.
- **Uma `ALTER ... OWNER TO "supabase_admin"`** no arquivo de schema — só a que falhou, não
  todas — e **só no ensaio**, nunca numa restauração de verdade. O motivo é que a troca
  pode passar sem ninguém ver: o objeto passa a ser de quem carregou o dump, e o
  `verifica-banco.sql` de hoje não lê dono de objeto — só o enxerga de viés, pela ACL,
  quando o objeto está em `public` e tem ACL explícita. Fora de `public`, ou com ACL nula,
  o `diff` sai limpo (§7.3, M9). Numa restauração de
  verdade, erro de ownership é caso de parar enquanto o retrato não ler ownership.

Qualquer outro erro diz que o procedimento está errado, e a resposta é voltar a este
documento, não contornar o erro.

Agora a carga de dados. Ela não precisa de preparo nenhum:

```bash
psql "$URL_DO_ALVO" -v ON_ERROR_STOP=1 --single-transaction -f "$COFRE/dump-$DATA-dados.sql"
```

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
isso a §6.4 ganhou o item 3: **conferir que não sobrou órfão** é verificação obrigatória
depois de toda carga, não zelo extra.

### 5.5. Recrie o que o dump deixou para trás

A §2 lista quatro objetos, e o histórico de migrations é um quinto, que a §2 não
catalogava. Depois da carga, recrie o que faltar — os quatro, copiando os comandos das
migrations que os criaram, que são a fonte e estão versionadas; o histórico, pelo dump
próprio da §3.3:

| O que | De onde copiar | Situação |
| --- | --- | --- |
| Trigger `on_auth_user_created` em `auth.users` | `20260804000002_profiles.sql` | **Obrigatório.** Medido em 12/09/2026: não está no dump de schema |
| `alter default privileges` do schema | final de `20260908000004_grants_explicitos.sql` | **Rode sempre** — é idempotente. O dump de schema traz `ALTER DEFAULT PRIVILEGES`, mas só `GRANT`: o `REVOKE` da `004` não viaja (§2.2). E **quantos comandos vêm depende de onde o dump saiu**: seis no do banco local, medido em 12 de setembro de 2026; nove no de produção (`status.md` §4, lido de `db dump --linked`). Nenhum dos dois números é valor esperado. Depois, confira no retrato (§6.3, seção 6) pelo critério da §2.2: na linha `public\|postgres\|tipo=r`, só o dono dentro dos colchetes, sem `anon`, `authenticated` ou `service_role` — exigido também com `diff` limpo, e não no lugar dele |
| Extensão `postgis` em `extensions` | `20260804000001_extensions_and_cities.sql` | Confira no retrato (seção 1) |
| Histórico de migrations (`supabase_migrations.schema_migrations`) | Os dois arquivos `historico` da §3.3, num `psql` próprio, pelo comando do guia oficial (§7.3, M6) | **Obrigatório, e não percorrido.** Medido em 12/09/2026: o ledger não está em nenhum dos três dumps de sempre. Sem ele, o próximo `db push` reaplica as cinco migrations no banco restaurado e bate `42P07` — e o caminho normal da §4 fica fechado depois de restaurar |

As roles (§2.4) o projeto Supabase já traz — não se recriam.

O trigger é o único da lista que **não** aparece no retrato como ausente por acidente:
ele vai faltar sempre, em toda restauração, porque nunca esteve no arquivo. Recriá-lo é
passo do procedimento, não conserto de imprevisto.

### 5.6. Verifique, e só então religue

Rode a §6 inteira. Só depois reaponte a Vercel, religue as escritas, e registre no
`status.md` o que se perdeu e por quê.

---

## 6. A verificação: o que a restauração tem que provar

O `scripts/verifica-banco.sql` imprime o estado estrutural do banco em linhas ordenadas
e comparáveis.

### 6.1. Com qual role

**A role precisa de `bypassrls`.** Sem ele, as contagens da seção A voltam **zero sem dar
erro** — as políticas de `profiles` e `quiz_submissions` comparam com `auth.uid()`, que é
nulo fora de uma requisição. Dois bancos, dois zeros, `diff` limpo, e a seção que existe
para dizer se os dados vieram diz que sim.

A linha `0-identidade` do retrato mostra isso, e é a primeira coisa a ler:

```
0-identidade|postgres|role=postgres|superuser=false|bypassrls=true|PostgreSQL 17.6
```

Note que não é preciso ser superusuário. É preciso ser `bypassrls=true`.

### 6.2. Como rodar

```bash
psql "$URL_PRODUCAO"  -q -At -f scripts/verifica-banco.sql > antes.txt
psql "$URL_DO_ALVO"   -q -At -f scripts/verifica-banco.sql > depois.txt
diff antes.txt depois.txt
```

O `-q` não é opcional: sem ele o `psql` injeta `SET` na saída e polui o `diff`.

### 6.3. Como ler

**Antes do `diff`, confira três coisas em cada arquivo:**

1. A primeira linha é `0-identidade|…`. Se o arquivo estiver vazio, o retrato **não foi
   tirado** — e dois arquivos vazios dão um `diff` limpo.
2. A última linha é `Z-fim|retrato completo`. Se não for, a consulta abortou no meio.
3. A linha `0-identidade` diz `bypassrls=true` nos dois.

**A seção `0-identidade` diverge de propósito** — nomes de banco e de role são
diferentes, e a versão do Postgres pode ser. Leia-a; não exija igualdade.

**As seções 1 a 9 são estruturais: diferença nelas é defeito.** Elas cobrem extensões,
relações (tabelas, views e matviews) com RLS e opções, políticas verbo a verbo com a
expressão inteira, privilégios por papel e **por coluna** — que é onde a `005` vive —,
privilégios padrão do schema, triggers inclusive os de `auth`, funções com
`security definer`, `search_path` e ACL, e chaves estrangeiras com o `on delete`.

**A seção `A-contagem` diverge legitimamente** entre dois momentos. Ela serve para ver se
os dados vieram, não para exigir igualdade.

### 6.4. O que o `diff` não cobre

Quatro coisas, e elas fecham a verificação à mão:

1. **Um cadastro novo produz perfil?** Crie uma conta no banco restaurado e confirme que
   nasceu a linha em `profiles`. É o único teste que pega a §2.1 de ponta a ponta — o
   retrato mostra que o trigger existe, não que ele funciona.
2. **A RLS barra o que deve barrar?** Com a chave `anon` do projeto restaurado, um
   `delete` em `profiles` pelo PostgREST tem que responder 401, não 204. É literalmente
   a medição que gerou a `004`.
3. **Sobrou órfão?** A carga de dados roda com a checagem de FK desligada (§5.4), então
   inconsistência entra sem reclamar. Estas três consultas têm de voltar zero:

   ```sql
   select count(*) from public.profiles p
     where not exists (select 1 from auth.users u where u.id = p.id);
   select count(*) from public.quiz_submissions q
     where not exists (select 1 from public.profiles p where p.id = q.user_id);
   select count(*) from public.profiles p
     where p.city_id is not null
       and not exists (select 1 from public.cities c where c.id = p.city_id);
   ```

4. **A mutação indesejada sumiu?** Se a restauração existe para desfazer algo, confirme
   que aquilo não está mais lá.

---

## 7. O ensaio — registro

O ensaio tem duas metades, e elas se separam por uma linha clara: **o que depende do que
o CLI emite** corre no local e já correu; **o que depende do Postgres gerenciado** precisa
de um projeto na nuvem e não correu. A §7.3 não é metade nenhuma: é o que o ensaio vai
executar, escrito antes de ele correr.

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

### 7.2. A metade gerenciada — pendente

> **Não executada.** Enquanto esta subseção estiver assim, a §5 é raciocínio verificado
> contra o schema e contra o conteúdo dos dumps — não procedimento percorrido.

Ela corre contra um projeto Supabase **descartável e gerenciado**. **Produção participa de
uma coisa só: o dump, que é leitura.** Nenhum passo altera o banco de produção.

1. Dump de produção pelos comandos da §3, e o retrato de antes.
2. Criar o projeto de ensaio e restaurar nele, pela §5 inteira.
3. Verificação da §6 completa, incluindo os quatro itens à mão.
4. **Mutação controlada, no projeto de ensaio** — nunca em produção: criar uma tabela
   descartável, alterar um grant e inserir uma linha marcada.
5. **Esvaziar o alvo e restaurar de novo**, porque a §5.2 vale aqui também — restaurar
   por cima não desfaz nada, falha em toda linha:

   ```bash
   psql "$URL_DO_ALVO" -v ON_ERROR_STOP=1 -c "drop schema public cascade; create schema public;"
   ```

   Depois repita a carga da §5.4 e confirme que a mutação do passo 4 **sumiu**. É o que
   prova que a restauração desfaz, e não só que ela carrega.

   Esta é a variante "esvaziar o alvo" da §5, e o ensaio a exercita de propósito — mas
   note a fronteira: **o contrato da §1 não a admite em produção.** A linha 3 manda alvo
   limpo em projeto novo, justamente para o estragado continuar de pé. Ela é percorrida
   aqui porque é o único jeito de provar que a restauração *desfaz*, e não só que carrega,
   sem criar um projeto novo a cada passagem. Note que `drop schema public cascade`
   **não** toca `auth` — então esta passagem não reexercita a carga de `auth.users`.
6. Apagar o projeto de ensaio, os dumps e os retratos.

O que fica registrado aqui quando ela correr: data, versão da CLI, ref do projeto de
ensaio, duração, a saída do `diff`, e **as correções que o próprio ensaio impuser a este
documento** — que são a parte mais valiosa. A §7.1 já mostrou o tamanho disso: quatro
afirmações caíram numa tarde, e duas delas eram procedimento que alguém teria seguido.

### 7.3. A variante candidata, e onde a §5 diverge do guia oficial

> **Candidata, não validada.** Nada nesta subseção foi executado como restauração. Os
> fatos marcados como medidos vêm de **ler os arquivos** que os comandos geram contra o
> banco local — não de carregá-los num alvo. Foi exatamente a confusão entre as duas
> coisas que derrubou a §5 da primeira vez. Quem executa esta variante é o ensaio: primeiro
> no local, para ver onde ela quebra; depois no gerenciado. A redação da §5 só muda depois
> disso.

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
# Origem. Nada de `supabase link`: toda chamada leva a URL explícita (M1). Sem o link, a
# conferência do ref sai do `projects list` e vai para a própria URL — sem imprimi-la.
[[ "$URL_PRODUCAO" == *fwveqgtatklrgfaeamfx* ]] && echo "ref de produção: ok" || echo "PARE: a URL não é de produção"
DATA=$(date +%Y%m%d%H%M%S)
npx supabase db dump --db-url "$URL_PRODUCAO" -f "$COFRE/dump-$DATA-papeis.sql" --role-only
npx supabase db dump --db-url "$URL_PRODUCAO" -f "$COFRE/dump-$DATA-schema.sql"
npx supabase db dump --db-url "$URL_PRODUCAO" -f "$COFRE/dump-$DATA-dados.sql" \
  --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
npx supabase db dump --db-url "$URL_PRODUCAO" -f "$COFRE/dump-$DATA-historico-schema.sql" \
  --schema supabase_migrations
npx supabase db dump --db-url "$URL_PRODUCAO" -f "$COFRE/dump-$DATA-historico-dados.sql" \
  --use-copy --data-only --schema supabase_migrations
psql "$URL_PRODUCAO" -q -At -f scripts/verifica-banco.sql > "$COFRE/retrato-$DATA-antes.txt"
psql "$URL_PRODUCAO" -v ON_ERROR_STOP=1 -At -c "select count(*) from vault.secrets"
#    M10: tem de ser 0. Diferente de zero, ou erro: pare antes de qualquer carga.

# Alvo: projeto novo, confirmado pela §5.3. Uma transação para papéis, schema e dados (M3).
psql \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --file "$COFRE/dump-$DATA-papeis.sql" \
  --file "$COFRE/dump-$DATA-schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$COFRE/dump-$DATA-dados.sql" \
  --dbname "$URL_DO_ALVO"

# O histórico, numa transação própria (M6).
psql \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --file "$COFRE/dump-$DATA-historico-schema.sql" \
  --file "$COFRE/dump-$DATA-historico-dados.sql" \
  --dbname "$URL_DO_ALVO"
```

Depois da carga: a §5.5 inteira (o trigger `on_auth_user_created` e o final da `004`, M7 e
M12), e a §6. O `--db-url` precisa da URI **percent-encoded**, como diz o `--help` da CLI;
senha com caractere especial quebra o comando antes de conectar. Codifique-a na própria
máquina, e nunca numa ferramenta web nem passando a senha como argumento de um comando.

**Preço da variante, escrito e não resolvido:** com `--db-url`, a URI inteira — senha
incluída — fica na lista de processos enquanto cada dump roda, visível para quem tiver
acesso à máquina. Pelo caminho linkado da §3.3 a CLI obtém a senha de outro jeito — não
foi verificado se ela chega ao argv de algum processo. O `psql "$URL_..."` deste documento
inteiro sempre expôs.

A conferência de ref na primeira linha **não interrompe nada**: se o bloco for colado
inteiro, os dumps rodam mesmo com "PARE" na tela. Rode essa linha sozinha, e leia antes de
seguir.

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
| **M1** | Como o dump alcança a origem | §3.3: `supabase link` na produção, dumps pelo projeto linkado | `--db-url` nos dumps, sem link (o guia só linka para o `db diff`, M7) | O link fazia as vezes de trava de projeto (conferir o ref antes) | A §5 deixa o CLI linkado a produção pelo resto do procedimento: foi assim o quase-acidente da §7.1, e é o `S8`. A variante não linka, e a conferência do ref da **origem** passa a ser feita sobre a própria URL, na primeira linha dela; a trava do **alvo** continua sendo a da §5.3, e fortalecê-la é outro trabalho (achado `S2`). Custo: a senha no argv (ver o preço, acima). **Hipótese, não verificada:** o erro do `cli_login_postgres` que o guia documenta sugere que a CLI cria essa role no projeto quando opera por ele — se for assim, o caminho linkado da §3.3 escreve em produção, e a frase da §7.2 "nenhum passo altera o banco de produção" não vale para ele | Adotada sem medir; a hipótese, no gerenciado |
| **M2** | Formato e alcance do dump de dados | `INSERT`, sem exclusões | `--use-copy`, com `-x storage.buckets_vectors -x storage.vector_indexes` | Nenhum motivo escrito | **Medido:** as duas tabelas existem no local; o dump `INSERT` as declara, e o `--use-copy` com `-x` não. O guia não diz por que as exclui. No local, o dono das duas é `supabase_storage_admin`, e `postgres` tem `select` mas não `insert` nelas. Previsão: sem `-x`, a carga delas pode colidir ou ser recusada por privilégio, se houver linha (`C1.2`/`S9`). Segunda hipótese: na nuvem a falha pode vir já no **dump**, e aí o dump de rotina da §3.3, que não usa `-x`, também quebra. E `COPY` falha por tabela, não por linha — o que numa transação única dá no mesmo | Local para a carga; gerenciado para o dump e para o privilégio |
| **M3** | Quantas transações | Três `psql`, cada um com a sua | Um `psql` para papéis, schema e dados | Nenhum motivo escrito | Na §5, uma falha na carga de dados (a colisão do `C1.2`) deixa papéis e schema **já confirmados** no alvo, e a segunda tentativa exige projeto novo ou limpeza — e limpeza é o `C3.4`. No guia, qualquer falha desfaz tudo | Ensaio local |
| **M4** | Papéis | Carga à parte, com previsão de `42710 role already exists` | Carregados junto, com um erro conhecido: `permission denied to grant role "postgres"` na linha `GRANT "postgres" TO "cli_login_postgres" ...`, que o guia manda comentar | A §5 supôs `CREATE ROLE` no dump | **Medido:** zero `CREATE ROLE`. O arquivo local tem `SET default_transaction_read_only = off`, três `ALTER ROLE` (`anon`, `authenticated`, `authenticator` com `statement_timeout`), `GRANT SET ON PARAMETER "log_min_messages" TO "supabase_realtime_admin"` e `RESET ALL`. Não tem a linha do `cli_login_postgres` — a role só existe onde a CLI fez login, então ela deve aparecer no dump da nuvem. Previsão: as linhas candidatas a recusa para `postgres` são o `GRANT SET ON PARAMETER` e a do `cli_login_postgres`. É o `C3.3`: a decisão segura, parar, está na §5.4 | Local para o arquivo local; gerenciado para o da nuvem |
| **M5** | `session_replication_role = replica` | Confia na primeira linha do dump de dados | `--command` explícito entre o schema e os dados | Medido que a linha está no dump (§2) | **Medido:** a linha continua sendo a primeira também no dump `--use-copy`, e no de histórico. O `--command` do guia é redundante com o arquivo — a diferença está no ponto de falha, se o `SET` for recusado (`C1.3`): na §5, depois de papéis e schema já confirmados (M3); no guia, antes de qualquer dado, e tudo volta | Gerenciado — `C1.3` só se prova lá |
| **M6** | Histórico de migrations | Não existia (`C4.1`) | Dump próprio `--schema supabase_migrations`, schema e dados, num `psql` à parte | A §5 não sabia do ledger | **Medido:** zero ocorrência de `supabase_migrations` nos dumps de schema e de dados. O de histórico traz `CREATE SCHEMA IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, e um `ADD CONSTRAINT "schema_migrations_pkey" PRIMARY KEY` **sem** `IF NOT EXISTS`; o de dados traz as cinco versões por `COPY`, e a tabela tem três colunas — `version`, `statements` (o texto das migrations, que já está no repositório) e `name`; nenhuma identifica conta. Os dois arquivos já entraram na §3.3 (2b) e na §5.5. Previsão: num alvo que já tenha o ledger com chave primária, o `ADD CONSTRAINT` falha e a transação volta. Projeto novo da nuvem não tem ledger antes do primeiro `db push`; **o local tem**, porque o `supabase start` aplica as migrations (ver o fim desta subseção) | Ensaio local, com alvo sem migrations aplicadas |
| **M7** | Objetos em `auth` e `storage` criados pelo projeto | Recria o trigger `on_auth_user_created` copiando da migration `002` (§5.5) | `supabase db diff --linked --schema auth,storage` com link no projeto **antigo**, e restaurar à parte | A fonte versionada existe, e é exata | **Os dois não dão no mesmo.** O `db diff` compara o banco com as migrations do repositório (`--help`: *"Diffs local migration files against the linked project"*). O trigger nasce na `002`, existe dos dois lados, e o `diff` não o emite — seguindo só o guia, **o trigger continua faltando**. O `diff` pega só o que foi criado fora de migration, pelo painel, que a §5 não vê: é complemento, não substituto. A variante mantém a §5.5. O caminho do guia linka a produção (M1), mas a CLI instalada aceita `--db-url` no `db diff` — **não exercitado**. **Medido:** o dump de schema não tem trigger nenhum em `auth` | Ensaio local, para o complemento |
| **M8** | Extensões e webhooks | A §2.3 diz que o projeto novo não traz a extensão; a §5.5 manda conferir `postgis` **depois** da carga | Habilitar extensões não padrão e webhooks **antes** da carga | A §2.3 foi escrita pelo schema, sem ler o dump | **Medido:** o dump de schema traz `CREATE EXTENSION IF NOT EXISTS` para `pg_net`, `pg_stat_statements`, `pgcrypto`, `postgis`, `supabase_vault` e `uuid-ossp`. Previsão: no local passa; no gerenciado, `CREATE EXTENSION` dentro da carga pode ser recusado para `postgres`, e a transação inteira volta. Webhooks: nenhuma migration os usa | Gerenciado |
| **M9** | Ownership `supabase_admin` | Silêncio | Se der erro de permissão, comentar `ALTER ... OWNER TO "supabase_admin"` no schema | A §5 não sabia | **Medido:** no dump local, zero linhas `OWNER TO "supabase_admin"` — todo `OWNER TO` é `"postgres"`. Previsão: não aparece no local; pode aparecer no dump da nuvem. Comentar a linha muda o dono do objeto para quem carregou o dump, e **o retrato só vê isso de viés**: o `verifica-banco.sql` não lê `relowner` nem `proowner`. O dono aparece indiretamente — como grantee na seção 4 quando a tabela tem ACL explícita, como grantor no ACL da seção 8, e no `defaclrole` da seção 6 —, e só em `public`. Objeto fora de `public`, ou com ACL nula, troca de dono com `diff` limpo. Por isso a §5.4 só admite comentar no ensaio, a linha que falhou, anotada — e a exceção de ownership tem de estar declarada antes do ensaio, num lugar que o verificador ainda não tem | Gerenciado |
| **M10** | Vault e chave-raiz | Silêncio | Copiar a chave-raiz do projeto antigo para o novo **antes** de pausar ou apagar o antigo | A §5 não sabia | **Medido:** `supabase_vault` instalada no local, `vault.secrets` com zero linhas; nenhuma migration usa vault. Previsão: se produção tiver segredo, ele volta cifrado e ilegível, e a chave some com o projeto velho — que a §1 manda apagar num incidente de comprometimento. Por isso a contagem entrou na §3.3, com a instrução de não apagar nem pausar projeto sem resolver o que não der zero, e na variante, com a ordem de parar antes da carga; e a chave-raiz entrou na lista do que anotar antes de apagar o projeto (§1). **Com uma ressalva:** num incidente de comprometimento, copiar a chave-raiz leva ao alvo segredos possivelmente vazados, sob a mesma chave — ali eles são para rotacionar, não para migrar | Leitura em produção — metadado, sem restauração |
| **M11** | Publicações do Realtime | Silêncio | Reabilitar as publicações das tabelas que as usavam | A §5 não sabia | **Medido:** a publicação `supabase_realtime` existe; o dump de schema só traz `ALTER PUBLICATION ... OWNER TO "postgres"`; nenhuma migration põe tabela nela. Não se aplica hoje, e vira passo no dia em que uma tabela entrar | Não se aplica |
| **M12** | Default privileges | Roda o final da `004` sempre (§5.5) | Silêncio | Medido na §2.2: o dump só traz `GRANT` | O guia sozinho entrega o alvo com os defaults do projeto novo. A variante mantém o passo da §5.5 | Gerenciado, para o estado de um projeto novo |
| **M13** | Recarregar o mesmo alvo | O ensaio da §7.2 esvazia com `drop schema public cascade; create schema public` e recarrega | Sempre projeto novo | Provar que a restauração desfaz sem criar um projeto por passagem | É o `C3.4`. **Medido:** o dump de schema traz `GRANT USAGE ON SCHEMA "public"` para `postgres`, `anon`, `authenticated` e `service_role` — a previsão de que `anon` e `authenticated` ficariam sem alcançar tabela nenhuma pode não se confirmar, porque a recarga devolve o `USAGE`. O que o `drop` leva e a recarga não devolve: o `REVOKE` da `004` (M12) e as regras de default do `supabase_admin` em `public` (issue #31). A variante não esvazia: toda passagem é contra um alvo novo | Ensaio local |
| **M14** | Conexão | §3.2: a URI do painel | *Session pooler* por padrão; direta só com IPv6 ou com o add-on de IPv4 | A §3.2 não distinguiu os dois | Pelo pooler, o usuário da URI é `postgres.<ref>` e a conexão passa por um intermediário — o que pesa na trava da §5.3 e na identidade do retrato, que os achados `S2` e `C2.1` já apontam como frágeis, e que ninguém mediu por esse caminho. A direta pode nem conectar sem IPv6 | Gerenciado |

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
- **A origem local precisa ter forma.** Hoje o banco local tem zero usuários, zero perfis e
  zero submissões. Uma carga que não tem linha de `auth.users` não testa o `C1.2`.
- **Nenhuma linha acima vira "funciona" no local.** M5, M8, M9, M10, M12 e M14 só se decidem
  no gerenciado.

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
- **Rollback do app junto com o do banco.** Reverter o deploy na Vercel e restaurar o
  banco são duas operações, e a ordem entre elas importa: schema velho com código novo
  quebra igual ao contrário.
