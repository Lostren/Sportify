import type { AxisValue, Requirement } from './axes'

/**
 * Um esporte do catálogo.
 *
 * O catálogo é CONTEÚDO EDITORIAL, não dado de usuário: muda por decisão de produto,
 * merece revisão em pull request e é igual para todo mundo. Por isso vive em TypeScript
 * versionado, e não no banco. O banco guarda só o que é da pessoa.
 */
export type Sport = {
  /** Identificador estável — usado na URL (/esporte/[slug]) e nas submissões salvas. */
  slug: string
  name: string
  emoji: string
  /** Cor de destaque, usada no tema da página do esporte. */
  color: string
  /** Frase curta de posicionamento. */
  tag: string

  /** Posição do esporte em cada eixo. Ver docs/product-brief.md §7. */
  axes: Record<import('./axes').Axis, AxisValue>

  /** Filtros rígidos. Vazio para a maioria. */
  requires: readonly Requirement[]

  description: string
  benefits: readonly string[]
  /** Um dado concreto e verificável — evita texto motivacional vazio. */
  fact: string
  howToStart: string
  /** Tipos de lugar onde se pratica. Vira dado real de local na v2. */
  where: readonly string[]
}
