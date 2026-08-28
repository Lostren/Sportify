import type { ComponentProps } from 'react'

import { cn } from '@/lib/cn'

type Variante = 'primaria' | 'secundaria'

/**
 * `focus-visible` explícito em vez do anel padrão do navegador: o fundo escuro come
 * o outline azul do Chrome. Navegar o formulário inteiro por teclado tem que ser
 * possível — é um dos itens de UX que o rebuild-plan §6 manda corrigir na passagem.
 */
const BASE = [
  'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3',
  'text-sm font-bold tracking-tight transition-colors',
  'focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ')

const VARIANTES: Record<Variante, string> = {
  primaria: 'bg-accent text-accent-ink hover:bg-accent/90',
  secundaria: 'border-border bg-surface-raised text-text-1 hover:border-text-3 border',
}

/**
 * A aparência de botão, sem o `<button>`.
 *
 * Existe para que um link que *parece* botão continue sendo um `<a>`. Envolver um
 * `<button>` num `<Link>` produz `<a><button>`: markup inválido, dois elementos
 * focáveis onde o usuário vê um, e um Tab a mais em cada navegação por teclado.
 */
export function classesDeBotao(variante: Variante = 'primaria', className?: string) {
  return cn(BASE, VARIANTES[variante], className)
}

type ButtonProps = ComponentProps<'button'> & { variante?: Variante }

export function Button({
  variante = 'primaria',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return <button type={type} className={classesDeBotao(variante, className)} {...props} />
}
