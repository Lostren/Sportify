import { SPORTS } from '@/features/sports/catalog'
import { createClient } from '@/lib/supabase/server'

import type { MatchResult, Ranking } from './domain/match'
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

/** Uma tentativa no histórico: só o pódio, que é o que a lista do perfil mostra. */
export type ItemDoHistorico = {
  id: string
  criadaEm: string
  podio: readonly MatchResult[]
  feedback: Feedback | null
}

/** As colunas que as duas leituras precisam, escritas uma vez só. */
const COLUNAS = 'id, created_at, algo_version, axis_profile, results, feedback'

const PODIO = 3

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
    .select(COLUNAS)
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

/**
 * O histórico, do mais recente para o mais antigo.
 *
 * É a leitura para a qual o índice `(user_id, created_at desc)` da migration 003 existe.
 *
 * Linha em formato inesperado é pulada, não derruba a lista: uma submissão gravada por
 * uma versão anterior do modelo não pode custar ao usuário o resto do histórico dele.
 */
export async function historicoDeSubmissoes(limite = 20): Promise<ItemDoHistorico[]> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return []

  const { data, error } = await supabase
    .from('quiz_submissions')
    .select(COLUNAS)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limite)

  if (error) {
    console.error('[quiz] falha ao ler o histórico', { message: error.message })
    return []
  }

  return data.flatMap((linha) => {
    const resultados = esquemaDosResultadosGravados.safeParse(linha.results)

    if (!resultados.success) {
      console.error('[quiz] submissão em formato inesperado', { id: linha.id })
      return []
    }

    const feedback = esquemaDeFeedback.safeParse(linha.feedback)

    return [
      {
        id: linha.id,
        criadaEm: linha.created_at,
        podio: reidratar(resultados.data, SPORTS).matches.slice(0, PODIO),
        feedback: feedback.success ? feedback.data : null,
      },
    ]
  })
}
