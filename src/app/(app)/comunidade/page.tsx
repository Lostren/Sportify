import type { Metadata } from 'next'
import { Suspense } from 'react'

import { TelaDaComunidade } from '@/features/community/components/tela-da-comunidade'
import { ComunidadeCarregando } from '@/features/community/components/topo-da-comunidade'
import { esquemaDeFiltros } from '@/features/community/schemas'

export const metadata: Metadata = {
  title: 'Comunidade',
}

type Props = {
  searchParams: Promise<{ esporte?: string; cidadeId?: string; nivel?: string }>
}

/**
 * A comunidade. A home e a tela de locais chegam aqui com `?esporte=<slug>`, e a lista abre
 * filtrada por ele; `/comunidade` sozinho mostra os grupos de todos os esportes.
 *
 * O `Suspense` fica em volta da tela inteira, e não de um pedaço: o topo depende dos
 * dados (no lançamento, o filtro some). O esqueleto mostra o topo com a barra parada e os
 * cards no tamanho dos de verdade, para que nada pule quando a lista chegar. Trocar o
 * filtro não volta ao esqueleto: a navegação corre numa transição, e a lista antiga fica
 * na tela, esmaecida, até a nova chegar.
 */
export default async function ComunidadePage({ searchParams }: Props) {
  // `.catch(undefined)` em cada campo: filtro que não existe é ignorado, não é erro.
  // A query string é entrada de qualquer pessoa, e `?nivel=xyz` deve mostrar a lista.
  const filtros = esquemaDeFiltros.parse(await searchParams)

  return (
    <Suspense fallback={<ComunidadeCarregando />}>
      <TelaDaComunidade filtros={filtros} />
    </Suspense>
  )
}
