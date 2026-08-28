'use client'

import { useFormStatus } from 'react-dom'

import { Button } from '@/components/ui/button'

import { sair } from '../actions'

/**
 * `useFormStatus` precisa estar **dentro** do `<form>`, daí o componente separado —
 * ele é quem sabe que o envio está em andamento e impede o clique duplo.
 */
function Botao() {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" variante="secundaria" disabled={pending} aria-busy={pending}>
      {pending ? 'Saindo…' : 'Sair'}
    </Button>
  )
}

export function BotaoDeSair({ className }: { className?: string }) {
  return (
    <form action={sair} className={className}>
      <Botao />
    </form>
  )
}
