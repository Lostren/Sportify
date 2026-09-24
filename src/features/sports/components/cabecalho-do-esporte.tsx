import { cn } from '@/lib/cn'

import type { Sport } from '../domain/sport'
import { MiniaturaDoEsporte } from './miniatura'

/**
 * A linha fechada de um esporte na lista: posição, miniatura, nome, frase curta e a
 * porcentagem — ou "Fora", quando o esporte ficou de fora do resultado.
 *
 * Tudo aqui vira o nome do botão que abre o esporte, então o que é só desenho para quem
 * enxerga ganha uma versão em palavras: a posição é "1º lugar", e "Fora" é "ficou de fora do
 * seu resultado". A seta e o fundo, que mudam com o aberto, ficam com a lista.
 */
export function CabecalhoDoEsporte({
  esporte,
  posicao,
  porcentagem,
  fora,
  ativo,
  destaque,
}: {
  esporte: Sport
  posicao: number | null
  porcentagem: number | null
  fora: boolean
  ativo: boolean
  destaque: boolean
}) {
  return (
    <>
      <span
        className={cn(
          'w-6 shrink-0 text-center text-[15px] font-semibold tracking-[-0.02em]',
          fora ? 'text-text-3' : 'text-text-1',
        )}
      >
        {posicao !== null ? (
          <>
            <span aria-hidden="true">{posicao}</span>
            <span className="sr-only">{posicao}º lugar:</span>
          </>
        ) : fora ? (
          <span aria-hidden="true">—</span>
        ) : null}
      </span>

      <MiniaturaDoEsporte esporte={esporte} tamanho={destaque ? 60 : 44} />

      <span className="flex min-w-0 grow flex-col gap-0.75">
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={cn('font-semibold tracking-[-0.02em]', destaque ? 'text-lg' : 'text-base')}
          >
            {esporte.name}
          </span>
          {ativo ? (
            <span className="bg-surface-inverse text-text-inverse rounded-pill flex h-5 items-center px-2 text-[11px] font-medium">
              Seu esporte
            </span>
          ) : null}
        </span>
        <span className="text-text-soft text-[13px] leading-[1.35]">{esporte.tag}</span>
      </span>

      {porcentagem !== null ? (
        <span className="border-border rounded-pill flex h-7.5 shrink-0 items-center border px-2.75 text-sm font-medium">
          {porcentagem}%
        </span>
      ) : null}

      {fora ? (
        <span className="border-border-strong text-text-soft rounded-pill flex h-7.5 shrink-0 items-center border border-dashed px-2.5 text-xs">
          <span aria-hidden="true">Fora</span>
          <span className="sr-only">ficou de fora do seu resultado</span>
        </span>
      ) : null}
    </>
  )
}
