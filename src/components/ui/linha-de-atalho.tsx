import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { IconeSeta } from './icones'

/**
 * A linha que leva a outro lugar: ícone num círculo branco, título, uma linha de apoio e a seta
 * num círculo. É a mesma na home ("Grupos de <esporte>"), no perfil ("Seus resultados") e nos
 * próximos passos dos locais — o que dá a elas a mesma leitura: "isto abre outra tela".
 *
 * A linha inteira é o link. O nome acessível sai do texto dela, título e apoio juntos.
 */
export function LinhaDeAtalho({
  href,
  icone,
  titulo,
  apoio,
  className,
}: {
  href: string
  icone: ReactNode
  titulo: ReactNode
  apoio?: ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'bg-surface-raised rounded-row flex min-h-19 items-center gap-3.5 py-3 pr-3 pl-3.5 no-underline',
        className,
      )}
    >
      <span className="bg-surface-card rounded-pill flex size-11 shrink-0 items-center justify-center">
        {icone}
      </span>
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className="text-base font-semibold tracking-[-0.01em]">{titulo}</span>
        {apoio ? <span className="text-text-2 text-[13px]">{apoio}</span> : null}
      </span>
      <span className="bg-surface-card rounded-pill flex size-10 shrink-0 items-center justify-center">
        <IconeSeta traco={2.2} />
      </span>
    </Link>
  )
}
