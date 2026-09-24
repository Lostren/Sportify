'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'

import { IconeCarregando } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import type { Feedback } from '../schemas'

const OPCOES = [
  { valor: 'good', emoji: '👍', rotulo: 'Faz sentido' },
  { valor: 'unsure', emoji: '🤔', rotulo: 'Mais ou menos' },
  { valor: 'bad', emoji: '👎', rotulo: 'Não combina' },
] as const satisfies readonly { valor: Feedback; emoji: string; rotulo: string }[]

/**
 * Os três botões da avaliação e a linha embaixo deles, dentro do `<form>` de `avaliacao.tsx`.
 *
 * O formulário continua sendo do servidor e funcionando sem JavaScript. Com JavaScript, isto
 * acrescenta o que o brief pede (estado 8): enquanto grava, o botão tocado diz "Gravando…" e
 * nenhum aceita um segundo toque; e, se a gravação falhar, a tela diz.
 *
 * A falha é lida do próprio banco, e não de um retorno da action: a action revalida a página,
 * e a avaliação que volta em `atual` é a que ficou gravada. Se o envio terminou e ela não é a
 * que a pessoa tocou, não gravou. É o que garante que "Anotado" só aparece depois de salvo.
 */
export function ResultadoRespostasDaAvaliacao({ atual }: { atual: Feedback | null }) {
  const { pending, data } = useFormStatus()
  const [envio, setEnvio] = useState<{ valor: string; terminou: boolean } | null>(null)
  const [pendenteAntes, setPendenteAntes] = useState(pending)

  // Ajuste de estado durante a renderização, quando `pending` muda: é o padrão do React para
  // guardar o que veio antes, sem um efeito que renderizaria duas vezes.
  if (pending !== pendenteAntes) {
    setPendenteAntes(pending)
    if (pending) setEnvio({ valor: String(data?.get('feedback') ?? ''), terminou: false })
    else if (envio) setEnvio({ ...envio, terminou: true })
  }

  const gravando = pending ? (envio?.valor ?? null) : null
  const falhou = envio?.terminou === true && envio.valor !== atual
  const marcada = gravando ?? atual

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {OPCOES.map((opcao) => {
          const escolhida = marcada === opcao.valor
          const esta = gravando === opcao.valor

          return (
            <button
              key={opcao.valor}
              type="submit"
              name="feedback"
              value={opcao.valor}
              aria-pressed={escolhida}
              disabled={pending}
              className={cn(
                'rounded-pill flex h-11 items-center gap-2 border px-4 text-sm font-medium transition-colors',
                'disabled:cursor-not-allowed',
                escolhida
                  ? 'border-surface-inverse bg-surface-inverse text-text-inverse'
                  : 'border-border text-text-1 hover:border-text-2',
              )}
            >
              {esta ? (
                <>
                  <IconeCarregando className="animate-girar" />
                  Gravando…
                </>
              ) : (
                <>
                  <span aria-hidden="true">{opcao.emoji}</span>
                  {opcao.rotulo}
                </>
              )}
            </button>
          )
        })}
      </div>

      <p
        aria-live="polite"
        className={cn('text-[13px] leading-normal', falhou ? 'text-danger' : 'text-text-2')}
      >
        {falhou
          ? 'Não salvamos sua avaliação. Tente de novo.'
          : atual && !pending
            ? 'Anotado. Obrigado — isso muda o modelo de verdade.'
            : 'É com isso que a gente corrige o modelo. Dá para mudar de ideia depois.'}
      </p>
    </>
  )
}
