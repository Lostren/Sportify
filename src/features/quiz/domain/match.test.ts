import { describe, expect, it } from 'vitest'
import { AXES, type AxisVector } from '@/features/sports/domain/axes'
import { SPORTS } from '@/features/sports/catalog'
import { QUIZ_QUESTIONS } from './questions'
import { buildProfile, type Answers } from './profile'
import { rankSports } from './match'

/** Todas as respostas possíveis — 3^10 = 59.049 combinações. */
function everyAnswerCombination(): Answers[] {
  const all: Answers[] = []
  const walk = (index: number, current: number[]) => {
    const question = QUIZ_QUESTIONS[index]
    if (!question) {
      all.push([...current])
      return
    }
    for (let option = 0; option < question.options.length; option++) {
      current.push(option)
      walk(index + 1, current)
      current.pop()
    }
  }
  walk(0, [])
  return all
}

/** Quantas vezes cada esporte é o match #1, sobre todas as combinações. */
function winnerDistribution(): { total: number; wins: Map<string, number> } {
  const wins = new Map(SPORTS.map((sport) => [sport.slug, 0]))
  const combinations = everyAnswerCombination()

  for (const answers of combinations) {
    const winner = rankSports(buildProfile(answers), SPORTS).matches[0]
    if (winner) wins.set(winner.sport.slug, (wins.get(winner.sport.slug) ?? 0) + 1)
  }

  return { total: combinations.length, wins }
}

const distribution = winnerDistribution()

describe('cálculo do match', () => {
  it('é determinístico', () => {
    const answers = [0, 1, 2, 0, 1, 2, 0, 1, 2, 0]
    const first = rankSports(buildProfile(answers), SPORTS)
    const second = rankSports(buildProfile(answers), SPORTS)
    expect(first.matches.map((m) => [m.sport.slug, m.score])).toEqual(
      second.matches.map((m) => [m.sport.slug, m.score]),
    )
  })

  it('mantém o score entre 0 e 100', () => {
    for (const answers of everyAnswerCombination().slice(0, 500)) {
      for (const match of rankSports(buildProfile(answers), SPORTS).matches) {
        expect(match.score).toBeGreaterThanOrEqual(0)
        expect(match.score).toBeLessThanOrEqual(100)
      }
    }
  })

  it('dá 100 para quem tem exatamente o perfil do esporte', () => {
    const alvo = SPORTS[0]!
    const axes = Object.fromEntries(AXES.map((axis) => [axis, alvo.axes[axis]])) as AxisVector
    const ranking = rankSports({ axes, available: ['sea'] }, SPORTS)
    expect(ranking.matches[0]?.sport.slug).toBe(alvo.slug)
    expect(ranking.matches[0]?.score).toBe(100)
  })

  it('ordena do maior para o menor score', () => {
    const ranking = rankSports(buildProfile([2, 2, 2, 0, 2, 2, 2, 2, 0, 1]), SPORTS)
    const scores = ranking.matches.map((m) => m.score)
    expect([...scores].sort((a, b) => b - a)).toEqual(scores)
  })
})

describe('filtros rígidos', () => {
  it('exclui esportes de mar de quem não tem acesso, em vez de rebaixá-los', () => {
    const semMar = buildProfile([2, 2, 2, 0, 2, 2, 2, 2, 2, 1])
    expect(semMar.available).not.toContain('sea')

    const ranking = rankSports(semMar, SPORTS)
    const recomendados = ranking.matches.map((m) => m.sport.slug)

    for (const sport of SPORTS.filter((s) => s.requires.includes('sea'))) {
      expect(recomendados, `${sport.slug} não deveria ser recomendado`).not.toContain(sport.slug)
    }
    expect(ranking.excluded.length).toBeGreaterThan(0)
    expect(ranking.excluded.every((e) => e.missing.includes('sea'))).toBe(true)
  })

  it('libera esportes de mar para quem tem acesso', () => {
    const comMar = buildProfile([2, 2, 2, 0, 2, 2, 2, 2, 0, 1])
    expect(comMar.available).toContain('sea')
    expect(rankSports(comMar, SPORTS).excluded).toEqual([])
  })
})

/**
 * O conjunto de testes que existe por causa do protótipo.
 *
 * Medido sobre as mesmas 59.049 combinações, o modelo antigo concentrava 77,7% dos
 * resultados em 4 esportes, tornava ciclismo matematicamente impossível e deixava
 * tênis vencer em 1 combinação entre 59.049. Nada disso aparecia em teste manual,
 * porque o app sempre devolvia algum resultado plausível.
 */
