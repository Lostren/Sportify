import {
  AXES,
  AXIS_RANGE,
  AXIS_WEIGHTS,
  type Axis,
  type AxisVector,
  type Requirement,
} from '@/features/sports/domain/axes'
import type { Sport } from '@/features/sports/domain/sport'
import type { QuizProfile } from './profile'

/** Versão do modelo, gravada em cada submissão para permitir recálculo comparativo. */
export const ALGO_VERSION = 'axes-1.0'

export type MatchResult = {
  sport: Sport
  /** 0 a 100. Proximidade real entre os vetores — não é número decorativo. */
  score: number
  /** Eixos que mais aproximaram. Alimenta o "por que esse esporte". */
  reasons: readonly Axis[]
}

export type Ranking = {
  /** Ordenado do melhor para o pior, já sem os inviáveis. */
  matches: readonly MatchResult[]
  /** Removidos por filtro rígido, com o motivo. Exibidos à parte, nunca como recomendação. */
  excluded: readonly { sport: Sport; missing: readonly Requirement[] }[]
}

/**
 * Maior distância possível: alguém no extremo oposto do esporte em TODOS os eixos.
 * Serve de denominador para o score virar uma porcentagem com significado.
 *
 * O protótipo dividia por um teto fixo de 30 que ninguém atingia, então tênis nunca
 * passava de 47% e crossfit chegava a 97% — a porcentagem media o viés, não a afinidade.
 */
const MAX_DISTANCE = Math.sqrt(
  AXES.reduce((sum, axis) => sum + AXIS_WEIGHTS[axis] * (AXIS_RANGE.max - AXIS_RANGE.min) ** 2, 0),
)

function weightedDistance(profile: AxisVector, sport: Record<Axis, number>): number {
  const sum = AXES.reduce((acc, axis) => {
    const delta = profile[axis] - sport[axis]
    return acc + AXIS_WEIGHTS[axis] * delta * delta
  }, 0)
  return Math.sqrt(sum)
}

/** Os eixos em que a pessoa e o esporte mais se encontraram. */
function explain(profile: AxisVector, sport: Record<Axis, number>): Axis[] {
  return [...AXES]
    .map((axis) => ({ axis, delta: Math.abs(profile[axis] - sport[axis]) }))
    .filter(({ delta }) => delta <= 1)
    .sort((a, b) => a.delta - b.delta || a.axis.localeCompare(b.axis))
    .slice(0, 2)
    .map(({ axis }) => axis)
}

function missingRequirements(sport: Sport, available: readonly Requirement[]): Requirement[] {
  return sport.requires.filter((requirement) => !available.includes(requirement))
}

export function rankSports(profile: QuizProfile, catalog: readonly Sport[]): Ranking {
  const matches: MatchResult[] = []
  const excluded: { sport: Sport; missing: readonly Requirement[] }[] = []

  for (const sport of catalog) {
    const missing = missingRequirements(sport, profile.available)
    if (missing.length > 0) {
      excluded.push({ sport, missing })
      continue
    }

    const distance = weightedDistance(profile.axes, sport.axes)
    matches.push({
      sport,
      score: Math.round((1 - distance / MAX_DISTANCE) * 100),
      reasons: explain(profile.axes, sport.axes),
    })
  }

  // Desempate por slug mantém o ranking determinístico — mesma resposta, mesmo resultado,
  // sempre. É o que torna os testes de invariante possíveis.
  matches.sort((a, b) => b.score - a.score || a.sport.slug.localeCompare(b.sport.slug))
  excluded.sort((a, b) => a.sport.slug.localeCompare(b.sport.slug))

  return { matches, excluded }
}
