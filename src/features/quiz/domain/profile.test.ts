import { describe, expect, it } from 'vitest'

import { AXIS_NEUTRAL, AXIS_RANGE } from '@/features/sports/domain/axes'

import { buildProfile, isComplete } from './profile'
import { QUIZ_QUESTIONS } from './questions'

/** Respostas com escolhas nomeadas por pergunta; o resto fica na primeira opção. */
function responder(escolhas: Record<string, number> = {}) {
  return QUIZ_QUESTIONS.map((pergunta) => escolhas[pergunta.id] ?? 0)
}

const indiceDe = (id: string) => QUIZ_QUESTIONS.findIndex((pergunta) => pergunta.id === id)

/**
 * `isComplete` é a única checagem de faixa que existe: o esquema Zod da action delega
 * a ela em vez de repetir quantas opções cada pergunta tem. Por isso os casos hostis
 * abaixo importam — cada um deles chega de verdade num POST forjado.
 */
describe('isComplete', () => {
  it('aceita um índice válido para cada pergunta', () => {
    expect(isComplete(responder())).toBe(true)
  })

  it('recusa array curto, longo ou vazio', () => {
    expect(isComplete([])).toBe(false)
    expect(isComplete(responder().slice(0, -1))).toBe(false)
    expect(isComplete([...responder(), 0])).toBe(false)
  })

  it('recusa índice fora da faixa de opções da pergunta', () => {
    const respostas = responder()
    respostas[0] = QUIZ_QUESTIONS[0]!.options.length
    expect(isComplete(respostas)).toBe(false)
  })

  it('recusa índice negativo e NaN', () => {
    const negativo = responder()
    negativo[0] = -1
    expect(isComplete(negativo)).toBe(false)

    // É o que `Number.parseInt('')` produz — o formato de uma pergunta sem resposta.
    const vazio = responder()
    vazio[0] = Number.NaN
    expect(isComplete(vazio)).toBe(false)
  })
})

describe('buildProfile', () => {
  it('mantém todo eixo dentro da escala', () => {
    for (const escolha of [0, 1, 2]) {
      const perfil = buildProfile(
        QUIZ_QUESTIONS.map((p) => Math.min(escolha, p.options.length - 1)),
      )

      for (const valor of Object.values(perfil.axes)) {
        expect(valor).toBeGreaterThanOrEqual(AXIS_RANGE.min)
        expect(valor).toBeLessThanOrEqual(AXIS_RANGE.max)
      }
    }
  })

  /**
   * A regra que o protótipo violava: eixo medido por mais de uma pergunta é MÉDIA,
   * nunca soma. Lá, duas perguntas idênticas dobravam o peso de dois eixos em silêncio.
   * `convivio` e `motivacao` medem social; respostas opostas têm que se anular.
   */
  it('tira média entre perguntas que medem o mesmo eixo', () => {
    const contraditorio = buildProfile(responder({ convivio: 0, motivacao: 2, objetivo: 0 }))
    expect(contraditorio.axes.social).toBeCloseTo(AXIS_NEUTRAL)
  })

  it('preserva o extremo de quem respondeu no extremo', () => {
    const sozinho = buildProfile(responder({ convivio: 0, motivacao: 0, objetivo: 0 }))
    const acompanhado = buildProfile(responder({ convivio: 2, motivacao: 2, objetivo: 2 }))

    expect(sozinho.axes.social).toBe(AXIS_RANGE.min)
    expect(acompanhado.axes.social).toBe(AXIS_RANGE.max)
  })

  it('coleta o requisito que a resposta libera, e só ela', () => {
    const perto = buildProfile(responder({ mar: 0 }))
    const longe = buildProfile(responder({ mar: 2 }))

    expect(perto.available).toContain('sea')
    expect(longe.available).toEqual([])
  })

  it('ignora resposta ausente em vez de estourar', () => {
    const incompleto = responder()
    incompleto[indiceDe('mar')] = 99

    expect(() => buildProfile(incompleto)).not.toThrow()
    expect(buildProfile(incompleto).available).toEqual([])
  })
})
