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
são dois caminhos diferentes, com gatilhos, custos e riscos diferentes — e a primeira
decisão de qualquer incidente é saber em qual você está.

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

### A pergunta que decide

> Os dados que eu quero de volta ainda estão no banco?

Se **sim** — o problema é schema, privilégio, política ou trigger —, vá para a §4:
migration de correção. Se **não** — linhas sumiram ou foram reescritas —, vá para a §5,
e leia-a inteira antes de digitar o primeiro comando.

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
que a **próxima** tabela vai nascer concedendo. Se ela não voltar, o banco restaurado
parece correto hoje e recria o bug da `004` na próxima migration que criar tabela.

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
Ele inclui — ver a pergunta 1 abaixo. Isso tira o risco que estava atribuído ao item #4
do backlog: dá para voltar de uma exclusão em massa, desde que exista dump.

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
cidade de todo mundo. O `--role-only` pode trazer hash de senha de role. E se a pergunta
em aberto nº 1 se resolver por "sim", o dump traz também os hashes de senha e os tokens
de recuperação de `auth.users`. Trate os três como credencial, não como backup: fora do
repositório, fora de anexo de mensagem, e apagados assim que o incidente fechar.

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
npx supabase db dump -f "$COFRE/dump-$DATA-dados.sql"   --data-only    # linhas de public
npx supabase db dump -f "$COFRE/dump-$DATA-papeis.sql"  --role-only    # roles e privilégios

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

Só quando dados sumiram e a §4 não os traz de volta. Leia a seção inteira antes do
primeiro comando: cada subseção aqui é uma armadilha que o `restore` não avisa.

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
não ter.

> **Preço a saber antes:** o projeto novo tem URL e chaves novas, e as sessões ativas
> morrem — todo mundo precisa entrar de novo. E, se a pergunta em aberto nº 1 se
> resolver por "não", as contas não vão junto. Nesse caso, a restauração recupera
> `cities` e nada mais, e o caminho para as contas passa a ser o backup automático do
> painel (§8), não este documento.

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

Sobre os papéis: restaurar `--role-only` num projeto Supabase novo vai reclamar de
`42710 role already exists` nas roles que o projeto já traz. Com `ON_ERROR_STOP=1` isso
**aborta**, e é o comportamento certo — leia o erro e decida, em vez de deixar passar.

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
isso a §6.4 ganhou o item 4: **conferir que não sobrou órfão** é verificação obrigatória
depois de toda carga, não zelo extra.

### 5.5. Recrie o que o dump deixou para trás

A §2 lista quatro objetos. Depois da carga, recrie o que faltar copiando os comandos das
migrations que os criaram — elas são a fonte, e estão versionadas:

| O que | De onde copiar | Situação |
| --- | --- | --- |
| Trigger `on_auth_user_created` em `auth.users` | `20260804000002_profiles.sql` | **Obrigatório.** Medido em 12/09/2026: não está no dump de schema |
| `alter default privileges` do schema | final de `20260908000004_grants_explicitos.sql` | Confira no retrato (§6.3, seção 6) antes de decidir — o dump de schema traz seis `ALTER DEFAULT PRIVILEGES`, mas quais deles é o que o retrato diz |
| Extensão `postgis` em `extensions` | `20260804000001_extensions_and_cities.sql` | Confira no retrato (seção 1) |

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
de um projeto na nuvem e não correu.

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
dump de dados cobre `auth`, `public`, `storage` e `supabase_functions`; o trigger
`on_auth_user_created` não está no dump de schema; e a carga roda com
`session_replication_role = replica`.

**O que o ensaio corrigiu neste documento** — que é a parte que justifica tê-lo feito:

- a §5.4 mandava desligar o trigger à mão, o que é **desnecessário**;
- a §5.4 previa uma carga que falharia com `23503`, e ela **não falha** — aceita órfão em
  silêncio, que é pior. Daí o item 3 novo da §6.4;
- a §5.5 listava recriar o trigger como conferência; ele é **sempre** necessário;
- a §2.5 tratava a recuperação de contas como incerta. Ela não é.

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

   Esta é a variante "esvaziar o alvo" da §5, e o ensaio a exercita de propósito: em
   produção a recomendação é o projeto novo, mas quem tiver de usar esta aqui merece que
   ela já tenha sido percorrida uma vez. Note que `drop schema public cascade` **não**
   toca `auth` — então esta passagem não reexercita a carga de `auth.users`.
6. Apagar o projeto de ensaio, os dumps e os retratos.

O que fica registrado aqui quando ela correr: data, versão da CLI, ref do projeto de
ensaio, duração, a saída do `diff`, e **as correções que o próprio ensaio impuser a este
documento** — que são a parte mais valiosa. A §7.1 já mostrou o tamanho disso: quatro
afirmações caíram numa tarde, e duas delas eram procedimento que alguém teria seguido.

---

## 8. O que este plano não cobre

- **O backup automático do painel.** Ele existe e é diário, e é o caminho mais provável
  para qualquer coisa que envolva `auth.users`. Não está descrito aqui porque nunca foi
  exercitado. Quando for, vira seção própria — e possivelmente passa a ser o caminho
  principal, com a §5 virando a alternativa.
- **Point-in-time recovery.** O plano em uso não o oferece; a granularidade é a do último
  dump que alguém lembrou de tirar. É por isso que a §3 é regra, e não sugestão.
- **Storage.** Nenhum bucket existe ainda (`013` no plano do `data-model.md`). Quando
  existirem, arquivo não sai em `db dump`, e esta seção cresce.
- **Rollback do app junto com o do banco.** Reverter o deploy na Vercel e restaurar o
  banco são duas operações, e a ordem entre elas importa: schema velho com código novo
  quebra igual ao contrário.
