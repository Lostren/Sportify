import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Resultado } from '@/features/quiz/components/resultado'
import { ultimaSubmissao } from '@/features/quiz/queries'

export const metadata: Metadata = {
  title: 'Seu resultado',
  robots: { index: false },
}

export default async function ResultadoPage() {
  const submissao = await ultimaSubmissao()

  // Não é checagem de sessão — disso cuida o middleware. É o caso de quem chega em
  // /resultado sem nunca ter respondido: mandar para o quiz é o único destino útil.
  if (!submissao) redirect('/quiz')

  return <Resultado submissao={submissao} atual />
}
