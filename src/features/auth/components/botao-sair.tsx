'use client'

import { useFormStatus } from 'react-dom'

import { IconeSair } from '@/components/ui/icones'

import { sair } from '../actions'

/**
 * `useFormStatus` precisa estar **dentro** do `<form>`, daí o componente separado —
 * ele é quem sabe que o envio está em andamento e impede o clique duplo.
 *
 * Texto sublinhado, sem pílula nem contorno: no design (#71) Sair mora no fim do perfil e
 * nunca tem cara de ação principal. A altura de 44 px é o alvo de toque, não o desenho.
 */
function Botao() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="text-text-soft hover:text-text-1 flex h-11 items-center gap-2 px-4 text-[15px] underline underline-offset-4 disabled:cursor-not-allowed"
    >
      <IconeSair />
      {pending ? 'Saindo…' : 'Sair'}
    </button>
  )
}

export function BotaoDeSair({ className }: { className?: string }) {
  return (
    <form action={sair} className={className}>
      <Botao />
    </form>
  )
}
