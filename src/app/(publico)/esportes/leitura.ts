import { reidratar } from '@/features/quiz/domain/submissao'
import { esquemaDoPerfilGravado, esquemaDosResultadosGravados } from '@/features/quiz/schemas'
import { SPORTS } from '@/features/sports/catalog'
import { createClient } from '@/lib/supabase/server'

import type { Leitura } from './lista'

/**
 * O que a lista de esportes precisa do banco: o resultado mais recente e o esporte ativo.
 *
 * Leitura própria, e não `ultimaSubmissao()`, por uma diferença que a tela precisa ver:
 * aquela devolve `null` tanto quando a pessoa não tem resultado quanto quando a leitura
 * falha. Aqui os dois casos têm telas diferentes — sem resultado a lista sai em ordem
 * alfabética e calada; com falha ela diz que o resultado não veio e oferece tentar de novo.
 * Também só pede as duas colunas que a ordem usa, sem as respostas nem a avaliação.
 *
 * O esporte ativo é lido junto, em paralelo, e a falha dele não derruba nada: a lista só sai
 * sem a marca "Seu esporte".
 *
 * Os `eq` por usuário são redundantes com a RLS, de propósito — regra 3 do rebuild-plan.
 */
export async function leituraDaLista(): Promise<Leitura> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { tipo: 'sem-resultado' }

  const [submissao, perfil] = await Promise.all([
    supabase
      .from('quiz_submissions')
      .select('axis_profile, results')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('profiles').select('active_sport_slug').eq('id', user.id).maybeSingle(),
  ])

  if (perfil.error) {
    console.error('[esportes] falha ao ler o esporte ativo', { message: perfil.error.message })
  }

  const ativo = perfil.data?.active_sport_slug ?? null

  if (submissao.error) {
    console.error('[esportes] falha ao ler o resultado', { message: submissao.error.message })
    return { tipo: 'erro', ativo }
  }

  if (!submissao.data) return { tipo: 'sem-resultado' }

  const perfilGravado = esquemaDoPerfilGravado.safeParse(submissao.data.axis_profile)
  const resultados = esquemaDosResultadosGravados.safeParse(submissao.data.results)

  // Um resultado gravado numa forma que esta versão não lê é, para a pessoa, um resultado que
  // não carregou: ela sabe que fez o quiz, e a lista alfabética calada diria que não.
  if (!perfilGravado.success || !resultados.success) {
    console.error('[esportes] resultado em formato inesperado')
    return { tipo: 'erro', ativo }
  }

  return {
    tipo: 'ranking',
    perfil: perfilGravado.data.axes,
    ranking: reidratar(resultados.data, SPORTS),
    ativo,
  }
}
