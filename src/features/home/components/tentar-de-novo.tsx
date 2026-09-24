'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { Button } from '@/components/ui/button'

/**
 * "Tentar de novo" do aviso de resultado que não carregou: refaz as leituras da home sem
 * recarregar a página inteira. Enquanto elas voltam, o botão diz que está tentando, para que o
 * toque não pareça ter sido ignorado.
 */
export function TentarDeNovo() {
  const router = useRouter()
  const [tentando, iniciar] = useTransition()

  return (
    <Button
      variante="escura"
      aria-disabled={tentando || undefined}
      onClick={() => {
        if (!tentando) iniciar(() => router.refresh())
      }}
    >
      {tentando ? 'Tentando…' : 'Tentar de novo'}
    </Button>
  )
}
