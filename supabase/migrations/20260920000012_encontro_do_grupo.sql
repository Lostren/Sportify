-- Migration 012 — como o grupo se encontra: descrição, contato e horário
-- Ver docs/data-model.md §5 (v3) e §9 (ordem).
--
-- A 010 criou o grupo e a 011 deu nome e foto a quem está nele. Faltava o que vem
-- depois de entrar: **não havia como combinar nada.** Dava para descobrir um grupo,
-- entrar e ver uma lista de nomes — e acabava aí. O sintoma apareceu na tela de criar
-- grupo, cuja dica pedia "diga quando e onde vocês treinam" no campo de **nome**: o
-- nome estava fazendo o trabalho de três colunas que não existiam.
--
-- **Chat continua sendo v4** (§6), e por decisão de produto, não por falta de tempo: a
-- conversa de um grupo informal da Grande Vitória já acontece no WhatsApp, e a pesquisa
-- que embasou o grupo aberto achou exatamente isso (S3, Calistenia Beach — grupo sem
-- relação institucionalizada). O Sportify ganha mais sendo a camada de descoberta que
-- leva até lá do que competindo com a conversa. `contact_url` é essa ponte, e é também
-- o que mantém o produto do lado certo do escopo negativo do brief §5 ("não é rede
-- social"): ele manda a pessoa para fora, em vez de construir o feed aqui dentro.

alter table public.groups
  add column description  text check (char_length(description) <= 600),
  add column contact_url  text,
  add column meets_days   smallint[],
  add column meets_time   time;

comment on column public.groups.description is
  'Como é o treino e como participar, em texto livre. Null = o grupo ainda não disse.';
comment on column public.groups.meets_days is
  'Dias da semana em ISO-8601: 1 = segunda … 7 = domingo. Um horário só para todos eles.';
comment on column public.groups.meets_time is
  'Hora do encontro, sem fuso de propósito — ver a constraint abaixo.';

-- ── O horário é hora de relógio, não instante ────────────────────────────────────
-- `time` e não `timestamptz`: "sábado 7h" é um compromisso semanal que se repete, e não
-- um ponto na linha do tempo. Guardá-lo com fuso obrigaria a escolher uma data para
-- ancorá-lo e faria o horário andar sozinho no horário de verão. O fuso é implícito e
-- único — o produto inteiro é Grande Vitória (America/Sao_Paulo), e o dia em que deixar
-- de ser, esta coluna é que precisa mudar, o que é melhor do que descobrir tarde.

-- ── Os dias ──────────────────────────────────────────────────────────────────────
-- Array e não tabela: "terça e quinta 6h" é o caso comum, e uma `group_meetings` custaria
-- um join em toda listagem por uma flexibilidade que ainda não foi pedida.
--
-- **O que isto não cobre, e é bom saber antes:** horário diferente por dia ("terça 6h,
-- sábado 8h"). O caminho de volta é uma tabela, e ele **não** é aditivo — migraria dado
-- existente. Se aparecer grupo assim, é sinal de que a tabela era a escolha certa.
--
-- A regra vive numa função porque o Postgres recusa subconsulta dentro de `check`
-- (0A000), e conferir repetição exige um `distinct` sobre `unnest`. `immutable` não é
-- decoração: é o que permite usá-la em constraint, e é verdade — a resposta depende só
-- do argumento.
create function public.dias_de_encontro_validos(dias smallint[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select dias is null or (
    array_length(dias, 1) between 1 and 7
    and dias <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
    -- Sem repetição: "terça e terça" não é um horário, é um erro de digitação que
    -- sairia na tela como "Terças e terças".
    and array_length(dias, 1) = (select count(distinct dia) from unnest(dias) as dia)
  );
$$;

comment on function public.dias_de_encontro_validos is
  'Os dias de `groups.meets_days` estão em 1..7, sem repetir? Existe para a constraint abaixo.';

alter table public.groups
  add constraint groups_meets_days_valido check (public.dias_de_encontro_validos(meets_days));

-- Os dois andam juntos ou nenhum: dia sem hora não diz quando aparecer, e hora sem dia
-- não diz quando. Meio horário é pior que nenhum, porque parece informação.
alter table public.groups
  add constraint groups_encontro_completo check (
    (meets_days is null) = (meets_time is null)
  );

-- ── O link de contato ────────────────────────────────────────────────────────────
-- ⚠️ `sportify-cyan.vercel.app` é público e **o grupo é aberto** (decisão A, §8):
-- qualquer conta cria um grupo e vira admin dele por trigger. URL livre aqui seria um
-- campo de phishing hospedado por nós, alcançável por qualquer pessoa com um e-mail.
--
-- Por isso a allowlist, e por isso ela é restritiva: só os dois lugares onde os grupos
-- da região realmente conversam. Acrescentar um domínio é uma migration de uma linha —
-- o inverso, descobrir que aceitamos qualquer coisa, não tem conserto barato.
--
-- É a última linha, não a única: a Server Action valida com Zod e normaliza esquema e
-- host antes de chegar aqui. O caminho segue sensível a maiúsculas de propósito — o
-- código de convite de `chat.whatsapp.com` é.
alter table public.groups
  add constraint groups_contact_url_permitida check (
    contact_url is null or contact_url ~ '^https://(wa\.me|chat\.whatsapp\.com|api\.whatsapp\.com|instagram\.com|www\.instagram\.com)/[^\s]+$'
  );

-- ── O grant cresce junto com a tela que preenche as colunas ──────────────────────
-- Como a 009 deixou escrito: o `update` é por coluna, e a lista é a definição completa
-- do que a edição alcança. `created_by` e `created_at` seguem fora — são autoria e data,
-- não conteúdo editável.
grant update (description, contact_url, meets_days, meets_time)
  on public.groups to authenticated;
