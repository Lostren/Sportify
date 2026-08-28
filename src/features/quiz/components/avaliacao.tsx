import { avaliarResultado } from '../actions'
import type { Feedback } from '../schemas'

const OPCOES = [
  { valor: 'good', emoji: '👍', rotulo: 'Faz sentido' },
  { valor: 'unsure', emoji: '🤔', rotulo: 'Mais ou menos' },
  { valor: 'bad', emoji: '👎', rotulo: 'Não combina' },
] as const satisfies readonly { valor: Feedback; emoji: string; rotulo: string }[]

/**
 * O widget 👍/🤔/👎.
 *
 * É Server Component de propósito: três botões de submit dentro de um `<form>` já
 * mandam `name=feedback` com o `value` do botão clicado, então não há estado de
 * cliente para guardar — a resposta atual vem do banco, e o formulário funciona sem
 * JavaScript. Um componente cliente aqui só acrescentaria bundle.
 *
 * Sem esta pergunta o produto sabe que o modelo mudou, nunca se melhorou: é a única
 * medida de qualidade do match que não depende de adivinhar (product-brief §8).
 */
export function Avaliacao({ submissao, atual }: { submissao: string; atual: Feedback | null }) {
  return (
    <form action={avaliarResultado} className="border-border space-y-3 rounded-2xl border p-5">
      <input type="hidden" name="submissao" value={submissao} />

      <p className="font-semibold">Esse resultado faz sentido pra você?</p>
      <p className="text-text-3 text-sm">
        É com isso que a gente corrige o modelo. Dá para mudar de ideia depois.
      </p>

      <div className="flex flex-wrap gap-3 pt-1">
        {OPCOES.map((opcao) => {
          const escolhida = atual === opcao.valor

          return (
            <button
              key={opcao.valor}
              type="submit"
              name="feedback"
              value={opcao.valor}
              aria-pressed={escolhida}
              className={[
                'flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors',
                'focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2',
                escolhida
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border bg-surface-raised text-text-2 hover:border-text-3',
              ].join(' ')}
            >
              <span aria-hidden="true">{opcao.emoji}</span>
              {opcao.rotulo}
            </button>
          )
        })}
      </div>

      {atual ? (
        <p role="status" className="text-text-3 text-sm">
          Anotado. Obrigado — isso muda o modelo de verdade.
        </p>
      ) : null}
    </form>
  )
}
