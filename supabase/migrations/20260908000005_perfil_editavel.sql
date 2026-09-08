-- Estreita o `update` de `profiles` às colunas que a tela de edição realmente mexe.
--
-- A migration 004 concedeu `update` na tabela inteira, o que era o mínimo enquanto não
-- existia tela para editar perfil. Agora existe (`/perfil/editar`), e a diferença passa
-- a importar: com o grant de tabela, um token de sessão válido reescreve qualquer
-- coluna de `profiles` pelo PostgREST — inclusive `created_at`, que a página do perfil
-- exibe como "por aqui desde", e `avatar_path`, que aponta para o storage.
--
-- É a mesma granularidade que a 003 usa em `quiz_submissions.feedback`, pela mesma
-- razão: o Postgres recusa por falta de privilégio antes de avaliar qualquer política,
-- então a coluna fora da lista não depende de a RLS estar escrita certa.
--
-- `updated_at` fica de fora porque quem a escreve é o trigger `profiles_set_updated_at`
-- (migration 002), que roda depois e sobrescreve o que viesse do cliente. Concedê-la
-- daria a impressão errada de que o cliente escolhe esse valor.
--
-- `neighborhood` e `avatar_path` também ficam de fora: as colunas existem no schema mas
-- não estão no escopo da v1 (rebuild-plan §8), e não há tela que as preencha. Quando
-- houver, o grant cresce junto com ela — nesta ordem, e não antes.

revoke update on public.profiles from authenticated;

grant update (display_name, birth_year, city_id) on public.profiles to authenticated;
