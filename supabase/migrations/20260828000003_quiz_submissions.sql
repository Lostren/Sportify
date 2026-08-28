-- Migration 003 — `quiz_submissions` e RLS
-- Ver docs/data-model.md §3 (v1) e §9 (ordem das migrations).
--
-- Uma linha por tentativa de quiz, nunca sobrescrita. O que este arquivo materializa:
--
--   - `answers` cru + `algo_version`: quando o modelo de eixos evoluir, dá para
--     recalcular todo mundo e comparar as versões. O protótipo guardava só o resultado
--     final, sem como auditar de onde ele tinha saído;
--   - `feedback` na própria submissão, porque é a métrica central do briefing — nasce
--     junto com a tabela em vez de virar dívida;
--   - imutabilidade de verdade: depois de gravada, a única coluna que ainda pode mudar
--     é `feedback`. Ver a seção RLS abaixo.

create table public.quiz_submissions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  answers       jsonb not null check (jsonb_typeof(answers) = 'array'),
  axis_profile  jsonb not null check (jsonb_typeof(axis_profile) = 'object'),
  results       jsonb not null check (jsonb_typeof(results) = 'object'),
  algo_version  text not null check (char_length(algo_version) between 1 and 40),
  feedback      text check (feedback in ('good', 'unsure', 'bad')),
  created_at    timestamptz not null default now()
);

comment on table public.quiz_submissions is
  'Histórico de tentativas do quiz. Imutável: só `feedback` muda depois do insert.';
comment on column public.quiz_submissions.answers is
  'Respostas cruas: array com o índice da opção escolhida, na ordem de QUIZ_QUESTIONS.';
comment on column public.quiz_submissions.axis_profile is
  'Vetor derivado: { axes: { social, intensity, learningCurve, outdoor, structure, '
  'sessionLength }, available: [requirement] }. Espelha QuizProfile do domínio.';
comment on column public.quiz_submissions.results is
  'Ranking completo: { matches: [{ slug, score, reasons }], excluded: [{ slug, missing }] }. '
  'Guarda o slug, não o esporte inteiro — o catálogo vive no repositório, não no banco.';
comment on column public.quiz_submissions.algo_version is
  'ALGO_VERSION de features/quiz/domain/match.ts, ex.: axes-1.0.';

-- O perfil abre no histórico mais recente do usuário (Fase 4); é o único acesso que
-- existe à tabela, e este índice é exatamente o formato dele.
create index quiz_submissions_user_recent_idx
  on public.quiz_submissions (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Imutabilidade
-- ---------------------------------------------------------------------------

-- `answers` cru só vale como registro de auditoria enquanto for confiável. Se a linha
-- pode ser reescrita, recalcular o modelo em cima dela deixa de provar qualquer coisa.
--
-- A comparação é feita sobre a linha inteira convertida em jsonb, menos `feedback`, e
-- não sobre uma lista de colunas: coluna nova entra coberta por padrão, sem depender de
-- alguém lembrar de acrescentá-la aqui.
create function public.enforce_submission_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if to_jsonb(new) - 'feedback' is distinct from to_jsonb(old) - 'feedback' then
    raise exception
      'quiz_submissions é histórico imutável: só feedback pode mudar depois do insert';
  end if;
  return new;
end;
$$;

create trigger quiz_submissions_immutable
  before update on public.quiz_submissions
  for each row
  execute function public.enforce_submission_immutability();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.quiz_submissions enable row level security;

-- O data-model prescrevia uma política única `for all`. Ela contradiz a própria frase
-- "histórico imutável" da seção que a define: `for all` cobre update e delete da linha
-- inteira. Aqui as políticas são escritas verbo a verbo, e o delete fica de fora — a
-- linha some por cascade quando a conta some, que é o único apagamento previsto.
create policy "submissions: leio as minhas"
  on public.quiz_submissions
  for select
  using ((select auth.uid()) = user_id);

create policy "submissions: gravo as minhas"
  on public.quiz_submissions
  for insert
  with check ((select auth.uid()) = user_id);

-- Existe só para o widget 👍/🤔/👎. O trigger acima é quem garante que um update
-- autorizado por esta política não vire reescrita do resultado.
create policy "submissions: avalio as minhas"
  on public.quiz_submissions
  for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- O GRANT acompanha as políticas verbo a verbo, e o de update é por coluna: o Postgres
-- recusa um update em `answers` ou `results` por falta de privilégio, antes mesmo de o
-- trigger rodar. Defesa em profundidade — o trigger continua valendo para quem escreve
-- com privilégio mais amplo (service_role, função security definer).
--
-- `anon` fica de fora: as três políticas comparam com auth.uid(), nulo sem sessão.
grant select, insert on public.quiz_submissions to authenticated;
grant update (feedback) on public.quiz_submissions to authenticated;
