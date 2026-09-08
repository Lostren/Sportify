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
enable_confirmations = true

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
| A confirmação de e-mail está exigida | `GET /auth/v1/settings` → `mailer_autoconfirm: false` |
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

- Renovação de token no middleware continua sem exercício: exige uma sessão passando de
  `jwt_expiry = 3600`.
- O rate limit de e-mail é `email_sent = 2` por hora, herdado do serviço embutido do
  Supabase, que é feito para teste e tem limite próprio. Subir o número no config não
  compra capacidade que não existe: o caminho é SMTP próprio.
- A recuperação de senha em produção não foi exercitada de ponta a ponta — o cadastro
  foi, e os dois caminhos passam pelo mesmo callback e pela mesma allowlist.
