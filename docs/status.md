# Sportify — Onde Paramos

Registro corrente da reconstrução. O [product-brief.md](./product-brief.md) define o
*porquê*, o [rebuild-plan.md](./rebuild-plan.md) o *como* e o
[data-model.md](./data-model.md) o *o quê*. Este diz **até onde chegamos**.

Atualizado em 4 de agosto de 2026.

---

## 1. Status por fase

| Fase | Escopo | Status |
| --- | --- | --- |
| 0 — Fundação | Next.js, TS strict, Tailwind, ESLint/Prettier, Vitest, CI | Concluída, menos Playwright |
| 1 — Domínio do quiz | Eixos, perguntas, catálogo, match, invariantes | Concluída |
| 2 — Auth | Banco, clients, middleware, telas de entrada | **Em andamento** — banco e middleware prontos, telas pendentes |
| 3 — Quiz e resultado | Telas, persistência, feedback | Não iniciada |
| 4 — Detalhe e perfil | Página do esporte, histórico | Não iniciada |
| 5 — Polimento | A11y, responsivo, metadados, deploy | Não iniciada |

## 2. O que existe hoje

**Domínio (Fase 1).** `src/features/quiz/domain/` — eixos, 10 perguntas, derivação do
vetor do usuário e função de match, tudo TypeScript puro. `src/features/sports/catalog/`
— os 20 esportes, um arquivo por esporte. **28 testes** cobrem as invariantes que existem
por causa de um bug real: alcançabilidade, ausência de clones e de perguntas duplicadas.

A fronteira do domínio é imposta por lint (`no-restricted-imports` em
`eslint.config.mjs`), não por disciplina.

**Banco (Fase 2).** Supabase local via Docker, duas migrations aplicadas:

| Migration | Conteúdo |
| --- | --- |
| `20260804000001_extensions_and_cities.sql` | PostGIS, `cities` com RLS de leitura pública, seed das 4 cidades da Grande Vitória |
| `20260804000002_profiles.sql` | `profiles`, trigger `handle_new_user`, trigger de `updated_at`, RLS do próprio perfil |

Tipos gerados do schema real em `src/lib/database.types.ts` — arquivo gerado, ignorado
pelo ESLint e pelo Prettier, nunca editado à mão.

**Acesso ao banco (Fase 2).** `src/lib/supabase/`:

| Arquivo | Papel |
| --- | --- |
| `env.ts` | Valida as duas variáveis na carga do módulo |
| `client.ts` | Client Components |
| `server.ts` | Server Components, Actions e Route Handlers — função por request, nunca singleton |
| `middleware.ts` | Renova a sessão e barra rota privada antes do render |

Mais `src/middleware.ts`, que é a entrada do Next e define o `matcher`.

Rotas privadas: `/quiz`, `/resultado`, `/perfil`. `/esporte/[slug]` fica pública de
propósito — é a superfície de busca do produto.

## 3. Como rodar localmente

Requer Docker Desktop no ar.

```bash
npm install
cp .env.example .env.local     # e preencha com o que o passo seguinte imprimir
npm run db:start               # sobe o Supabase local (primeira vez baixa ~2 GB)
npm run dev
```

| Script | O que faz |
| --- | --- |
| `npm run db:start` / `db:stop` | Sobe e derruba o Supabase local |
| `npm run db:reset` | Recria o banco do zero e reaplica as migrations |
| `npm run db:types` | Regenera `src/lib/database.types.ts` a partir do schema |
| `npm run verify` | typecheck + lint + format + testes — o que o CI roda |

O painel local fica em `http://127.0.0.1:54323` e os e-mails enviados caem no Mailpit,
em `http://127.0.0.1:54324`. Nenhum e-mail sai da máquina em desenvolvimento.

**Ainda não existe projeto na nuvem.** Ele entra na Fase 5, aplicando exatamente estas
mesmas migrations versionadas. As chaves do Supabase local são fixas e iguais em
qualquer instalação, portanto não são segredo; as da nuvem serão.

## 4. O que foi verificado, e como

Distinguir isto de "compila" importa: o protótipo também compilava.

| Afirmação | Como foi checada |
| --- | --- |
| As migrations aplicam do zero, em sequência | `db:reset` recria o banco e reaplica as duas |
| RLS está ligado em `cities` e `profiles` | `pg_tables.rowsecurity` |
| O seed tem as 4 cidades | Consulta direta |
| Cadastro válido gera o perfil certo | Signup pela API de auth → perfil `Ana Souza / 1998 / Vitória` |
| Metadado inválido **não derruba o cadastro** | Signup com nome de 1 caractere, ano 1850 e `city_id` não-uuid → perfil `Atleta / null / null`, conta criada |
| Rota privada barra antes do render | Dev server: `/quiz`, `/resultado` e `/perfil/editar` respondem 307 para `/entrar?proximo=…` |
| Rota pública não é barrada | `/esporte/surf` não redireciona |

O quinto item é o que mais importa no trigger. Qualquer exceção dentro dele aborta o
`insert` em `auth.users` e derruba o cadastro inteiro — por isso a função saneia os
metadados em vez de confiar neles.

## 5. Próximo passo

Fechar a Fase 2 pela interface:

1. `(auth)/cadastro` e `(auth)/entrar` como `<form>` de verdade, com Server Action e
   validação Zod na entrada — nome, e-mail, senha, ano de nascimento e cidade, só isso.
2. `auth/callback/route.ts`, que troca o código do e-mail de confirmação pela sessão.
3. Honrar o parâmetro `proximo` no login, validando que começa com `/` e não com `//`.
4. Os primitivos de UI que as telas exigem: `Button`, `Field`, e o estado de erro que no
   protótipo era `console.error`.

## 6. Pendências registradas

Nada aqui bloqueia a Fase 2; são dívidas conhecidas, anotadas para não virarem surpresa.

| Pendência | Origem |
| --- | --- |
| Caminho autenticado do middleware não testado — redirect de `/entrar` para quem já tem sessão, e renovação do token | Depende de uma tela de login para produzir sessão real; forjar o cookie testaria a forja, não o app |
| Playwright não instalado, apesar de previsto na Fase 0 | O E2E de cadastro → quiz → resultado é o que fecha o item acima |
| `profile.ts` é o único módulo do domínio sem teste | Ficou de fora na Fase 1 |
| `tsconfig.tsbuildinfo` está versionado e suja todo commit | Artefato de build; o normal é ir para o `.gitignore` |
| O diagrama do `rebuild-plan.md` põe `middleware.ts` na raiz | O Next exige que ele seja irmão de `app/`; está em `src/middleware.ts` |
| Migration `004` (`sports` + seed do catálogo) traz um teste de CI comparando a tabela com `SPORTS.map(s => s.slug)` | Previsto no `data-model.md` §2, ainda não escrito |
