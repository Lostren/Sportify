import Link from 'next/link'

import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'
import { cn } from '@/lib/cn'

import { IconePerfil } from './icones'

/**
 * A moldura do design (#71): o logo, que leva à página inicial, e "Perfil", com rótulo (D11,
 * D41). Mais nada — Comunidade se abre pelo atalho da home, e Sair mora no perfil.
 *
 * É um componente, e não o layout, porque cada tela o põe num lugar diferente: na home e na
 * comunidade ele fica sobre a foto do topo, com vidro; nas outras, sobre o fundo.
 *
 * - `tom="fundo"`: sobre o fundo claro, com a pílula cinza.
 * - `tom="foto"`: sobre foto, em branco e vidro.
 * - `noPerfil`: a pílula fica preenchida e marca `aria-current`, porque é a tela atual.
 *
 * O logo vai para `ROTA_DA_PAGINA_INICIAL`, que o middleware resolve, sem prefetch: o destino
 * depende de uma consulta ao banco que só vale a pena pagar no clique.
 */
export function Topo({
  tom = 'fundo',
  noPerfil = false,
  className,
}: {
  tom?: 'fundo' | 'foto'
  noPerfil?: boolean
  className?: string
}) {
  const sobreFoto = tom === 'foto'

  return (
    <header className={cn('flex h-13 items-center justify-between', className)}>
      <Link
        href={ROTA_DA_PAGINA_INICIAL}
        prefetch={false}
        aria-label="Sportify, ir para a página inicial"
        className={cn(
          'flex h-11 items-center text-xl tracking-[-0.04em]',
          sobreFoto ? 'text-on-media focus-visible:outline-on-media font-medium' : 'font-bold',
        )}
      >
        Sportify
      </Link>

      <Link
        href="/perfil"
        aria-current={noPerfil ? 'page' : undefined}
        className={cn(
          'rounded-pill flex h-11 items-center gap-2 pr-4 pl-1.5 text-[15px] font-medium',
          sobreFoto
            ? 'border-on-media/24 bg-on-media/20 text-on-media focus-visible:outline-on-media border backdrop-blur-md'
            : noPerfil
              ? 'bg-surface-inverse text-text-inverse'
              : 'bg-surface-raised text-text-1',
        )}
      >
        <span
          className={cn(
            'rounded-pill flex size-8 items-center justify-center',
            sobreFoto || noPerfil
              ? 'bg-surface-card text-text-1'
              : 'bg-surface-inverse text-text-inverse',
          )}
        >
          <IconePerfil />
        </span>
        Perfil
      </Link>
    </header>
  )
}
