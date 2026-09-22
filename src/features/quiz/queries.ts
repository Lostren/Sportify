import { SPORTS } from '@/features/sports/catalog'
import type { Database } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/server'

import type { MatchResult, Ranking } from './domain/match'
import type { QuizProfile } from './domain/profile'
import { reidratar } from './domain/submissao'
import {
  esquemaDasRespostasGravadas,
  esquemaDeFeedback,
  esquemaDeIdDeSubmissao,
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
  /**
   * As respostas que produziram esta submissão, na ordem de `QUIZ_QUESTIONS`. A tela do
   * resultado as usa para reconhecer, no navegador, as respostas que já foram enviadas.
   * Lista vazia quando a coluna gravada não tem a forma esperada.
   */
  respostas: readonly number[]
}

/** Uma tentativa no histórico: só o pódio, que é o que a lista do perfil mostra. */
export type ItemDoHistorico = {
  id: string
  criadaEm: string
  podio: readonly MatchResult[]
  feedback: Feedback | null
}

/** As colunas que as leituras precisam, escritas uma vez só. */
const COLUNAS = 'id, created_at, algo_version, answers, axis_profile, results, feedback'

/**
 * A linha como o `select` acima a entrega. Derivada dos tipos gerados, e não escrita à
 * mão: mudar `COLUNAS` sem mudar isto passa a ser erro de compilação.
 */
type LinhaDeSubmissao = Pick<
  Database['public']['Tables']['quiz_submissions']['Row'],
  'id' | 'created_at' | 'algo_version' | 'answers' | 'axis_profile' | 'results' | 'feedback'
>

const PODIO = 3

/**
 * A linha do banco na forma que a tela usa, ou `null` se ela não valida.
 *
 * O que volta do banco é `Json`, não a forma que a tela espera, então passa por Zod
 * antes de virar objeto de domínio. Linha que não valida vira `null`: uma submissão
 * gravada por uma versão anterior do modelo não pode derrubar a página inteira com um
 * `undefined` no meio do cálculo de uma barra.
 */
function paraSubmissao(linha: LinhaDeSubmissao): Submissao | null {
  const perfil = esquemaDoPerfilGravado.safeParse(linha.axis_profile)
  const resultados = esquemaDosResultadosGravados.safeParse(linha.results)

  if (!perfil.success || !resultados.success) {
    console.error('[quiz] submissão em formato inesperado', { id: linha.id })
    return null
  }

  const feedback = esquemaDeFeedback.safeParse(linha.feedback)
  // Não derruba a submissão como perfil e ranking derrubam: as respostas não aparecem na
  // tela, e sem elas o que se perde é só apagar as do navegador automaticamente.
  const respostas = esquemaDasRespostasGravadas.safeParse(linha.answers)

  return {
    id: linha.id,
    criadaEm: linha.created_at,
    algoVersion: linha.algo_version,
    perfil: perfil.data,
    ranking: reidratar(resultados.data, SPORTS),
    feedback: feedback.success ? feedback.data : null,
    respostas: respostas.success ? respostas.data : [],
  }
}

/**
 * A submissão mais recente de quem está logado, ou `null`.
 *
 * O `eq('user_id', …)` é redundante com a política de RLS e está aqui de propósito —
 * regra 3 do rebuild-plan: RLS é a última linha, não a única.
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

  return data ? paraSubmissao(data) : null
}

/**
 * Uma submissão pelo id, para o permalink `/resultado/[id]`.
 *
 * Devolve `null` em três situações que a tela trata como **a mesma** — 404:
 *
 *   - o id não tem forma de uuid. É recusado aqui, antes do banco, porque o Postgres
 *     não responde "nenhuma linha" a `id = 'quadribol'`: ele estoura com `invalid
 *     input syntax for type uuid`, e o 404 viraria 500;
 *   - a submissão não existe;
 *   - a submissão é de outra pessoa. A RLS já a torna invisível, e o `eq('user_id', …)`
 *     é a mesma redundância deliberada das outras leituras.
 *
 * Os dois últimos casos são indistinguíveis de propósito. Responder 403 para "existe,
 * mas não é sua" e 404 para "não existe" transformaria a rota num oráculo: com uma
 * lista de uuids dava para descobrir quais tentativas existem no banco. É a mesma razão
 * da mensagem única no login.
 */
export async function submissaoPorId(id: string): Promise<Submissao | null> {
  const identificador = esquemaDeIdDeSubmissao.safeParse(id)

  if (!identificador.success) return null

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('quiz_submissions')
    .select(COLUNAS)
    .eq('id', identificador.data)
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error('[quiz] falha ao ler a submissão', { message: error.message })
    return null
  }

  return data ? paraSubmissao(data) : null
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
    const submissao = paraSubmissao(linha)

    if (!submissao) return []

    return [
      {
        id: submissao.id,
        criadaEm: submissao.criadaEm,
        podio: submissao.ranking.matches.slice(0, PODIO),
        feedback: submissao.feedback,
      },
    ]
  })
}

/**
 * O id da tentativa mais recente.
 *
 * Existe para `/resultado/[id]` saber se está mostrando a atual ou uma antiga.
 * Leitura própria em vez de reaproveitar `ultimaSubmissao()`: ali só o id importaria, e
 * trazer os dois `jsonb` de uma submissão inteira para comparar uma string seria pagar
 * a leitura duas vezes na mesma página.
 */
export async function idDaUltimaSubmissao(): Promise<string | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('quiz_submissions')
    .select('id')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[quiz] falha ao ler o id da última submissão', { message: error.message })
    return null
  }

  return data?.id ?? null
}
