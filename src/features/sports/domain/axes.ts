/**
 * Os eixos do modelo de match.
 *
 * O protótipo atribuía pontos soltos por opção de resposta. Isso produziu um viés
 * severo — 4 esportes concentravam 77,7% dos resultados e ciclismo era matematicamente
 * inalcançável. Aqui, esporte e pessoa são descritos no MESMO vocabulário, e o match é
 * a proximidade entre os dois vetores.
 *
 * PROVISÓRIO: esta lista deve mudar depois das entrevistas com o público-alvo
 * (ver docs/product-brief.md §11). Acrescentar um eixo é adicionar uma entrada aqui,
 * um número em cada esporte do catálogo e ao menos uma pergunta que o meça — os testes
 * de invariante apontam o que ficou faltando.
 */

export const AXES = [
  'social',
  'intensity',
  'learningCurve',
  'outdoor',
  'structure',
  'sessionLength',
] as const

export type Axis = (typeof AXES)[number]

/** Toda posição num eixo vai de 1 a 5. */
export type AxisValue = 1 | 2 | 3 | 4 | 5

export type AxisVector = Record<Axis, number>

export const AXIS_RANGE = { min: 1, max: 5 } as const

/** Ponto neutro, usado quando nenhuma resposta informou o eixo. */
export const AXIS_NEUTRAL = 3

type AxisMeta = {
  /** Rótulo curto, para UI. */
  label: string
  /** O que significa estar no extremo baixo (1). */
  low: string
  /** O que significa estar no extremo alto (5). */
  high: string
}

export const AXIS_META: Record<Axis, AxisMeta> = {
  social: {
    label: 'Convívio',
    low: 'sozinho, no meu ritmo',
    high: 'quanto mais gente, melhor',
  },
  intensity: {
    label: 'Intensidade',
    low: 'leve e constante',
    high: 'explosivo e exaustivo',
  },
  learningCurve: {
    label: 'Curva de aprendizado',
    low: 'quero participar hoje',
    high: 'topo meses até fluir',
  },
  outdoor: {
    label: 'Ambiente',
    low: 'espaço fechado',
    high: 'ao ar livre e natureza',
  },
  structure: {
    label: 'Estrutura',
    low: 'livre, sem plano',
    high: 'programa e progressão',
  },
  sessionLength: {
    label: 'Duração',
    low: 'até 40 minutos',
    high: 'mais de 2 horas',
  },
}

/**
 * Peso de cada eixo na distância final.
 *
 * Não são iguais de propósito: errar o convívio ("te mandei pra uma pelada e você
 * queria ficar sozinho") arruína a recomendação, enquanto errar a duração é um
 * inconveniente contornável. Números provisórios, a calibrar com o feedback real.
 */
export const AXIS_WEIGHTS: Record<Axis, number> = {
  social: 1.3,
  intensity: 1.1,
  learningCurve: 1.0,
  outdoor: 1.1,
  structure: 0.8,
  sessionLength: 0.7,
}

/**
 * Requisitos são filtros rígidos, não eixos. Um eixo diz "você prefere menos disso";
 * um requisito diz "isto é inviável pra você" — e nesse caso o esporte não deve
 * aparecer como recomendação, por melhor que seja o encaixe nos eixos.
 */
export const REQUIREMENTS = ['sea'] as const

export type Requirement = (typeof REQUIREMENTS)[number]

export const REQUIREMENT_META: Record<Requirement, { label: string; missing: string }> = {
  sea: {
    label: 'Acesso ao mar',
    missing: 'Precisa de praia ou mar por perto, o que não encaixa na sua rotina hoje.',
  },
}
