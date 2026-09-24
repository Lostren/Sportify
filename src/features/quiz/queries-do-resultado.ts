import { createClient } from '@/lib/supabase/server'

import { esquemaDeIdDeSubmissao } from './schemas'

/**
 * As leituras que só a tela do resultado faz, além das de `queries.ts`.
 *
 * `ultimaSubmissao` e `submissaoPorId` devolvem `null` tanto para "não existe" quanto para
 * "o banco falhou". Para as outras telas isso basta; para o resultado, não: uma falha que
 * cai no mesmo caminho de "você nunca respondeu" manda a pessoa para o quiz em branco, e ela
 * conclui que perdeu o resultado (brief do S08, estado 6).
 */

export type SituacaoDoResultado = 'nenhum' | 'erro'

/**
 * Por que a leitura do resultado voltou vazia: não há resultado (`nenhum`) ou ele existe e não
 * veio (`erro`). Só é chamada depois de a leitura principal falhar, então o caminho feliz não
 * paga esta consulta.
 *
 * Com `id`, pergunta por aquele resultado; sem, pelo mais recente. Um id de outra pessoa sai
 * como `nenhum`, igual a um id que não existe — a RLS o esconde, e o `eq('user_id', …)` é a
 * mesma redundância deliberada de `queries.ts`. É o que mantém o 404 único do permalink.
 *
 * Uma linha que existe mas não passou na validação também sai como `erro`: para a pessoa, o
 * resultado está guardado e não abriu, e mandá-la ao quiz seria dizer o contrário.
 */
export async function situacaoDoResultado(id?: string): Promise<SituacaoDoResultado> {
  let identificador: string | undefined

  if (id !== undefined) {
    const valido = esquemaDeIdDeSubmissao.safeParse(id)
    if (!valido.success) return 'nenhum'
    identificador = valido.data
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return 'nenhum'

  let consulta = supabase.from('quiz_submissions').select('id').eq('user_id', user.id)
  if (identificador) consulta = consulta.eq('id', identificador)

  const { data, error } = await consulta.limit(1)

  if (error) {
    console.error('[quiz] falha ao conferir o resultado', { message: error.message })
    return 'erro'
  }

  return data.length > 0 ? 'erro' : 'nenhum'
}

/**
 * Quantos resultados a conta tem, ou `null` se a contagem falhou.
 *
 * Serve para a linha acima do "Continuar": depois de refazer o quiz, o que muda para a pessoa
 * é o esporte da home, e é isso que a linha diz. Falhar aqui não é erro de tela — a linha cai
 * no texto da primeira vez, que continua verdadeiro.
 */
export async function quantosResultados(): Promise<number | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { count, error } = await supabase
    .from('quiz_submissions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)

  if (error) {
    console.error('[quiz] falha ao contar os resultados', { message: error.message })
    return null
  }

  return count
}
