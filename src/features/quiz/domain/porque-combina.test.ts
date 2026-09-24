import { describe, expect, it } from 'vitest'

import { SPORTS } from '@/features/sports/catalog'
import { AXES, type AxisVector } from '@/features/sports/domain/axes'

import { rankSports } from './match'
import { buildProfile } from './profile'
import { QUIZ_QUESTIONS } from './questions'
import { listaEmPortugues, osPontosMedidos, porQueCombina } from './porque-combina'

const surf = SPORTS.find((esporte) => esporte.slug === 'surf')!

/** Um perfil que é o próprio surf, com a curva de aprendizado no extremo oposto. */
const perfilDeSurfista: AxisVector = { ...surf.axes, learningCurve: 1 }

describe('porQueCombina', () => {
  it('fala dos encontros na ordem do match, em palavras do quiz', () => {
    const resultado = porQueCombina(
      { sport: surf, score: 80, reasons: ['outdoor', 'social'] },
      perfilDeSurfista,
    )

    expect(resultado.resumo).toBe('Bate com você em ambiente e convívio.')
    expect(resultado.resumoCurto).toBe('Bate em ambiente e convívio')
    expect(resultado.encontros.map((ponto) => ponto.ponto)).toEqual(['Ambiente', 'Convívio'])
    expect(resultado.encontros[0]?.texto).toBe(
      'Você quer ar livre e natureza, e Surf acontece ao ar livre.',
    )
  })

  it('aponta com honestidade o ponto em que mais se afastam', () => {
    const resultado = porQueCombina(
      { sport: surf, score: 80, reasons: ['outdoor', 'social'] },
      perfilDeSurfista,
    )

    expect(resultado.afasta).toEqual({
      eixo: 'learningCurve',
      ponto: 'Curva de aprendizado',
      texto: 'Você quer participar já na primeira vez, e Surf costuma pedir meses até fluir.',
    })
  })

  it('não inventa afastamento quando todos os pontos ficam perto', () => {
    const resultado = porQueCombina(
      { sport: surf, score: 99, reasons: ['outdoor', 'social'] },
      { ...surf.axes },
    )

    expect(resultado.afasta).toBeNull()
  })

  it('sem nenhum ponto em cheio, não escreve um resumo vazio', () => {
    const resultado = porQueCombina({ sport: surf, score: 40, reasons: [] }, perfilDeSurfista)

    expect(resultado.resumo).toBeNull()
    expect(resultado.resumoCurto).toBeNull()
    expect(resultado.encontros).toHaveLength(0)
  })

  it('toda frase termina em ponto e começa em maiúscula, em qualquer resposta', () => {
    // Uma amostra das respostas possíveis: cada opção de cada pergunta, as outras na primeira.
    for (const [indice, pergunta] of QUIZ_QUESTIONS.entries()) {
      for (const opcao of pergunta.options.keys()) {
        const respostas = QUIZ_QUESTIONS.map((_, i) => (i === indice ? opcao : 0))
        const perfil = buildProfile(respostas)

        for (const match of rankSports(perfil, SPORTS).matches.slice(0, 3)) {
          const { encontros, afasta } = porQueCombina(match, perfil.axes)

          for (const { texto } of [...encontros, ...(afasta ? [afasta] : [])]) {
            expect(texto).toMatch(/^[A-ZÀ-Ú].*\.$/)
            expect(texto).not.toContain('{e}')
            expect(texto).toContain(match.sport.name)
          }
        }
      }
    }
  })
})

describe('osPontosMedidos', () => {
  it('nomeia os seis pontos, sem esquecer nenhum eixo', () => {
    expect(osPontosMedidos()).toBe(
      'convívio, intensidade, curva de aprendizado, ambiente, estrutura e duração',
    )
    expect(osPontosMedidos().split(/, | e /)).toHaveLength(AXES.length)
  })
})

describe('listaEmPortugues', () => {
  it('junta com vírgula e "e"', () => {
    expect(listaEmPortugues([])).toBe('')
    expect(listaEmPortugues(['a'])).toBe('a')
    expect(listaEmPortugues(['a', 'b'])).toBe('a e b')
    expect(listaEmPortugues(['a', 'b', 'c'])).toBe('a, b e c')
  })
})
