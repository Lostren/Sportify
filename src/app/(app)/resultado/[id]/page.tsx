import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Resultado } from '@/features/quiz/components/resultado'
import { ResultadoIndisponivel } from '@/features/quiz/components/resultado-indisponivel'
import { idDaUltimaSubmissao, submissaoPorId } from '@/features/quiz/queries'
import { situacaoDoResultado } from '@/features/quiz/queries-do-resultado'
import { comOrigem, origemDoResultado } from '@/features/quiz/resultado-origem'

export const metadata: Metadata = {
  title: 'Seu resultado',
  robots: { index: false },
}

type Busca = Record<string, string | string[] | undefined>

/**
 * O permalink de um resultado. É por ele que a home e Seus resultados reabrem qualquer um, com
 * `?de=` dizendo para onde voltar.
 *
 * **404 é a única resposta de recusa.** Id malformado, id inexistente e id de outra
 * pessoa saem exatamente iguais daqui: `submissaoPorId` devolve `null` nos três, e
 * distinguir "não existe" de "existe, mas não é seu" entregaria a quem tivesse uma
 * lista de uuids a informação de quais resultados existem no banco. Quem não tem sessão
 * nem chega até aqui — o middleware barra `/resultado/…` antes do render.
 *
 * O único `null` que não vira 404 é o da falha de leitura de um resultado que é da pessoa:
 * esse ganha a tela de "não conseguimos abrir", que não revela nada a quem não é o dono.
 */
export default async function ResultadoPorIdPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Busca>
}) {
  const [{ id }, busca] = await Promise.all([params, searchParams])
  const origem = origemDoResultado(busca.de)

  const [submissao, ultimo] = await Promise.all([submissaoPorId(id), idDaUltimaSubmissao()])

  if (!submissao) {
    if ((await situacaoDoResultado(id)) === 'nenhum') notFound()

    return <ResultadoIndisponivel caminho={comOrigem(`/resultado/${id}`, origem)} origem={origem} />
  }

  return (
    <Resultado
      submissao={submissao}
      atual={submissao.id === ultimo}
      origem={origem}
      esporteNoCentro={typeof busca.esporte === 'string' ? busca.esporte : null}
      // Só a primeira vez muda a linha de cima do "Continuar"; aqui ela só aparece quando o
      // permalink é o do mais recente aberto sem origem, e aí a home já mostra esse esporte.
      refez={false}
    />
  )
}
