'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { classesDeBotao } from '@/components/ui/button'
import { IconeCarregando } from '@/components/ui/icones'

/**
 * "Tentar de novo" da busca por CEP que falhou: pede a página de novo ao servidor, com a mesma
 * URL, e o campo continua com o CEP digitado. `refresh`, e não recarregar a janela, para não
 * perder a rolagem nem a localização que a pessoa já tenha dado nesta visita.
 *
 * Na busca pela localização o botão é outro: ela não passa pela página, e quem refaz a busca é
 * o `PontoDePartida`, com o ponto que ele guardou.
 */
export function TentarDeNovo({ aoTentar }: { aoTentar?: () => void }) {
  const router = useRouter()
  const [tentando, iniciar] = useTransition()

  return (
    <button
      type="button"
      aria-busy={tentando || undefined}
      onClick={() => (aoTentar ? aoTentar() : iniciar(() => router.refresh()))}
      className={classesDeBotao('clara', 'focus-visible:outline-on-media')}
    >
      {tentando ? <IconeCarregando className="animate-girar" /> : null}
      Tentar de novo
    </button>
  )
}
