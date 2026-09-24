# Sportify

Descubra o esporte que combina com você, onde praticá-lo perto de casa e quem já pratica ali — na Grande Vitória (ES).

> **Em reconstrução.** O protótipo em JavaScript vanilla está preservado na branch
> `prototype-v1` e na tag `v1-prototype`. Para rodá-lo: `git checkout v1-prototype`.
>
> Contexto e direção: [docs/product-brief.md](docs/product-brief.md) e
> [docs/rebuild-plan.md](docs/rebuild-plan.md). Onde a reconstrução está e o que falta:
> [docs/status.md](docs/status.md). O que fazer agora, em ordem:
> [docs/backlog.md](docs/backlog.md). Como subir na nuvem:
> [docs/deploy.md](docs/deploy.md), e como voltar de uma migration ruim:
> [docs/rollback.md](docs/rollback.md).

## Stack

Next.js (App Router) · TypeScript strict · Tailwind CSS · Vitest · Playwright · Supabase

## Rodando

Você vai precisar de **Node** (o CI usa a 22) e do **Docker no ar** — é o Docker que
sustenta o Supabase local. A CLI do Supabase vem como dependência de desenvolvimento, então
não há nada para instalar globalmente.

```bash
npm ci                                # respeita o package-lock; use no lugar de npm install
npm run db:start                      # sobe o Supabase local (Docker)
node scripts/escreve-env-local.mjs    # escreve o .env.local perguntando à CLI
npm run dev                           # http://localhost:3000
```

**As variáveis de ambiente são obrigatórias.** O app lê `NEXT_PUBLIC_SUPABASE_URL` e
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, e o `src/lib/supabase/env.ts` valida as duas na carga do
módulo — faltando qualquer uma, a aplicação não sobe, e diz qual. O passo do
`escreve-env-local.mjs` existe para você não copiar chave à mão: ele pergunta ao
`supabase status` e escreve o arquivo, que é a mesma coisa que o CI faz. O `.env.example`
documenta o formato, se você preferir preencher manualmente.

Para rodar só os testes de unidade, nada disso é necessário: `npm run verify` não lê
variável de ambiente nenhuma e não precisa de banco.

Para o e2e, além do Supabase local no ar, os navegadores do Playwright precisam estar
instalados uma vez:

```bash
npx playwright install chromium
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção |
| `npm test` | testes (Vitest) |
| `npm run test:watch` | testes em watch |
| `npm run e2e` | testes de ponta a ponta (Playwright) — exige o Supabase local no ar |
| `npm run e2e:ui` | os mesmos, no modo interativo |
| `npm run verify` | typecheck + lint + formatação + testes — o mesmo que o CI roda |
| `npm run db:start` | sobe o Supabase local (Docker) |
| `npm run db:stop` | derruba o Supabase local |
| `npm run db:reset` | recria o banco local do zero e reaplica as migrations |
| `npm run db:types` | regenera `src/lib/database.types.ts` a partir do schema local |

## Como o produto está organizado

```
src/
├── app/                       # rotas do App Router — fininhas, só compõem
├── features/
│   ├── auth/                  # cadastro, entrada, recuperação de senha, perfil
│   ├── buddy/                 # "chamar dupla" — mockup de frontend, sem banco
│   ├── cities/                # as 4 cidades da Grande Vitória
│   ├── community/             # grupos abertos (v3)
│   ├── locations/             # locais por CEP, mapa, CEP → ponto (v2)
│   ├── quiz/domain/           # TypeScript PURO: perguntas, perfil, match
│   └── sports/
│       ├── domain/            # eixos e o tipo Sport
│       └── catalog/           # os 20 esportes, um arquivo por esporte
└── app/globals.css            # tokens do design system
```

Fora de `src/` fica `e2e/`, a suíte de ponta a ponta: ela sobe o build de produção,
recria o banco, carrega os locais e exercita cadastro, quiz, resultado, perfil, locais e
comunidade num navegador de verdade — inclusive o link de recuperação de senha, que sai do
Mailpit. É o único e-mail que o produto ainda manda: a confirmação de cadastro foi
desligada em 9 de setembro de 2026 ([docs/status.md](docs/status.md) §5).

A regra que sustenta o resto: **`features/*/domain/` não importa React, Next nem
Supabase.** É TypeScript puro, testável em milissegundos, e há uma regra de ESLint que
falha o build se alguém cruzar essa fronteira.

## O motor de match

Cada esporte tem um vetor em 6 eixos (convívio, intensidade, curva de aprendizado,
ambiente, estrutura, duração). Cada pergunta posiciona a pessoa nesses mesmos eixos. O
match é a proximidade entre os dois vetores, e a porcentagem exibida é essa proximidade
de verdade — não um número decorativo.

Os testes em `match.test.ts` percorrem **todas as 59.049 combinações possíveis** de
respostas e falham se:

- algum esporte for inalcançável (o protótipo tornava ciclismo matematicamente impossível);
- algum esporte passar de 20% dos resultados;
- os 4 maiores somarem mais de 50% (no protótipo somavam 77,7%);
- algum esporte virar residual, abaixo de 0,2%;
- uma pergunta deixar de medir o que ela pergunta — quem responde "prefiro treinar
  sozinho" não pode receber esportes coletivos no top 3.

O catálogo tem testes próprios: sem vetores duplicados, sem slugs repetidos, conteúdo
editorial completo.

## Licença

MIT
