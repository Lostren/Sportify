import { describe, expect, it } from 'vitest'

import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'

import { lerFormulario } from './formulario'
import { appsScript, SECOES } from './google-forms'

const itens = SECOES.flatMap((s) => s.itens)

describe('formulário do Google Forms', () => {
  it('o leitor do CSV acha todas as colunas nos títulos gerados', () => {
    const cabecalho = ['Carimbo de data/hora', ...itens.map((i) => i.titulo)]
    expect(lerFormulario([cabecalho]).colunasComProblema).toEqual([])
  })

  it('o quiz sai idêntico ao código, na mesma ordem', () => {
    const quiz = SECOES.find((s) => s.id === 'quiz')?.itens ?? []
    expect(quiz.map((i) => [i.titulo, i.opcoes])).toEqual(
      QUIZ_QUESTIONS.map((q) => [q.prompt, q.options.map((o) => o.text)]),
    )
  })

  it('todo desvio aponta para uma seção que existe, a partir de uma opção que existe', () => {
    const ids = new Set(SECOES.map((s) => s.id))
    for (const item of itens.filter((i) => i.desvio)) {
      for (const [opcao, alvo] of Object.entries(item.desvio ?? {})) {
        expect(item.opcoes).toContain(opcao)
        expect(alvo === 'ENVIAR' || ids.has(alvo)).toBe(true)
      }
    }
  })

  it('nenhum título se repete', () => {
    const titulos = itens.map((i) => i.titulo)
    expect(new Set(titulos).size).toBe(titulos.length)
  })

  it('o Apps Script carrega a definição inteira', () => {
    const codigo = appsScript()
    const json = codigo.slice(codigo.indexOf('var DEF = ') + 10, codigo.indexOf(';\n\nfunction'))
    expect(JSON.parse(json).secoes).toEqual(JSON.parse(JSON.stringify(SECOES)))
  })
})
