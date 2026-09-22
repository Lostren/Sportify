-- Migration 013 — o esporte ativo da conta (issue #64, critérios 21 a 23; D12, D15, D16 do
-- plano de UX).
--
-- O esporte ativo é o esporte em que a pessoa está agora: é por ele que a home, quando
-- existir, vai abrir locais e grupos. Pertence à conta, e só muda por dois caminhos:
--
--   - a escolha explícita da pessoa, que vai ser o controle da home;
--   - um resultado novo, que o devolve ao 1º lugar desse resultado — mesmo que a pessoa
--     tivesse escolhido outro antes.
--
-- Filtros de outras telas, como o de esporte da comunidade, nunca o alteram (D15). Por isso
-- nenhuma action escreve esta coluna ao filtrar: o banco só a vê mudar pelo trigger abaixo
-- ou por um update explícito nela.

alter table public.profiles
  add column active_sport_slug text
    references public.sports (slug) on delete set null;

comment on column public.profiles.active_sport_slug is
  'O esporte ativo da conta. Volta ao 1º lugar a cada resultado novo (trigger em '
  'quiz_submissions); a pessoa pode trocá-lo por qualquer esporte do catálogo. Nulo enquanto '
  'a conta não tem resultado nem escolha.';

-- A chave estrangeira é o que recusa esporte fora do catálogo (critério 23): um slug que não
-- está em `sports` falha com 23503, e o valor anterior fica.
--
-- O grant chega antes da tela, ao contrário do que a 005 deixou escrito para o perfil. A
-- exceção é deliberada: a #64 define que a escolha pode ser gravada desde já, e o controle
-- que a faz vem com o redesenho da home. O que o update alcança é pouco — a própria linha,
-- pela política "profiles: edito o meu", e só slugs do catálogo, pela chave estrangeira.
grant update (active_sport_slug) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Resultado novo, esporte ativo novo
-- ---------------------------------------------------------------------------

-- Security definer, como `handle_new_user`: a regra "resultado novo reseta o esporte ativo"
-- é do banco, e não pode depender do grant de coluna de quem insere. O alcance continua sendo
-- só a linha de quem gravou o resultado: a política "submissions: gravo as minhas" já
-- conferiu `user_id = auth.uid()` antes de a linha existir.
--
-- Tolerante como `handle_new_user`, e pela mesma razão: uma exceção aqui aborta o insert do
-- resultado, e a pessoa perderia o quiz por causa de um dado derivado. Slug que não estiver
-- em `sports` (catálogo e banco fora de sincronia) ou `results` sem nenhum esporte viram
-- `null`, não erro.
create function public.reset_active_sport_on_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set active_sport_slug = (
       select slug
         from public.sports
        where slug = new.results -> 'matches' -> 0 ->> 'slug'
     )
   where id = new.user_id;

  return new;
end;
$$;

create trigger quiz_submissions_reset_active_sport
  after insert on public.quiz_submissions
  for each row
  execute function public.reset_active_sport_on_submission();

-- ---------------------------------------------------------------------------
-- Contas que já têm resultado
-- ---------------------------------------------------------------------------

-- "Sem escolha gravada, o esporte ativo é o 1º lugar do resultado mais recente" (critério
-- 21). Para as contas de antes desta migration, é o que o trigger teria gravado no último
-- envio delas.
update public.profiles as perfil
   set active_sport_slug = ultimo.slug
  from (
    select distinct on (submissao.user_id)
           submissao.user_id,
           esporte.slug
      from public.quiz_submissions as submissao
      left join public.sports as esporte
        on esporte.slug = submissao.results -> 'matches' -> 0 ->> 'slug'
     order by submissao.user_id, submissao.created_at desc
  ) as ultimo
 where perfil.id = ultimo.user_id;
