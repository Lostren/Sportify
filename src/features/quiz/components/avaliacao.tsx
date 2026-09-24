import { avaliarResultado } from '../actions'
import type { Feedback } from '../schemas'
import { ResultadoRespostasDaAvaliacao } from './resultado-respostas-da-avaliacao'

/**
 * O widget 👍/🤔/👎.
 *
 * O `<form>` é do servidor de propósito: três botões de submit dentro dele já mandam
 * `name=feedback` com o `value` do botão clicado, então a avaliação funciona sem JavaScript, e
 * a resposta atual vem do banco. Os botões moram num componente cliente só para mostrar o que o
 * servidor sozinho não mostra — "Gravando…" durante o envio e a falha quando ela acontece.
 *
 * Sem esta pergunta o produto sabe que o modelo mudou, nunca se melhorou: é a única
 * medida de qualidade do match que não depende de adivinhar (product-brief §8).
 */
export function Avaliacao({ submissao, atual }: { submissao: string; atual: Feedback | null }) {
  return (
    <form
      action={avaliarResultado}
      aria-labelledby="avaliacao-titulo"
      className="border-border-soft rounded-card flex flex-col gap-3 border p-5"
    >
      <input type="hidden" name="submissao" value={submissao} />

      <h2 id="avaliacao-titulo" className="text-[17px] font-semibold tracking-[-0.02em]">
        Esse resultado faz sentido pra você?
      </h2>

      <ResultadoRespostasDaAvaliacao atual={atual} />
    </form>
  )
}
