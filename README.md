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

Next.js (App Router) · TypeScript strict · Tailwind CSS · Vitest · Supabase (a partir da Fase 2)

## Rodando

```bash
npm install
npm run dev        # http://localhost:3000
```

Ainda não é preciso configurar variáveis de ambiente: o núcleo do produto — catálogo de
esportes e cálculo do match — é conteúdo versionado e código puro, sem banco.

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

## Como o produto está organizado

```
src/
├── app/                       # rotas do App Router — fininhas, só compõem
├── features/
│   ├── quiz/domain/           # TypeScript PURO: perguntas, perfil, match
│   └── sports/
│       ├── domain/            # eixos e o tipo Sport
│       └── catalog/           # os 20 esportes, um arquivo por esporte
└── app/globals.css            # tokens do design system
```

Fora de `src/` fica `e2e/`, a suíte de ponta a ponta: ela sobe o build de produção,
recria o banco e exercita cadastro, quiz, resultado e histórico num navegador de
verdade — inclusive o link de confirmação, que sai do Mailpit.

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
