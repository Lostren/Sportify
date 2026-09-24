import { describe, expect, it } from 'vitest'

import { QUIZ_QUESTIONS } from './domain/questions'
import { ESPORTE_DA_PERGUNTA, fotoDaPergunta } from './fotos-das-perguntas'

describe('fotos das perguntas', () => {
  it('toda pergunta tem foto', () => {
    expect(QUIZ_QUESTIONS.filter((q) => !fotoDaPergunta(q.id)).map((q) => q.id)).toEqual([])
  })

  it('toda entrada do mapa é de uma pergunta que existe', () => {
    const ids = QUIZ_QUESTIONS.map((q) => q.id)
    expect(Object.keys(ESPORTE_DA_PERGUNTA).filter((id) => !ids.includes(id))).toEqual([])
  })

  it('nenhuma foto se repete entre perguntas', () => {
    const esportes = Object.values(ESPORTE_DA_PERGUNTA)
    expect(new Set(esportes).size).toBe(esportes.length)
  })
})
