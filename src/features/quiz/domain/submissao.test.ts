import { describe, expect, it } from 'vitest'

import { SPORTS } from '@/features/sports/catalog'

import { rankSports } from './match'
import { buildProfile } from './profile'
import { QUIZ_QUESTIONS } from './questions'
import { paraGravar, reidratar, type ResultadosGravados } from './submissao'

const respostas = QUIZ_QUESTIONS.map(() => 0)
const ranking = rankSports(buildProfile(respostas), SPORTS)

describe('paraGravar', () => {
  it('guarda o slug, não o esporte inteiro', () => {
    const gravado = paraGravar(ranking)

    expect(gravado.matches[0]).toEqual({
      slug: ranking.matches[0]?.sport.slug,
      score: ranking.matches[0]?.score,
      reasons: ranking.matches[0]?.reasons,
    })
    expect(JSON.stringify(gravado)).not.toContain('howToStart')
  })

  it('preserva a ordem do ranking', () => {
    expect(paraGravar(ranking).matches.map((m) => m.slug)).toEqual(
      ranking.matches.map((m) => m.sport.slug),
    )
  })

  it('sobrevive à ida e volta por JSON, que é como o banco guarda', () => {
    const gravado = paraGravar(ranking)
    expect(JSON.parse(JSON.stringify(gravado))).toEqual(gravado)
  })
})

describe('reidratar', () => {
  it('devolve o ranking idêntico ao que entrou', () => {
    expect(reidratar(paraGravar(ranking), SPORTS)).toEqual(ranking)
  })

  /**
   * O caso que justifica guardar slug: um esporte sai do catálogo por decisão de
   * produto, e o histórico de quem respondeu antes disso não pode quebrar por causa
   * dela. A submissão antiga continua legível, só sem a linha que não existe mais.
   */
  it('descarta silenciosamente slug que saiu do catálogo', () => {
    const gravado: ResultadosGravados = {
      matches: [
        { slug: 'surf', score: 80, reasons: ['outdoor'] },
        { slug: 'quadribol', score: 79, reasons: [] },
      ],
      excluded: [{ slug: 'quadribol', missing: ['sea'] }],
    }

    const reidratado = reidratar(gravado, SPORTS)

    expect(reidratado.matches.map((m) => m.sport.slug)).toEqual(['surf'])
    expect(reidratado.excluded).toEqual([])
  })

  it('não inventa esporte quando o catálogo está vazio', () => {
    expect(reidratar(paraGravar(ranking), [])).toEqual({ matches: [], excluded: [] })
  })
})
