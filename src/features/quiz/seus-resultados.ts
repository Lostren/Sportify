import { findSport, SPORTS } from '@/features/sports/catalog'
import type { Sport } from '@/features/sports/domain/sport'
import { createClient } from '@/lib/supabase/server'

import { reidratar } from './domain/submissao'
import { esquemaDosResultadosGravados } from './schemas'

/** Quantos resultados a tela lista. Passando disso, ela diz que mostra só os mais recentes. */
export const LIMITE_DE_RESULTADOS = 20

export type ItemDeSeusResultados = {
  id: string
  criadoEm: string
  /** O 1º lugar daquele dia, que é o que o item mostra: o resto está a um toque, no resultado. */
  primeiro: { esporte: Sport; porcentagem: number }
}

export type SeusResultados =
  | { status: 'erro' }
  | {
      status: 'ok'
      /** Do mais recente para o mais antigo, no máximo `LIMITE_DE_RESULTADOS`. */
      itens: ItemDeSeusResultados[]
      /** Há mais resultados guardados do que a lista mostra. */
      haMais: boolean
      /** O esporte da home (`profiles.active_sport_slug`), ou `null`. */
      esporteAtivo: Sport | null
    }

/**
 * A leitura de Seus resultados: os resultados da conta, cada um com o 1º lugar, e o esporte
 * ativo, que decide o aviso de troca junto de "Refazer o quiz".
 *
 * Existe ao lado de `historicoDeSubmissoes()` por dois motivos. Aquela devolve lista vazia
 * quando o banco falha, e aqui a falha precisa sair diferente de "você ainda não respondeu o
 * quiz": quem lê isso por causa de um erro acha que perdeu o que tinha (brief W2-N03). E a
 * tela precisa saber se há mais que o limite, então pede um a mais do que mostra.
 *
 * Lê só `id`, `created_at` e `results`: os dois outros `jsonb` da submissão não aparecem
 * aqui. As duas consultas são independentes e vão juntas.
 *
 * Linha em formato inesperado é pulada, não derruba a lista — a mesma regra das outras
 * leituras de submissão: um resultado gravado por uma versão anterior do modelo não pode
 * custar à pessoa o resto deles.
 *
 * Os `eq` de dono são redundantes com a RLS, e estão aqui de propósito — regra 3 do
 * rebuild-plan: RLS é a última linha, não a única.
 */
export async function seusResultados(): Promise<SeusResultados> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // O middleware barra quem não tem sessão antes do render. Se ela cair entre um e outro, a
  // tela diz que não carregou — nunca que não há resultado.
  if (!user) return { status: 'erro' }

  const [submissoes, perfil] = await Promise.all([
    supabase
      .from('quiz_submissions')
      .select('id, created_at, results')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(LIMITE_DE_RESULTADOS + 1),
    supabase.from('profiles').select('active_sport_slug').eq('id', user.id).maybeSingle(),
  ])

  if (submissoes.error) {
    console.error('[quiz] falha ao ler Seus resultados', { message: submissoes.error.message })
    return { status: 'erro' }
  }

  // Sem o esporte ativo a lista continua valendo: o que se perde é só o aviso de troca.
  if (perfil.error) {
    console.error('[quiz] falha ao ler o esporte ativo', { message: perfil.error.message })
  }

  const itens = submissoes.data.slice(0, LIMITE_DE_RESULTADOS).flatMap((linha) => {
    const resultados = esquemaDosResultadosGravados.safeParse(linha.results)

    if (!resultados.success) {
      console.error('[quiz] submissão em formato inesperado', { id: linha.id })
      return []
    }

    // `reidratar` descarta esporte que saiu do catálogo, e o 1º lugar passa a ser o primeiro
    // que ainda existe — a mesma leitura que a tela do resultado faz.
    const primeiro = reidratar(resultados.data, SPORTS).matches[0]

    if (!primeiro) return []

    return [
      {
        id: linha.id,
        criadoEm: linha.created_at,
        primeiro: { esporte: primeiro.sport, porcentagem: primeiro.score },
      },
    ]
  })

  const slugAtivo = perfil.data?.active_sport_slug ?? null

  return {
    status: 'ok',
    itens,
    haMais: submissoes.data.length > LIMITE_DE_RESULTADOS,
    esporteAtivo: slugAtivo ? (findSport(slugAtivo) ?? null) : null,
  }
}
