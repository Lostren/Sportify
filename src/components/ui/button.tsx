import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/lib/cn'

/**
 * As quatro formas de botão do design (#71).
 *
 * - `principal`: a ação principal da tela, uma por tela. Pílula escura de 64 px com o círculo
 *   verde-limão à direita — é o único lugar em que o limão aparece como botão. O ícone do
 *   círculo vem em `<CirculoDoBotao>`.
 * - `escura`: ação secundária com peso, como "Tentar de novo".
 * - `contorno`: ação secundária leve, como "Refazer o quiz".
 * - `clara`: a escura invertida, para usar sobre fundo escuro ou foto.
 * - `principal-clara`: a `principal` invertida, pílula branca com o mesmo círculo limão, em
 *   60 px. É a ação principal das telas de entrada, que são escuras e onde a pílula escura
 *   sumiria.
 */
type Variante = 'principal' | 'principal-clara' | 'escura' | 'contorno' | 'clara'

const BASE = [
  'inline-flex items-center gap-2 rounded-pill font-medium',
  'transition-colors disabled:cursor-not-allowed disabled:opacity-35',
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-35',
].join(' ')

const VARIANTES: Record<Variante, string> = {
  principal:
    'bg-surface-inverse text-text-inverse min-h-16 justify-between py-2 pr-2 pl-6.5 text-[17px] hover:bg-surface-inverse/90',
  'principal-clara':
    'bg-surface-card text-text-1 min-h-15 justify-between py-1.5 pr-1.5 pl-6.5 text-[17px] hover:bg-surface-card/90',
  escura:
    'bg-surface-inverse text-text-inverse h-12 justify-center px-5.5 text-[15px] hover:bg-surface-inverse/90',
  contorno:
    'border-border text-text-1 h-11 justify-center border px-4.5 text-sm hover:border-text-2',
  clara:
    'bg-surface-card text-text-1 h-11 justify-center px-5.5 text-[15px] hover:bg-surface-card/90',
}

/**
 * A aparência de botão, sem o `<button>`.
 *
 * Existe para que um link que *parece* botão continue sendo um `<a>`. Envolver um
 * `<button>` num `<Link>` produz `<a><button>`: markup inválido, dois elementos
 * focáveis onde o usuário vê um, e um Tab a mais em cada navegação por teclado.
 */
export function classesDeBotao(variante: Variante = 'escura', className?: string) {
  return cn(BASE, VARIANTES[variante], className)
}

/** O círculo verde-limão do botão `principal`, com o ícone da ação dentro. */
export function CirculoDoBotao({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="bg-accent text-accent-ink flex size-12 shrink-0 items-center justify-center rounded-pill"
    >
      {children}
    </span>
  )
}

type ButtonProps = ComponentProps<'button'> & { variante?: Variante }

export function Button({ variante = 'escura', className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={classesDeBotao(variante, className)} {...props} />
}
