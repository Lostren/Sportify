import type { Axis, Requirement } from '@/features/sports/domain/axes'
import type { Sport } from '@/features/sports/domain/sport'

import type { Ranking } from './match'

/**
 * A forma do ranking dentro do banco.
 *
 * Guarda o `slug`, nunca o esporte inteiro. O catálogo é conteúdo editorial versionado
 * (rebuild-plan §3): copiar nome, texto e eixos para dentro de cada submissão
 * congelaria uma cópia que nunca mais acompanha o repositório — em um mês o histórico
 * mostraria descrições antigas, e corrigir um texto exigiria migrar dados.
 *
 * O preço é ter que reidratar na leitura, e é a função abaixo.
 */
export type MatchGravado = {
  slug: string
  score: number
  reasons: readonly Axis[]
}

export type ExcluidoGravado = {
  slug: string
  missing: readonly Requirement[]
}

export type ResultadosGravados = {
  matches: readonly MatchGravado[]
  excluded: readonly ExcluidoGravado[]
}

export function paraGravar(ranking: Ranking): ResultadosGravados {
  return {
    matches: ranking.matches.map(({ sport, score, reasons }) => ({
      slug: sport.slug,
      score,
      reasons,
    })),
    excluded: ranking.excluded.map(({ sport, missing }) => ({ slug: sport.slug, missing })),
  }
}

/**
 * Devolve o ranking gravado à forma que a tela usa, cruzando os slugs com o catálogo.
 *
 * Slug que não existe mais é **descartado**, não vira erro nem placeholder. Um esporte
 * sai do catálogo por decisão de produto, e o histórico de quem fez o quiz antes disso
 * não pode quebrar por causa dela — a alternativa seria uma página de resultado que
 * estoura para sempre, ou um card vazio que o usuário não entende.
 *
 * Recebe o catálogo por parâmetro, como `rankSports`: mantém a função pura e testável
 * contra um catálogo de mentira.
 */
export function reidratar(gravado: ResultadosGravados, catalog: readonly Sport[]): Ranking {
  const porSlug = new Map(catalog.map((sport) => [sport.slug, sport]))

  const matches = gravado.matches.flatMap(({ slug, score, reasons }) => {
    const sport = porSlug.get(slug)
    return sport ? [{ sport, score, reasons }] : []
  })

  const excluded = gravado.excluded.flatMap(({ slug, missing }) => {
    const sport = porSlug.get(slug)
    return sport ? [{ sport, missing }] : []
  })

  return { matches, excluded }
}
