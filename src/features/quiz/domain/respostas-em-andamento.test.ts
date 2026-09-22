import { describe, expect, it } from 'vitest'

import { QUIZ_QUESTIONS } from './questions'
import {
  desserializar,
  jaForamEnviadas,
  passoParaRetomar,
  respostasEmBranco,
  serializar,
} from './respostas-em-andamento'

const TOTAL = QUIZ_QUESTIONS.length

/** Um quiz respondido até a pergunta `ate` (exclusive), sempre na primeira opção. */
function respondidoAte(ate: number) {
  return QUIZ_QUESTIONS.map((_, indice) => (indice < ate ? 0 : null))
}

describe('serializar e desserializar', () => {
  it('fazem a viagem de ida e volta sem perder nada', () => {
    const respostas = QUIZ_QUESTIONS.map((pergunta, indice) =>
      indice % 3 === 0 ? null : pergunta.options.length - 1,
    )

    expect(desserializar(serializar(respostas))).toEqual(respostas)
  })

  it('guardam pelo id da pergunta, e não pela posição', () => {
    const primeira = QUIZ_QUESTIONS[0]!
    const texto = serializar([1, ...Array.from({ length: TOTAL - 1 }, () => null)])

    expect(JSON.parse(texto)).toEqual({ [primeira.id]: 1 })
  })

  it.each([
    ['nada guardado', null],
    ['texto vazio', ''],
    ['JSON quebrado', '{"q1":'],
    ['lista em vez de objeto', '[0,1,2]'],
    ['número solto', '3'],
  ])('%s vira quiz em branco', (_caso, texto) => {
    expect(desserializar(texto)).toEqual(respostasEmBranco())
  })

  it('descarta opção fora da faixa, não inteira ou de outro tipo', () => {
    const [a, b, c, d] = QUIZ_QUESTIONS

    const texto = JSON.stringify({
      [a!.id]: a!.options.length,
      [b!.id]: -1,
      [c!.id]: 0.5,
      [d!.id]: '0',
      'pergunta-que-nao-existe': 0,
    })

    expect(desserializar(texto)).toEqual(respostasEmBranco())
  })
})

describe('passoParaRetomar', () => {
  it('retoma na primeira pergunta sem resposta', () => {
    expect(passoParaRetomar(respostasEmBranco())).toBe(0)
    expect(passoParaRetomar(respondidoAte(3))).toBe(3)
  })

  it('pula para a primeira em branco mesmo com respostas depois dela', () => {
    const respostas = respondidoAte(TOTAL).map((opcao, indice) => (indice === 2 ? null : opcao))

    expect(passoParaRetomar(respostas)).toBe(2)
  })

  it('com tudo respondido, fica na última, onde está o envio', () => {
    expect(passoParaRetomar(respondidoAte(TOTAL))).toBe(TOTAL - 1)
  })
})

describe('jaForamEnviadas', () => {
  const enviadas = QUIZ_QUESTIONS.map(() => 0)

  it('reconhece as respostas de uma submissão gravada', () => {
    expect(jaForamEnviadas(respondidoAte(TOTAL), enviadas)).toBe(true)
  })

  it('não confunde um quiz começado depois do envio', () => {
    expect(jaForamEnviadas(respondidoAte(TOTAL - 1), enviadas)).toBe(false)
    expect(jaForamEnviadas(respostasEmBranco(), enviadas)).toBe(false)
  })

  it('não confunde respostas diferentes', () => {
    const outras = respondidoAte(TOTAL).map((opcao, indice) => (indice === 5 ? 1 : opcao))

    expect(jaForamEnviadas(outras, enviadas)).toBe(false)
  })
})
