import type { Metadata } from 'next'

import { Quiz } from '@/features/quiz/components/quiz'

export const metadata: Metadata = {
  title: 'Quiz',
  // A página é privada e o resultado é pessoal; não há o que um buscador ganhe aqui.
  robots: { index: false },
}

export default function QuizPage() {
  return (
    <>
      {/* Invisível de propósito. A tela é uma tarefa, não um documento: o título
          visível competiria com a pergunta, que é o que precisa carregar a atenção.
          Mas sem `h1` nenhum, quem navega por cabeçalhos aterrissa aqui sem saber
          onde está — e a pergunta mora num `<legend>`, que não é cabeçalho. */}
      <h1 className="sr-only">Quiz do Sportify</h1>
      <Quiz />
    </>
  )
}
