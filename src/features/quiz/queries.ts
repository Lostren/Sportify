import { SPORTS } from '@/features/sports/catalog'
import { createClient } from '@/lib/supabase/server'

import type { Ranking } from './domain/match'
import type { QuizProfile } from './domain/profile'
import { reidratar } from './domain/submissao'
import {
  esquemaDeFeedback,
  esquemaDoPerfilGravado,
  esquemaDosResultadosGravados,
  type Feedback,
} from './schemas'

export type Submissao = {
  id: string
  criadaEm: string
  algoVersion: string
  perfil: QuizProfile
  ranking: Ranking
  feedback: Feedback | null
}

/**
 * A submissão mais recente de quem está logado, ou `null`.
 *
 * O `eq('user_id', …)` é redundante com a política de RLS e está aqui de propósito —
 * regra 3 do rebuild-plan: RLS é a última linha, não a única.
 *
 * O que volta do banco é `Json`, não a forma que a tela espera, então passa por Zod
 * antes de virar objeto de domínio. Linha que não valida vira `null` e o usuário é
 * mandado refazer o quiz: uma submissão gravada por uma versão anterior do modelo não
 * pode derrubar a página inteira com um `undefined` no meio do cálculo de uma barra.
 */
export async function ultimaSubmissao(): Promise<Submissao | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('quiz_submissions')
    .select('id, created_at, algo_version, axis_profile, results, feedback')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[quiz] falha ao ler a última submissão', { message: error.message })
    return null
  }

  if (!data) return null

  const perfil = esquemaDoPerfilGravado.safeParse(data.axis_profile)
  const resultados = esquemaDosResultadosGravados.safeParse(data.results)

  if (!perfil.success || !resultados.success) {
    console.error('[quiz] submissão em formato inesperado', { id: data.id })
    return null
  }

  const feedback = esquemaDeFeedback.safeParse(data.feedback)

  return {
    id: data.id,
    criadaEm: data.created_at,
    algoVersion: data.algo_version,
    perfil: perfil.data,
    ranking: reidratar(resultados.data, SPORTS),
    feedback: feedback.success ? feedback.data : null,
  }
}
