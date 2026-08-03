import {
  AXES,
  AXIS_NEUTRAL,
  AXIS_RANGE,
  type Axis,
  type AxisVector,
  type Requirement,
} from '@/features/sports/domain/axes'
import { QUIZ_QUESTIONS } from './questions'

/**
 * Correção de contraste.
 *
 * Tirar a média de várias leituras do mesmo eixo puxa todo mundo para o meio da escala
 * — é regressão à média, puro efeito aritmético, não preferência real da pessoa. Sem
 * corrigir isso, os perfis se amontoam no centro do espaço e o esporte que por acaso
 * estiver mais perto do centro vence uma fatia desproporcional dos casos (na primeira
 * medição, tênis levava 24,5% de todos os resultados possíveis).
 *
 * A expansão devolve a amplitude que a pessoa de fato expressou. Quem respondeu no
 * extremo continua no extremo; quem respondeu contraditoriamente continua no meio.
 */
const PROFILE_CONTRAST = 1.5

const clamp = (value: number) => Math.min(AXIS_RANGE.max, Math.max(AXIS_RANGE.min, value))

/** Índice da opção escolhida em cada pergunta, na ordem de QUIZ_QUESTIONS. */
export type Answers = readonly number[]

export type QuizProfile = {
  /** Posição da pessoa em cada eixo. */
  axes: AxisVector
  /** O que a pessoa TEM disponível (ex.: acesso ao mar). */
  available: readonly Requirement[]
}

export function isComplete(answers: Answers): boolean {
  if (answers.length !== QUIZ_QUESTIONS.length) return false
  return QUIZ_QUESTIONS.every((question, i) => {
    const choice = answers[i]
    return choice !== undefined && choice >= 0 && choice < question.options.length
  })
}

/**
 * Converte respostas no vetor da pessoa.
 *
 * Eixos medidos por mais de uma pergunta viram MÉDIA, não soma. Essa única decisão
 * é o que impede o bug do protótipo, onde perguntas duplicadas dobravam silenciosamente
 * o peso de dois eixos. Perguntar duas vezes aumenta a confiança na leitura, não a
 * importância do eixo — o peso é declarado uma vez só, em AXIS_WEIGHTS.
 */
export function buildProfile(answers: Answers): QuizProfile {
  const collected = Object.fromEntries(AXES.map((axis) => [axis, [] as number[]])) as Record<
    Axis,
    number[]
  >
  const available = new Set<Requirement>()

  QUIZ_QUESTIONS.forEach((question, index) => {
    const choice = answers[index]
    if (choice === undefined) return

    const option = question.options[choice]
    if (!option) return

    if (option.contributes) {
      for (const axis of AXES) {
        const value = option.contributes[axis]
        if (value !== undefined) collected[axis].push(value)
      }
    }

    for (const requirement of option.grants ?? []) {
      available.add(requirement)
    }
  })

  const axes = Object.fromEntries(
    AXES.map((axis) => {
      const values = collected[axis]
      const mean =
        values.length > 0 ? values.reduce((sum, v) => sum + v, 0) / values.length : AXIS_NEUTRAL
      return [axis, clamp(AXIS_NEUTRAL + (mean - AXIS_NEUTRAL) * PROFILE_CONTRAST)]
    }),
  ) as AxisVector

  return { axes, available: [...available] }
}
