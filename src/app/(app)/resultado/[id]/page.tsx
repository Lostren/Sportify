import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Resultado } from '@/features/quiz/components/resultado'
import { idDaUltimaSubmissao, submissaoPorId } from '@/features/quiz/queries'

export const metadata: Metadata = {
  title: 'Uma tentativa sua',
  robots: { index: false },
}

/**
 * O permalink de uma tentativa.
 *
 * O histórico do perfil mostrava o pódio de cada tentativa, mas só a mais recente
 * abria — não havia URL para as outras. Esta rota é essa URL.
 *
 * **404 é a única resposta de recusa.** Id malformado, id inexistente e id de outra
 * pessoa saem exatamente iguais daqui: `submissaoPorId` devolve `null` nos três, e
 * distinguir "não existe" de "existe, mas não é sua" entregaria a quem tivesse uma
 * lista de uuids a informação de quais tentativas existem no banco. Quem não tem sessão
 * nem chega até aqui — o middleware barra `/resultado/…` antes do render.
 */
export default async function ResultadoDaTentativaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const [submissao, ultimo] = await Promise.all([submissaoPorId(id), idDaUltimaSubmissao()])

  if (!submissao) notFound()

  return <Resultado submissao={submissao} atual={submissao.id === ultimo} />
}
