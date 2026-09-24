import Link from 'next/link'
import type { ReactNode } from 'react'

import { IconeVoltar } from '@/components/ui/icones'

/**
 * O caminho de volta das telas de grupo, logo abaixo da moldura. As telas de grupo não
 * foram desenhadas (critério 38 da #71), e a moldura do design só tem o logo e "Perfil":
 * sem esta linha, a única saída para a lista seria o voltar do navegador.
 */
export function Voltar({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="text-text-2 hover:text-text-1 -ml-1 inline-flex h-11 items-center gap-1.5 px-1 text-sm font-medium"
    >
      <IconeVoltar tamanho={16} />
      {children}
    </Link>
  )
}
