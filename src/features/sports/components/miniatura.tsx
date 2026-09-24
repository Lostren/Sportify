import Image from 'next/image'
import type { CSSProperties } from 'react'

import type { Sport } from '@/features/sports/domain/sport'
import { cn } from '@/lib/cn'

import { fotoDoEsporte } from '../fotos'

/**
 * O quadradinho do esporte: a foto, quando existe, ou o emoji sobre a cor do esporte. Aparece
 * no pódio da home, em Seus resultados, na lista de esportes e nos filtros da comunidade.
 *
 * A cor vem do catálogo, e não de token: é dado do esporte, e entra como variável CSS
 * (`--esporte`), a exceção combinada no `theme.css` do design.
 *
 * Decorativa: o nome do esporte está sempre no texto ao lado.
 */
export function MiniaturaDoEsporte({
  esporte,
  tamanho = 44,
  className,
}: {
  esporte: Pick<Sport, 'slug' | 'emoji' | 'color'>
  tamanho?: number
  className?: string
}) {
  const foto = fotoDoEsporte(esporte.slug)

  return (
    <span
      aria-hidden="true"
      style={{ '--esporte': esporte.color, width: tamanho, height: tamanho } as CSSProperties}
      className={cn(
        'rounded-chip relative flex shrink-0 items-center justify-center overflow-hidden bg-(--esporte)',
        className,
      )}
    >
      {foto ? (
        <Image src={foto} alt="" fill sizes={`${tamanho}px`} className="object-cover" />
      ) : (
        <span style={{ fontSize: Math.round(tamanho / 2) }}>{esporte.emoji}</span>
      )}
    </span>
  )
}
