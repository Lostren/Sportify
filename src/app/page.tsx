import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'
import { SPORTS_COUNT } from '@/features/sports/catalog'

/**
 * Landing provisória da Fase 0.
 *
 * Os números vêm do catálogo e do quiz, nunca escritos à mão — o protótipo anunciava
 * "14 esportes mapeados" com 20 no banco e 18 na lista rolante da mesma tela.
 */
export default function Home() {
  const stats = [
    { value: SPORTS_COUNT, label: 'esportes mapeados' },
    { value: QUIZ_QUESTIONS.length, label: 'perguntas' },
    { value: '3min', label: 'para descobrir' },
  ]

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-10 px-6 py-16">
      <div className="flex items-center gap-3">
        <span className="text-2xl font-black tracking-tight">
          SPORT<span className="text-accent">FY</span>
        </span>
        <span className="border-border text-text-3 rounded-full border px-2 py-0.5 text-xs">
          em reconstrução
        </span>
      </div>

      <div className="space-y-4">
        <h1 className="text-4xl leading-tight font-black tracking-tight sm:text-5xl">
          Descubra seu <em className="text-accent not-italic">esporte</em> ideal.
        </h1>
        <p className="text-text-2 text-lg">
          O motor de match já está de pé e coberto por testes. As telas vêm nas próximas fases.
        </p>
      </div>

      <dl className="border-border grid grid-cols-3 gap-4 border-t pt-6">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt className="text-accent text-3xl font-bold">{stat.value}</dt>
            <dd className="text-text-3 text-sm">{stat.label}</dd>
          </div>
        ))}
      </dl>
    </main>
  )
}
