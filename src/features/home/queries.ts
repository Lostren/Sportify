import type { Ranking } from '@/features/quiz/domain/match'
import { reidratar } from '@/features/quiz/domain/submissao'
import { esquemaDosResultadosGravados } from '@/features/quiz/schemas'
import { SPORTS } from '@/features/sports/catalog'
import { createClient } from '@/lib/supabase/server'

/**
 * As leituras da home.
 *
 * Moram aqui, e não em `quiz/queries.ts` e `community/queries.ts`, porque a home precisa
 * de uma coisa que as leituras de lá não dão: **distinguir falha de ausência**. Lá, a última
 * submissão volta `null` tanto quando não existe quanto quando o banco falhou, e a lista de
 * grupos lança. Na home cada bloco falha sozinho (critério 15 da #71), e "não consegui ler o
 * seu resultado" nunca pode virar "você ainda não tem resultado".
 *
 * O `eq` com o id da pessoa é redundante com a RLS e está aqui de propósito — regra 3 do
 * rebuild-plan: RLS é a última linha, não a única.
 */

export type PerfilDaHome = {
  id: string
  nome: string
  /**
   * O esporte ativo gravado na conta. `null` sem escolha gravada e também quando a leitura
   * falha: nos dois casos a home usa o 1º lugar, sem alarme.
   */
  ativoGravado: string | null
}

/** O nome e o esporte ativo, numa leitura só. `null` sem sessão. */
export async function perfilDaHome(): Promise<PerfilDaHome | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, active_sport_slug')
    .eq('id', user.id)
    .maybeSingle()

  if (error) {
    console.error('[home] falha ao ler o perfil', { message: error.message })
  }

  // O mesmo padrão de `usuarioAtual()`: o trigger garante que o perfil existe, e o nome
  // padrão cobre a janela em que a leitura falha, para a saudação não sumir por isso.
  return {
    id: user.id,
    nome: data?.display_name ?? 'Atleta',
    ativoGravado: data?.active_sport_slug ?? null,
  }
}

export type ResultadoDaHome =
  | {
      estado: 'ok'
      id: string
      criadoEm: string
      ranking: Ranking
      /** Se a conta tem outro resultado antes deste — é o que separa "refez" de "primeira". */
      temAnterior: boolean
    }
  | { estado: 'nenhum' }
  | { estado: 'falhou' }

/**
 * O resultado mais recente, com a resposta de se há outro antes dele.
 *
 * Pede as duas linhas mais recentes em vez de contar: a segunda só interessa por existir, e
 * as duas saem do mesmo índice `(user_id, created_at desc)` da migration 003. Só a primeira
 * traz o `results`, que é o `jsonb` que pesa.
 */
export async function resultadoDaHome(userId: string): Promise<ResultadoDaHome> {
  const supabase = await createClient()

  const [ultimo, recentes] = await Promise.all([
    supabase
      .from('quiz_submissions')
      .select('id, created_at, results')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('quiz_submissions')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(2),
  ])

  if (ultimo.error) {
    console.error('[home] falha ao ler o resultado', { message: ultimo.error.message })
    return { estado: 'falhou' }
  }

  if (!ultimo.data) return { estado: 'nenhum' }

  const resultados = esquemaDosResultadosGravados.safeParse(ultimo.data.results)

  // Um resultado gravado numa forma que esta versão não lê não é "sem resultado": a pessoa
  // tem um, e a home diz que não conseguiu mostrá-lo, com o caminho para Seus resultados.
  if (!resultados.success) {
    console.error('[home] resultado em formato inesperado', { id: ultimo.data.id })
    return { estado: 'falhou' }
  }

  if (recentes.error) {
    // Sem saber se há outro resultado antes, a linha de contexto fica com "primeira visita",
    // que é o texto que menos promete. O resto da home não depende disso.
    console.error('[home] falha ao contar os resultados', { message: recentes.error.message })
  }

  return {
    estado: 'ok',
    id: ultimo.data.id,
    criadoEm: ultimo.data.created_at,
    ranking: reidratar(resultados.data, SPORTS),
    temAnterior: (recentes.data?.length ?? 0) > 1,
  }
}

/**
 * Quantos grupos o esporte tem, para o atalho da comunidade. `null` quando a contagem falha:
 * o atalho aparece sem número e continua levando à comunidade (critério 15).
 *
 * `head: true` conta sem trazer linha nenhuma. Sem filtro de participação, como a lista da
 * comunidade: a política "groups: qualquer autenticado descobre" já é a regra inteira.
 */
export async function gruposDoEsporte(esporteSlug: string): Promise<number | null> {
  const supabase = await createClient()

  const { count, error } = await supabase
    .from('groups')
    .select('id', { count: 'exact', head: true })
    .eq('sport_slug', esporteSlug)

  if (error) {
    console.error('[home] falha ao contar os grupos', { message: error.message })
    return null
  }

  return count ?? 0
}
