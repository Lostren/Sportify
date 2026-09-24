'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { CirculoDoBotao } from '@/components/ui/button'
import { IconeAvancar, IconeVoltar } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

/**
 * A única saída do resultado (D09): "Continuar", ou o caminho de volta para quem o reabriu.
 *
 * Como no design, chega recolhida — só o círculo verde, no canto — e se abre na pílula com o
 * texto quando a pessoa rola a tela. Recolhida, ela não disputa atenção com os cards, que são
 * o pico da tela; aberta, é a ação principal, a única da tela. O texto está no link desde o
 * começo, só invisível: o nome acessível é o mesmo recolhida ou aberta.
 *
 * Sem prefetch, como o logo do `Topo`: a home é resolvida no clique.
 */
export function ResultadoSaida({
  href,
  rotulo,
  voltar,
}: {
  href: string
  rotulo: string
  /** Se é o caminho de volta a uma tela, e não o "Continuar" da primeira vez. */
  voltar: boolean
}) {
  const [rolou, setRolou] = useState(false)

  useEffect(() => {
    if (rolou) return

    function aoRolar() {
      if (window.scrollY > 0) setRolou(true)
    }

    aoRolar()
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
  }, [rolou])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 mx-auto flex max-w-120 justify-end px-5">
      <Link
        href={href}
        prefetch={false}
        className={cn(
          'bg-surface-inverse text-text-inverse rounded-pill shadow-card-soft pointer-events-auto flex h-16 items-center overflow-hidden p-2',
          'transition-[width] duration-450 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
          rolou ? 'w-full' : 'w-16',
        )}
      >
        <span
          className={cn(
            'min-w-0 grow overflow-hidden text-[17px] font-medium whitespace-nowrap transition-opacity duration-250',
            rolou ? 'pl-4.5 opacity-100' : 'pl-0 opacity-0',
          )}
        >
          {rotulo}
        </span>
        <CirculoDoBotao>
          {voltar ? <IconeVoltar tamanho={20} /> : <IconeAvancar tamanho={20} />}
        </CirculoDoBotao>
      </Link>
    </div>
  )
}
