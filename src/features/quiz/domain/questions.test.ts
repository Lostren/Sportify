import { describe, expect, it } from 'vitest'
import { AXES, type Axis } from '@/features/sports/domain/axes'
import { QUIZ_QUESTIONS } from './questions'

const fingerprint = (question: (typeof QUIZ_QUESTIONS)[number]) =>
  JSON.stringify(question.options.map((option) => [option.contributes ?? {}, option.grants ?? []]))

describe('perguntas do quiz', () => {
  it('tem ids únicos', () => {
    const ids = QUIZ_QUESTIONS.map((question) => question.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  /**
   * O protótipo tinha Q1 idêntica a Q2 e Q3 idêntica a Q8 — 10 perguntas medindo 8
   * coisas, com dois eixos silenciosamente contados em dobro. Este teste existe
   * exatamente por causa disso.
   */
  it('não tem duas perguntas com as mesmas contribuições', () => {
    const seen = new Map<string, string>()
    for (const question of QUIZ_QUESTIONS) {
      const key = fingerprint(question)
      const twin = seen.get(key)
      expect(twin, `"${question.id}" e "${twin}" são a mesma pergunta disfarçada`).toBeUndefined()
      seen.set(key, question.id)
    }
  })

  it('dá pelo menos duas opções por pergunta, todas com texto', () => {
    for (const question of QUIZ_QUESTIONS) {
      expect(question.options.length, question.id).toBeGreaterThanOrEqual(2)
      for (const option of question.options) {
        expect(option.text.length, question.id).toBeGreaterThan(0)
      }
    }
  })

  it('mede todos os eixos declarados', () => {
    const measured = new Set<Axis>()
    for (const question of QUIZ_QUESTIONS) {
      for (const option of question.options) {
        for (const axis of Object.keys(option.contributes ?? {}) as Axis[]) {
          measured.add(axis)
        }
      }
    }
    const unmeasured = AXES.filter((axis) => !measured.has(axis))
    expect(unmeasured, `eixos sem nenhuma pergunta que os meça: ${unmeasured.join(', ')}`).toEqual(
      [],
    )
  })

  /**
   * Uma pergunta precisa discriminar. Se todas as opções empurram o mesmo eixo para
   * o mesmo valor, ela ocupa espaço na tela sem informar nada.
   */
  it('tem opções que se diferenciam entre si', () => {
    for (const question of QUIZ_QUESTIONS) {
      const signatures = question.options.map((option) =>
        JSON.stringify([option.contributes ?? {}, option.grants ?? []]),
      )
      expect(new Set(signatures).size, `"${question.id}" tem opções equivalentes`).toBe(
        signatures.length,
      )
    }
  })
})
