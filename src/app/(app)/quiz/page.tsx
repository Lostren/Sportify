import type { Metadata } from 'next'

import { Quiz } from '@/features/quiz/components/quiz'
import { idDaUltimaSubmissao } from '@/features/quiz/queries'

export const metadata: Metadata = {
  title: 'Quiz',
  // A página é privada e o resultado é pessoal; não há o que um buscador ganhe aqui.
  robots: { index: false },
}

export default async function QuizPage() {
  // Quem já tem resultado está refazendo o quiz, e é a essa pessoa que o aviso "Refazer não
  // apaga seus resultados anteriores" responde (D28). A leitura é a do id, a mais barata; se
  // falhar, o aviso só não aparece — nada no quiz depende dele.
  const jaTemResultado = (await idDaUltimaSubmissao()) !== null

  return (
    <>
      {/* Invisível de propósito. A tela é uma tarefa, não um documento: o título
          visível competiria com a pergunta, que é o que precisa carregar a atenção.
          Mas sem `h1` nenhum, quem navega por cabeçalhos aterrissa aqui sem saber
          onde está — e cada pergunta é um `h2` logo abaixo dele. */}
      <h1 className="sr-only">Quiz do Sportify</h1>
      <Quiz jaTemResultado={jaTemResultado} />
    </>
  )
}
