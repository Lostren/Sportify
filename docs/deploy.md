# Deploy — Supabase na nuvem e Vercel

Este é o runbook do primeiro item da Fase 5. Ele vem **antes** do E2E e do polimento de
propósito: plumbing de deploy é risco de integração externa, não acabamento. Variável de
ambiente faltando, callback de auth, allowlist de redirect, confirmação de e-mail e
cookie em domínio real são coisas que só falham lá — e falhar lá enquanto o projeto ainda
é barato de mexer custa menos do que descobrir tudo junto na véspera da entrega.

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

Guarde a senha do banco que o painel pede na criação. Ela não é recuperável, só
redefinível.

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
```

Depois:

```bash
npx supabase config push    # confira o diff que ele imprime antes de confirmar
```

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

## 4. Smoke test no preview

Não é o E2E — é o mínimo para provar que o ambiente está de pé. O E2E automatizado é a
etapa seguinte da Fase 5, e vai cobrir isto sozinho.

| Checar | Como |
| --- | --- |
| A landing responde e as páginas de esporte saíram do build | Abrir `/` e `/esporte/surf` sem sessão |
| Cadastro manda o e-mail de verdade | Criar conta → deve aparecer "confira seu e-mail", **não** ir direto para `/quiz` |
| O link do e-mail volta para o domínio certo | Abrir o link → `/auth/callback` → sessão em `/quiz`. Se aterrissar em `localhost`, a allowlist da §2 está errada |
| Cookie de sessão sobrevive ao domínio real | Recarregar `/perfil` depois de logar |
| Rota privada barra quem não tem sessão | `/quiz` numa aba anônima → redireciona para `/entrar` |
| A RLS está valendo lá também | O resultado mostra a submissão de quem está logado, e só |
| Recuperação de senha fecha o ciclo | Pedir link → abrir → `/nova-senha` → entrar com a senha nova |

## 5. Pendências que este passo não resolve

- Renovação de token no middleware continua sem exercício: exige uma sessão passando de
  `jwt_expiry = 3600`.
- O rate limit de e-mail em `[auth.rate_limit]` é `email_sent = 2` por hora. Em produção,
  com o SMTP padrão do Supabase, isso trava teste manual repetido de cadastro.
