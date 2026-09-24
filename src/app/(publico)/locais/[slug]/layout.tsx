import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'

import { findSport } from '@/features/sports/catalog'

/**
 * Barra o esporte que não existe antes do `loading.tsx`. O esqueleto faz a resposta começar
 * antes da página rodar, e um `notFound()` lá dentro sairia com status 200. Aqui, acima dele,
 * o 404 sai como 404.
 */
export default async function LayoutDosLocais({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  if (!findSport(slug)) notFound()

  return children
}
