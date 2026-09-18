# Deploy — Supabase na nuvem e Vercel

Este é o runbook do primeiro item da Fase 5. Ele vem **antes** do E2E e do polimento de
propósito: plumbing de deploy é risco de integração externa, não acabamento. Variável de
ambiente faltando, callback de auth, allowlist de redirect, confirmação de e-mail e
cookie em domínio real são coisas que só falham lá — e falhar lá enquanto o projeto ainda
é barato de mexer custa menos do que descobrir tudo junto na véspera da entrega.

**Executado em 8 de setembro de 2026.** Projeto `fwveqgtatklrgfaeamfx` em `sa-east-1`,
servindo `https://sportify-cyan.vercel.app`. O que segue continua valendo como runbook —
para refazer o ambiente, para criar um segundo, ou para entender por que cada peça está
como está —, e traz anotado o que só se descobriu executando.

Este documento é o caminho de ida. O de volta — o que fazer quando uma migration sobe
errada — é o [rollback.md](./rollback.md), e a regra que ele impõe a qualquer `db push`
daqui em diante é uma só: **dump antes, sempre.**

## 0. O que muda de local para nuvem

Três divergências, e o que se faz com cada uma:

| Divergência | Decisão |
| --- | --- |
| `enable_confirmations` era `false` no local e `true` esperado em produção | **Resolvida.** Ligada também no local. O caminho feliz do cadastro em dev (`signUp` devolve sessão e redireciona para `/quiz`) não existe em produção, onde `data.session` volta nulo e a tela certa é a de "confira seu e-mail". Testar em dev um fluxo que não existe em produção é o tipo de divergência que esconde bug — e o E2E da etapa seguinte herdaria o engano. Com o Mailpit em `http://127.0.0.1:54324`, o custo em dev é um clique a mais |
| `site_url` e `additional_redirect_urls` apontam para `localhost` | Resolvida por `[remotes.producao]` — ver §2. Allowlist de produção não hospeda localhost |
| As chaves do Supabase local são fixas e públicas; as da nuvem não | As da nuvem vivem só no painel da Vercel e no `.env.local`, nunca no repositório |

## 1. Criar o projeto na nuvem

