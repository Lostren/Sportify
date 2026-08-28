import type { Metadata } from 'next'

import { Quiz } from '@/features/quiz/components/quiz'

export const metadata: Metadata = {
  title: 'Quiz',
  // A página é privada e o resultado é pessoal; não há o que um buscador ganhe aqui.
  robots: { index: false },
}

export default function QuizPage() {
  return <Quiz />
}
