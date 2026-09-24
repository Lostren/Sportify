'use client'

import { useFormStatus } from 'react-dom'

import { IconeCarregando } from '@/components/ui/icones'

/**
 * O "Buscar" do CEP, que mostra "Buscando…" enquanto a action grava e redireciona. É o único
 * pedaço de cliente da busca por CEP: `useFormStatus` só existe no navegador, e sem JavaScript
 * o formulário continua funcionando, só sem o aviso.
 *
 * Contornado, e não verde: a ação principal da tela é "Perto de mim", e verde só há um.
 */
export function BotaoBuscar() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      aria-busy={pending || undefined}
      className="rounded-pill border-text-1 text-text-1 flex h-13 shrink-0 items-center gap-2 border-[1.5px] px-5 text-[15px] font-medium"
    >
      {pending ? <IconeCarregando traco={2.6} className="animate-girar" /> : null}
      {pending ? 'Buscando…' : 'Buscar'}
    </button>
  )
}
