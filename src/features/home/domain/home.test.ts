import { describe, expect, it } from 'vitest'

import type { Ranking } from '@/features/quiz/domain/match'
import { findSport } from '@/features/sports/catalog'
import type { Sport } from '@/features/sports/domain/sport'

import {
  esporteAtivo,
  esportesDoResultado,
  frasePorQueCombina,
  linhaDeContexto,
  rotuloDaPosicao,
  rotuloDeGrupos,
  rotuloDoResultado,
  situacaoDaVisita,
} from './home'

function esporte(slug: string): Sport {
  const encontrado = findSport(slug)
  if (!encontrado) throw new Error(`esporte ${slug} fora do catálogo`)
  return encontrado
}

const RANKING: Ranking = {
  matches: [
    { sport: esporte('corrida'), score: 81, reasons: ['social', 'outdoor'] },
    { sport: esporte('ciclismo'), score: 77, reasons: ['intensity'] },
    { sport: esporte('escalada'), score: 70, reasons: [] },
    { sport: esporte('yoga'), score: 64, reasons: ['sessionLength'] },
  ],
  excluded: [{ sport: esporte('surf'), missing: ['sea'] }],
}

describe('esportesDoResultado', () => {
  it('põe o ranking na ordem e os excluídos no fim, sem porcentagem e com o motivo', () => {
    const todos = esportesDoResultado(RANKING)

    expect(todos.map(({ esporte }) => esporte.slug)).toEqual([
      'corrida',
      'ciclismo',
      'escalada',
      'yoga',
      'surf',
    ])
    expect(todos.map(({ posicao }) => posicao)).toEqual([1, 2, 3, 4, null])
    expect(todos[0]).toMatchObject({ porcentagem: 81, pontos: ['Convívio', 'Ambiente'] })
    expect(todos.at(-1)).toMatchObject({
      porcentagem: null,
      motivo: 'Precisa de praia ou mar por perto, o que não encaixa na sua rotina hoje.',
    })
  })
})

describe('esporteAtivo', () => {
  it('é o gravado na conta, quando ele está no resultado', () => {
    expect(esporteAtivo(RANKING, 'yoga')).toMatchObject({ posicao: 4, porcentagem: 64 })
  })

  it('pode ser um esporte que o quiz tirou por requisito', () => {
    expect(esporteAtivo(RANKING, 'surf')).toMatchObject({ posicao: null })
  })

  it.each([
    ['sem escolha gravada', null],
    ['com a leitura da escolha falhando (também chega nulo)', null],
    ['com um slug que o resultado não conhece', 'quadribol'],
  ])('%s, é o 1º lugar', (_caso, gravado) => {
    expect(esporteAtivo(RANKING, gravado)?.esporte.slug).toBe('corrida')
  })

  it('é nulo só quando o resultado não tem esporte nenhum', () => {
    expect(esporteAtivo({ matches: [], excluded: [] }, null)).toBeNull()
  })
})

describe('situacaoDaVisita', () => {
  it('esporte ativo diferente do 1º é troca da pessoa, em qualquer visita', () => {
    for (const resultadoJaVisto of [true, false]) {
      for (const temResultadoAnterior of [true, false]) {
        expect(
          situacaoDaVisita({ ativoEhOPrimeiro: false, resultadoJaVisto, temResultadoAnterior }),
        ).toBe('trocado')
      }
    }
  })

  it('resultado que a home já mostrou é volta', () => {
    expect(
      situacaoDaVisita({
        ativoEhOPrimeiro: true,
        resultadoJaVisto: true,
        temResultadoAnterior: true,
      }),
    ).toBe('volta')
  })

  it('resultado novo com outro antes é quiz refeito; sem outro antes, primeira visita', () => {
    expect(
      situacaoDaVisita({
        ativoEhOPrimeiro: true,
        resultadoJaVisto: false,
        temResultadoAnterior: true,
      }),
    ).toBe('refeito')
    expect(
      situacaoDaVisita({
        ativoEhOPrimeiro: true,
        resultadoJaVisto: false,
        temResultadoAnterior: false,
      }),
    ).toBe('primeira')
  })
})

describe('textos', () => {
  it('a linha de contexto usa os textos do brief', () => {
    expect(linhaDeContexto('primeira', 'Corrida')).toBe(
      'Seu esporte, pelo quiz, é Corrida. Veja por onde começar.',
    )
    expect(linhaDeContexto('volta', 'Corrida')).toBe('Seu esporte continua sendo Corrida.')
    expect(linhaDeContexto('trocado', 'Yoga')).toBe('Você está explorando Yoga.')
    expect(linhaDeContexto('refeito', 'Ciclismo')).toBe(
      'Seu esporte agora é Ciclismo, o 1º do seu novo resultado.',
    )
  })

  it('o porquê junta os pontos em minúsculas, e some sem ponto', () => {
    expect(frasePorQueCombina(['Convívio', 'Ambiente'])).toBe(
      'Bate com você em convívio e ambiente.',
    )
    expect(frasePorQueCombina(['Duração'])).toBe('Bate com você em duração.')
    expect(frasePorQueCombina([])).toBeNull()
  })

  it('posição e grupos', () => {
    expect(rotuloDaPosicao(4)).toBe('4º no seu resultado')
    expect(rotuloDeGrupos(1)).toBe('1 grupo')
    expect(rotuloDeGrupos(3)).toBe('3 grupos')
  })
})

describe('rotuloDoResultado', () => {
  const agora = new Date('2026-09-24T15:00:00Z')

  it('escreve o dia e o mês, sem o ano corrente', () => {
    expect(rotuloDoResultado('2026-09-03T15:00:00Z', agora)).toBe('Resultado de 3 de setembro')
  })

  it('usa o dia da Grande Vitória, e não o de UTC', () => {
    // 01h de 4/9 em UTC ainda é 22h de 3/9 em Vitória.
    expect(rotuloDoResultado('2026-09-04T01:00:00Z', agora)).toBe('Resultado de 3 de setembro')
  })

  it('põe o ano quando não é o corrente', () => {
    expect(rotuloDoResultado('2025-12-20T15:00:00Z', agora)).toBe(
      'Resultado de 20 de dezembro de 2025',
    )
  })
})