describe('saúde da distribuição', () => {
  it('deixa todo esporte do catálogo alcançável pelo quiz', () => {
    const inalcancaveis = [...distribution.wins]
      .filter(([, count]) => count === 0)
      .map(([slug]) => slug)

    expect(
      inalcancaveis,
      `esportes que nenhuma resposta possível consegue eleger: ${inalcancaveis.join(', ')}`,
    ).toEqual([])
  })

  /**
   * Os limiares abaixo não são arbitrários: cada um foi escolhido para pegar um modo
   * de falha real, medido no protótipo sobre estas mesmas 59.049 combinações.
   *
   *   protótipo          aqui        limiar     pega?
   *   maior:   24,6%     16,2%       20%          sim
   *   top 4:   77,7%     47,2%       50%          sim
   *   menor:    0,0%      0,5%        >0          sim
   *   residual: 0,002%    0,5%       0,2%         sim
   *
   * Uniforme seria 5% por esporte, mas uniformidade perfeita não é meta — modalidades
   * genuinamente diferem em quão "típicas" são. O que não pode é uma engolir as outras.
   */
  it('não deixa nenhum esporte dominar sozinho', () => {
    const dominantes = [...distribution.wins]
      .map(([slug, count]) => ({ slug, share: count / distribution.total }))
      .filter(({ share }) => share > 0.2)

    expect(
      dominantes.map((d) => `${d.slug} ${(d.share * 100).toFixed(1)}%`),
      'esportes acima de 20% dos resultados possíveis (4x o uniforme)',
    ).toEqual([])
  })

  /**
   * O sintoma mais forte do protótipo não era um esporte dominante, e sim um pelotão:
   * beach tennis, crossfit, skate e SUP somavam 77,7% de tudo. Uma verificação só do
   * topo não pegaria isso.
   */
  it('não deixa um pelotão engolir o catálogo', () => {
    const top4 = [...distribution.wins]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .reduce((sum, [, count]) => sum + count, 0)

    const share = top4 / distribution.total
    expect(share, `os 4 maiores somam ${(share * 100).toFixed(1)}% dos resultados`).toBeLessThan(
      0.5,
    )
  })

  it('não deixa nenhum esporte virar resultado residual', () => {
    const residuais = [...distribution.wins]
      .map(([slug, count]) => ({ slug, share: count / distribution.total }))
      .filter(({ share }) => share < 0.002)

    expect(
      residuais.map((r) => `${r.slug} ${(r.share * 100).toFixed(3)}%`),
      'esportes abaixo de 0,2% dos resultados possíveis',
    ).toEqual([])
  })

  it('regressão: ciclismo e tênis continuam alcançáveis', () => {
    // No protótipo, ciclismo vencia 0 vezes e tênis 1 vez em 59.049.
    expect(distribution.wins.get('ciclismo')).toBeGreaterThan(0)
    expect(distribution.wins.get('tenis')).toBeGreaterThan(0)
  })
})

/**
 * A pergunta tem que medir o que ela pergunta.
 *
 * A Q1 do protótipo perguntava sobre convívio e premiava futebol (social 5) e basquete
 * (social 5) para quem respondia "prefiro ficar na minha" — os pesos tinham sido
 * copiados da pergunta de energia. Este teste sozinho teria pego aquele bug.
 */
describe('coerência semântica', () => {
  const indexOf = (id: string) => QUIZ_QUESTIONS.findIndex((question) => question.id === id)

  /** Responde neutro em tudo, exceto nas perguntas informadas. */
  function answerNeutralExcept(overrides: Record<string, number>): Answers {
    return QUIZ_QUESTIONS.map((_, index) => {
      const override = Object.entries(overrides).find(([id]) => indexOf(id) === index)
      return override ? override[1] : 1
    })
  }

  const meanSocialOfTop3 = (answers: Answers) => {
    const top3 = rankSports(buildProfile(answers), SPORTS).matches.slice(0, 3)
    return top3.reduce((sum, m) => sum + m.sport.axes.social, 0) / top3.length
  }

  it('quem quer ficar sozinho não recebe esportes de time', () => {
    const solitario = meanSocialOfTop3(answerNeutralExcept({ convivio: 0, motivacao: 0 }))
    expect(solitario, `média de convívio no top 3: ${solitario}`).toBeLessThan(3)
  })

  it('quem quer gente recebe esportes coletivos', () => {
    const sociavel = meanSocialOfTop3(answerNeutralExcept({ convivio: 2, motivacao: 2 }))
    expect(sociavel, `média de convívio no top 3: ${sociavel}`).toBeGreaterThan(3.5)
  })

  it('quem quer treino leve não recebe as modalidades mais intensas', () => {
    const answers = answerNeutralExcept({ esforco: 0, sensacao: 0 })
    const top3 = rankSports(buildProfile(answers), SPORTS).matches.slice(0, 3)
    const mediaIntensidade = top3.reduce((sum, m) => sum + m.sport.axes.intensity, 0) / top3.length
    expect(mediaIntensidade, `média de intensidade no top 3: ${mediaIntensidade}`).toBeLessThan(3.5)
  })

  it('quem quer ambiente fechado não recebe esportes de natureza', () => {
    const answers = answerNeutralExcept({ ambiente: 0, mar: 2 })
    const top3 = rankSports(buildProfile(answers), SPORTS).matches.slice(0, 3)
    const mediaOutdoor = top3.reduce((sum, m) => sum + m.sport.axes.outdoor, 0) / top3.length
    expect(mediaOutdoor, `média de ambiente no top 3: ${mediaOutdoor}`).toBeLessThan(3)
  })

  it('explica o match apontando eixos que de fato aproximaram', () => {
    const ranking = rankSports(buildProfile([0, 0, 0, 0, 0, 0, 0, 0, 2, 0]), SPORTS)
    const top = ranking.matches[0]!
    expect(top.reasons.length).toBeGreaterThan(0)
    for (const axis of top.reasons) {
      expect(AXES).toContain(axis)
    }
  })
})
