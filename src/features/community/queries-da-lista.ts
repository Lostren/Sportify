import { ultimaSubmissao } from '@/features/quiz/queries'
import { createClient } from '@/lib/supabase/server'

/**
 * As leituras que só a tela da lista precisa, além das de `queries.ts`: quantos grupos
 * existem ao todo, qual é o esporte ativo da conta e em que ordem o resultado pôs os
 * esportes. Moram em arquivo próprio porque não falam de um grupo, falam da situação da
 * tela em volta dele.
 */

/**
 * Quantos grupos existem, sem filtro nenhum.
 *
 * É a contagem que separa o lançamento ("ainda não há nenhum grupo") do filtro vazio
 * ("nenhum grupo de Surf ainda"): as duas telas têm lista vazia, e só esta pergunta as
 * distingue. `head: true` porque só o número interessa — nenhuma linha viaja.
 *
 * Lança quando falha, como as listagens de `queries.ts`: devolver zero anunciaria o
 * lançamento para quem só está sem conexão com o banco.
 */
export async function contarGrupos(): Promise<number> {
  const supabase = await createClient()

  const { count, error } = await supabase
    .from('groups')
    .select('id', { count: 'exact', head: true })

  if (error) {
    throw new Error(`Falha ao contar os grupos: ${error.message}`)
  }

  return count ?? 0
}

/**
 * O esporte ativo da conta (migration 013), só para **ler**: é ele que vem primeiro na
 * lista do filtro, com a marca "seu esporte".
 *
 * Esta tela nunca o escreve (D15). Filtrar por outro esporte é olhar, não escolher — e
 * `e2e/esporte-ativo.spec.ts` confere no banco que o filtro não o muda.
 *
 * `null` sem sessão, sem esporte gravado ou se a leitura falhar: a falta dele só tira a
 * marca "seu esporte" da lista, e não justifica derrubar a tela.
 */
export async function esporteAtivoDaConta(): Promise<string | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('active_sport_slug')
    .eq('id', user.id)
    .maybeSingle()

  if (error) {
    console.error('[comunidade] falha ao ler o esporte ativo', { message: error.message })
    return null
  }

  return data?.active_sport_slug ?? null
}

/**
 * Os esportes na ordem do resultado mais recente — os que combinam, e depois os que o
 * quiz excluiu. Vazio para quem ainda não tem resultado; `ultimaSubmissao()` já devolve
 * `null` quando a leitura falha, e aí o filtro cai na ordem alfabética.
 */
export async function esportesNaOrdemDoResultado(): Promise<string[]> {
  const submissao = await ultimaSubmissao()

  if (!submissao) return []

  return [
    ...submissao.ranking.matches.map((match) => match.sport.slug),
    ...submissao.ranking.excluded.map((excluido) => excluido.sport.slug),
  ]
}
