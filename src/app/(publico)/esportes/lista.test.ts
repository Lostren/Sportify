import { describe, expect, it } from 'vitest'

import { rankSports } from '@/features/quiz/domain/match'
import { buildProfile } from '@/features/quiz/domain/profile'
import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'
import { SPORTS, findSport } from '@/features/sports/catalog'
import type { AxisVector } from '@/features/sports/domain/axes'

import { montarLista, porQueCombina, type Leitura } from './lista'

/** As respostas de quem escolhe a mesma opção em toda pergunta. */
function respostas(escolha: number) {
  return QUIZ_QUESTIONS.map((pergunta) => Math.min(escolha, pergunta.options.length - 1))
}

function leituraDe(escolha: number, ativo: string | null = null): Leitura {
  const perfil = buildProfile(respostas(escolha))
  return { tipo: 'ranking', perfil: perfil.axes, ranking: rankSports(perfil, SPORTS), ativo }
}

const NEUTRO: AxisVector = {
  social: 3,
  intensity: 3,
  learningCurve: 3,
  outdoor: 3,
  structure: 3,
  sessionLength: 3,
}

describe('porQueCombina', () => {
  it('com eixos próximos, é a frase do resultado', () => {
    expect(porQueCombina(NEUTRO, findSport('volei')!, ['social', 'intensity'])).toBe(
      'Bate com você em convívio e intensidade.',
    )
  })

  it('sem eixos próximos, nomeia os dois mais distantes', () => {
    const esporte = {
      axes: {
        social: 5,
        intensity: 1,
        learningCurve: 4,
        outdoor: 3,
        structure: 3,
        sessionLength: 3,
      },
    } as const

    expect(porQueCombina(NEUTRO, esporte, [])).toBe(
      'Combina menos com você: fica longe do que você respondeu em convívio e intensidade.',
    )
  })

  it('no empate de distância, sai sempre a mesma frase, na ordem dos eixos', () => {
    const esporte = {
      axes: {
        social: 3,
        intensity: 3,
        learningCurve: 1,
        outdoor: 3,
        structure: 5,
        sessionLength: 1,
      },
    } as const

    expect(porQueCombina(NEUTRO, esporte, [])).toBe(
      'Combina menos com você: fica longe do que você respondeu em curva de aprendizado e estrutura.',
    )
  })
})

describe('montarLista', () => {
  it('com ranking, mostra os 20 na ordem dele, com posição e porcentagem', () => {
    const leitura = leituraDe(0)
    const lista = montarLista(leitura)

    expect(lista).toHaveLength(SPORTS.length)
    if (leitura.tipo !== 'ranking') throw new Error('leitura sem ranking')

    const ranqueados = lista.filter((item) => item.fora === null)
    expect(ranqueados.map((item) => item.esporte.slug)).toEqual(
      leitura.ranking.matches.map((match) => match.sport.slug),
    )
    expect(ranqueados.map((item) => item.posicao)).toEqual(ranqueados.map((_, i) => i + 1))
    expect(ranqueados.every((item) => item.porcentagem !== null && item.porque !== null)).toBe(true)
    expect(lista.filter((item) => item.destaque)).toHaveLength(3)
  })

  it('os que ficaram de fora vêm no fim, sem posição, porcentagem nem porquê', () => {
    // A terceira opção do "mar" é "Não, não seria realista pra mim".
    const lista = montarLista(leituraDe(2))
    const deFora = lista.filter((item) => item.fora !== null)

    expect(deFora.map((item) => item.esporte.slug)).toEqual([
      'kitesurf',
      'skimboard',
      'stand-up-paddle',
      'surf',
    ])
    expect(lista.slice(-deFora.length)).toEqual(deFora)
    for (const item of deFora) {
      expect(item).toMatchObject({ posicao: null, porcentagem: null, porque: null })
      expect(item.fora).toEqual(['sea'])
    }
  })

  it('marca só o esporte ativo', () => {
    const lista = montarLista(leituraDe(0, 'yoga'))

    expect(lista.filter((item) => item.ativo).map((item) => item.esporte.slug)).toEqual(['yoga'])
  })

  it('sem resultado, a ordem é alfabética e nada tem porcentagem', () => {
    const lista = montarLista({ tipo: 'sem-resultado' })
    const nomes = lista.map((item) => item.esporte.name)

    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')))
    expect(lista).toHaveLength(SPORTS.length)
    expect(lista.every((item) => item.posicao === null && item.porcentagem === null)).toBe(true)
    expect(lista.some((item) => item.ativo || item.destaque)).toBe(false)
  })

  it('no erro, a ordem é alfabética e o esporte ativo continua marcado', () => {
    const lista = montarLista({ tipo: 'erro', ativo: 'surf' })

    expect(lista[0]!.esporte.slug).toBe('basquete')
    expect(lista.filter((item) => item.ativo).map((item) => item.esporte.slug)).toEqual(['surf'])
    expect(lista.every((item) => item.porque === null)).toBe(true)
  })

  it('um esporte que o resultado não conhece entra sem posição, e nenhum some', () => {
    const leitura = leituraDe(0)
    if (leitura.tipo !== 'ranking') throw new Error('leitura sem ranking')

    const semYoga: Leitura = {
      ...leitura,
      ranking: {
        ...leitura.ranking,
        matches: leitura.ranking.matches.filter((match) => match.sport.slug !== 'yoga'),
      },
    }
    const lista = montarLista(semYoga)
    const yoga = lista.find((item) => item.esporte.slug === 'yoga')

    expect(lista).toHaveLength(SPORTS.length)
    expect(yoga).toMatchObject({ posicao: null, porcentagem: null, fora: null })
  })
})