Precisa de conta em [supabase.com](https://supabase.com). Região: **South America (São Paulo)**
— `sa-east-1`, a mais perto da Grande Vitória.

```bash
npx supabase login                      # abre o navegador
npx supabase link --project-ref <ref>   # o ref está na URL do painel
npx supabase db push                    # aplica as 3 migrations versionadas
```

`db push` aplica exatamente os mesmos arquivos de `supabase/migrations/` que o
`db:reset` local aplica. Se as duas pontas divergirem, o `push` recusa em vez de
adivinhar — é para isso que as migrations são versionadas.

Guarde a senha do banco que o painel pede na criação: ela não é recuperável, só
redefinível. Mas **nem o `link` nem o `db push` a pedem** — os dois autenticam pelo token
da conta, guardado pelo `supabase login`. A senha serve para conexão direta ao Postgres,
num cliente SQL por exemplo.

O `login` precisa de um terminal de verdade: o fluxo abre o navegador e espera, então
falha com `LegacyLoginMissingTokenError` em ambiente sem TTY. Quem estiver preso nisso
gera um Personal Access Token em `supabase.com/dashboard/account/tokens` e usa
`supabase login --token`.

## 2. O bloco de produção no `config.toml`

A CLI aceita `[remotes.<nome>]` para sobrescrever o config base quando o projeto linkado
casa com o `project_id`. É o que permite ao mesmo arquivo servir aos dois ambientes sem
`env()` espalhado: o config base continua descrevendo o Supabase local, e o bloco abaixo
descreve a nuvem.

Que a CLI 2.111.0 realmente lê esse bloco foi verificado com dois controles: uma tabela
inventada (`[zzz_nao_existe]`) passa batido, mas `site_url = 12345` dentro de
`[remotes.producao.auth]` derruba o parse com `ProjectConfigParseError`. Se `remotes`
fosse ignorado, os dois teriam passado.

Já está no fim de `supabase/config.toml`, com o ref e o domínio de verdade. A regra
que não é óbvia: **o que não for sobrescrito aqui sobe do config local** — foi por isso
que `rate_limit` entrou no bloco, senão o limite de 100 e-mails que existe para a suíte
de e2e iria para produção junto. O esqueleto é este:

```toml
[remotes.producao]
project_id = "<ref-do-projeto>"

[remotes.producao.auth]
site_url = "https://<projeto>.vercel.app"
# Sem localhost. Os previews da Vercel têm domínio novo a cada branch, e o
# `emailRedirectTo` é montado a partir do host da requisição (`origemDaRequisicao`),
# então o link do e-mail num preview aterrissa no domínio do preview. Fora da
# allowlist, o Supabase troca em silêncio pelo `site_url` e o usuário cai na produção.
additional_redirect_urls = [
  "https://<projeto>.vercel.app/**",
  "https://<projeto>-*.vercel.app/**",
]

[remotes.producao.auth.email]
# Desligada desde 9 de setembro de 2026 — ver status.md §5. Espelha o bloco local:
# confirmação ligada de um lado só é divergência de ambiente.
enable_confirmations = false

[remotes.producao.auth.rate_limit]
# O padrão da CLI. Sem esta linha, o limite alto que o config local usa para a suíte de
# e2e poder rodar duas vezes na mesma hora subiria para produção junto.
email_sent = 2
```

Depois:

```bash
npx supabase config push    # confira o diff que ele imprime antes de confirmar
```

Ele pergunta `Do you want to push auth config to remote` — só a seção de auth, não o
config inteiro. E o `db push` imprime `Loading config override: [remotes.producao]`
quando o bloco está sendo aplicado; se essa linha não aparecer, o `project_id` não casou
com o projeto linkado e o que vai subir é o config local.

## 3. Vercel

Importar o repositório em [vercel.com](https://vercel.com). O Next.js é detectado
sozinho; nada de build command customizado.

As duas variáveis, em **todos** os ambientes (Production, Preview e Development):

| Variável | Onde achar |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | painel do Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | mesma tela |

São as únicas que o app exige — `src/lib/supabase/env.ts` valida as duas na carga do
módulo e falha o build com o nome da que faltou, em vez de deixar o erro aparecer no meio
de uma request.

A `anon key` é pública por desenho: ela vai no bundle do navegador de qualquer jeito, e o
que protege os dados é a RLS, não o segredo da chave. A `service_role`, essa sim secreta,
**não** entra na Vercel — o app não usa nenhuma.

## 4. Smoke test em produção

Não é o E2E, e o E2E não substitui isto: a suíte roda contra o Supabase local, então nada
do que está nesta tabela é exercitado por ela. É justamente a diferença entre os dois
ambientes que esta lista existe para pegar.

Prefira perguntar à API do projeto em vez de ler o painel: a tela mostra o que a
configuração pretende, a API responde o que ela faz. Foi essa distinção que revelou o
problema de privilégios da §5.

| Checar | Como |
| --- | --- |
| Só as migrations esperadas aplicaram | `supabase migration list`: `local` e `remote` casando linha a linha |
| `anon` lê `cities` e **não escreve em nada** | `GET /rest/v1/cities` devolve as 4 cidades; `DELETE` em `cities`, `profiles` e `quiz_submissions` devolve 401 `42501`. Um `204` aqui significa que o privilégio existe e só a RLS está segurando — leia a §5 |
| A confirmação de e-mail está no estado esperado | `GET /auth/v1/settings` → `mailer_autoconfirm: true` desde que ela foi desligada (`status.md` §5). Era `false` até 9 de setembro de 2026 |
| A landing responde e as páginas de esporte saíram do build | Abrir `/` e `/esporte/surf` sem sessão |
| Cadastro manda o e-mail de verdade | Criar conta → deve aparecer "confira seu e-mail", **não** ir direto para `/quiz` |
| O link do e-mail volta para o domínio certo | Abrir o link → `/auth/callback` → sessão em `/quiz`. Se aterrissar em `localhost`, a allowlist da §2 está errada |
| Cookie de sessão sobrevive ao domínio real | Recarregar `/perfil` depois de logar |
| Rota privada barra quem não tem sessão | `/quiz` numa aba anônima → redireciona para `/entrar` |
| A RLS está valendo lá também | O resultado mostra a submissão de quem está logado, e só |
| Recuperação de senha fecha o ciclo | Pedir link → abrir → `/nova-senha` → entrar com a senha nova |

## 5. O que a execução ensinou

**Os default privileges da nuvem são mais generosos que os do Postgres local.** As
migrations 001 a 003 só concediam privilégio, nunca revogavam, na suposição de que o não
concedido não existe — verdade no container do `supabase start`, falsa no projeto da
nuvem, que entregava a `anon` e a `service_role` os verbos de escrita em toda tabela nova
de `public`. Logo depois do `db push`, `DELETE` como `anon` respondia 401 no local e
**204** lá. Nada vazou, porque a RLS estava ligada e sem política permissiva, mas
produção tinha uma barreira onde o local tem duas. A migration `004` revoga antes de
conceder e fecha isso — inclusive para as próximas tabelas, via `alter default
privileges`.

A lição que sobrevive ao caso: **uma suíte verde contra o banco local não diz nada sobre
os privilégios da nuvem.** Os 19 testes de e2e passaram o tempo todo com esse buraco
aberto. Depois de todo `db push`, rode a linha de `anon` da tabela da §4.

## 6. Pendências que este passo não resolve

Das três pendências que esta seção listava, duas caíram em 9 de setembro de 2026 e ficam
registradas pelo que as derrubou:

- ~~Renovação de token no middleware sem exercício.~~ Ganhou teste: o e2e vence o token
  e confere que o `access_token` do cookie rotacionou na navegação (`status.md` §4).
- ~~O limite de `email_sent = 2` por hora como bloqueador de release.~~ Com a confirmação
  de e-mail desligada, o cadastro deixou de mandar e-mail, e o limite saiu do caminho de
  todo mundo. O §7 continua pronto se a recuperação de senha passar a esbarrar nele.

A que continua de pé:

- **A recuperação de senha em produção não foi exercitada de ponta a ponta.** O cadastro
  foi, e os dois caminhos passam pelo mesmo callback e pela mesma allowlist; mas é o único
  caminho do produto que ainda manda e-mail, e por isso o único verificado só no local,
  pelo Mailpit. Não depende mais do §7: basta pedir o link com um endereço real, o que
  gasta 1 dos 2 e-mails da hora. É o item 6 do [backlog.md](./backlog.md).

## 7. SMTP próprio — opcional desde que a confirmação saiu

**Este passo deixou de ser bloqueador em 9 de setembro de 2026**, e vale entender por
quê antes de segui-lo.

Ele era bloqueador enquanto a confirmação de e-mail fosse obrigatória: com o serviço
embutido do Supabase entregando 2 mensagens por hora no projeto inteiro, o teto de
entrega **era** o teto de cadastro do produto, e a terceira pessoa da mesma hora via
"Confira seu e-mail" sem receber nada. A saída escolhida foi desligar a confirmação
(`docs/status.md` §5), o que remove o e-mail do caminho de cadastro e, com ele, a
dependência inteira.

O que ainda manda e-mail é a **recuperação de senha**, e só ela. Continua limitada a 2
por hora, mas deixou de estar no caminho de todo mundo: só de quem esquece a senha. Se
isso incomodar — numa turma inteira usando o produto no mesmo dia, por exemplo —, o
runbook abaixo continua válido e pronto. Só não é mais pré-requisito para chamar a v1
de pronta.

### A decisão, já tomada: sem domínio próprio, é Brevo

Ficou decidido em 9 de setembro de 2026 não comprar domínio. O raciocínio fica abaixo
para não ser rediscutido, e para mudar de lado sozinho no dia em que um domínio existir.
A diferença entre os provedores é prática, não de gosto.

| | Sem domínio próprio (hoje: `sportify-cyan.vercel.app`) | Com domínio próprio |
| --- | --- | --- |
| **Brevo** | **Funciona.** Verifica um endereço único de remetente — um Gmail seu serve. 300 e-mails/dia no plano gratuito | Funciona, e melhora com DKIM no seu domínio |
| **Resend** | **Não serve.** Sem domínio verificado, só envia para o e-mail da própria conta. O segundo cadastro de outra pessoa não chega | Melhor opção: 3.000/mês, DNS simples |

A Vercel não dá domínio próprio no `.vercel.app` — ele é da Vercel, e nenhum provedor
deixa você assinar e-mail em nome dele. Então: **sem comprar domínio, é Brevo.** Um
domínio barato muda a recomendação para Resend e melhora a entregabilidade, porque a
mensagem passa a ser assinada pelo seu domínio em vez do domínio compartilhado do
provedor — o que importa para não cair no spam.

O `config.toml` já está preparado com o host do Brevo. Trocar para Resend é mudar
`host` para `smtp.resend.com` e `user` para `resend`.

**O que a decisão custa, e é honesto saber antes:** sem domínio próprio a mensagem sai
assinada pelo domínio compartilhado do Brevo, não pelo do Sportify. Isso é pior para
entregabilidade — a chance de cair em spam ou em "promoções" é real, e não é falha de
configuração. Três consequências:

- **Quem sofre com isso é a recuperação de senha**, não o cadastro: o cadastro não
  manda mais e-mail. A tela de `/recuperar-senha` diz que o link "já está a caminho" —
  e não distingue entregue de engolido, o que está registrado como dívida no `status.md`
  §6.
- **No teste do §7, spam conta como falha** — mas falha de *entregabilidade*, que se
  resolve com domínio, não com configuração. Se acontecer, o registro certo é anotar,
  não ficar mexendo no relay.
- **Numa apresentação, avise a turma** para conferir o spam. Custa uma frase e evita o
  cenário em que o produto parece quebrado por causa de um filtro.

O caminho de saída continua aberto e barato: um domínio qualquer, e a assinatura passa a
ser sua.

### Os passos

1. **Crie a conta e o remetente.** No Brevo: *Senders, Domains & Dedicated IPs* →
   *Senders* → adicione o endereço e confirme pelo link que chega nele. Sem essa
   confirmação o relay aceita a conexão e recusa a mensagem.
2. **Gere a credencial de SMTP** — no Brevo é *SMTP & API* → *SMTP*, e são dois valores:
   o login (o e-mail da conta) e a chave. **Não** é a senha do painel.
3. **Descomente o bloco** `[remotes.producao.auth.email.smtp]` no `config.toml`, preencha
   `admin_email` com o remetente verificado, e suba `email_sent` de 2 para 30.
4. **Exporte as credenciais no shell** e empurre. Elas ficam fora do repositório — o
   `config.toml` referencia `env(...)` de propósito:

   ```bash
   export SMTP_USER='o-login-do-relay'
   export SMTP_PASS='a-chave-gerada'
   npx supabase config push
   ```

5. **Confira pela API, não pelo painel** — a mesma regra da §4:

   ```bash
   curl -s "https://fwveqgtatklrgfaeamfx.supabase.co/auth/v1/settings" -H "apikey: $ANON"
   ```

   `external_email` continua `true` e `mailer_autoconfirm` continua `false`. O painel
   não diz se o relay aceita a mensagem; só o envio real diz.

### A verificação, se você fizer este passo

Cota configurada não é entrega; o que prova é mandar de verdade. Depois do `config push`,
peça recuperação de senha em `/recuperar-senha` com um endereço real: o e-mail tem que
chegar (se cair no spam, conte como falha de entregabilidade — ver a nota sobre domínio
acima), o link tem que abrir `/nova-senha` com sessão, e a senha antiga tem que passar a
ser recusada. Depois repita três vezes na mesma hora, que é o teste do próprio limite:
com o serviço embutido, a terceira falharia em silêncio.

A recuperação **já** é exercitada de ponta a ponta pelo E2E contra o Mailpit local
(`e2e/cadastro.spec.ts`). O que este roteiro acrescenta é a prova de que ela funciona com
entrega de verdade — o que o E2E, por desenho, nunca cobre.

### O que continua sem cobertura depois disto

Cota maior move o teto; não elimina falha de entrega. Nada no produto avisa se o relay
começar a recusar, e a tela não distingue "aceito", "recusado por limite" e "falhou" —
está registrado na §6 do `status.md`. E o cadastro segue sem CAPTCHA: um laço de
requisições esgota qualquer cota, própria ou embutida, e transforma o formulário em
disparador de mensagem para endereço alheio.

## 8. A jornada autenticada na nuvem — percorrida em 9 de setembro de 2026

**Feita.** Os seis passos abaixo foram percorridos contra o domínio, com uma conta de
verdade, e as doze afirmações que saíram dali estão no [status.md §4](./status.md). O
roteiro fica aqui porque continua sendo o que se repete depois de qualquer deploy que
mexa em schema, privilégio ou config de auth — é ali que a divergência de ambiente
aparece, e ela não aparece na suíte local.

Esta seção é independente do §7. Ela morava lá dentro enquanto o cadastro dependia de
e-mail; com a confirmação desligada, deixou de depender, e ficar sob um título marcado
como "opcional" a tornava fácil de pular.

**Por que ela existe.** O E2E nunca roda contra a nuvem — é a escolha certa, porque
testar contra produção suja o banco e depende de rede. O preço é que divergência de
ambiente fica invisível: foi exatamente assim que o problema dos grants atravessou a
suíte inteira e só apareceu no `db push`. O check do `status.md` §4 cobriu o que dá para
conferir sem sessão (RLS, políticas, triggers, privilégios, guardas de rota). O que
nenhum deles cobre é o produto funcionando **com uma conta de verdade**, e é isso aqui.

**Custa um minuto e cria uma conta.** Use um endereço seu; a conta pode ficar ou ser
apagada depois pelo painel de Authentication.

1. Cadastro real em `https://sportify-cyan.vercel.app/cadastro`. Tem que cair direto em
   `/quiz`, **sem passo de e-mail** — é o que prova que o `config push` da confirmação
   valeu na nuvem, e não só no `/auth/v1/settings`.
2. Responda o quiz e veja `/resultado`. Avalie com 👍 e confirme que a tela diz "Anotado"
   ao recarregar.
3. Vá em `/perfil`: a tentativa aparece no histórico, com a avaliação ao lado. Abra-a e
   confira que o pódio é o mesmo. O link se chama "Ver o resultado completo" e leva a
   `/resultado`, não ao permalink — a tentativa atual aponta de propósito para a URL que
   continua sendo "o meu resultado" depois do próximo quiz. O permalink aparece no
   passo 5, quando esta tentativa deixar de ser a atual.
4. Edite o perfil em `/perfil/editar` — mude nome e cidade, salve, e confira que o
   cabeçalho passa a mostrar o nome novo. É o caminho que exercita a migration `005`
   com uma sessão de verdade: se o grant por coluna estivesse errado lá, é aqui que
   apareceria.
5. Refaça o quiz e confirme que a tentativa anterior continua no histórico, com o
   feedback que ela já tinha. É a prova da imutabilidade em produção. Agora ela tem
   permalink: "Ver esta tentativa" abre `/resultado/<uuid>`, que precisa se anunciar
   como antiga e mostrar o pódio de então, não o de agora.
6. Saia, e confirme que `/perfil` volta a responder redirect para `/entrar`.

O que a jornada **não** cobre: recuperação de senha, o único caminho que ainda manda
e-mail. Ela continua verificada só no local, pelo Mailpit.

Na execução de 9 de setembro de 2026 os seis passos foram dirigidos por um script
Playwright de uma vez só, contra o domínio — mais rápido que clicar e com asserção em
cada passo. Ele não entrou no repositório de propósito: `npm run e2e` roda contra o
Supabase local e só, e um teste versionado que fala com produção convidaria alguém a
pô-lo no CI.
