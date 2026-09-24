import { describe, expect, it } from 'vitest'

import { dataDoResultado, esporteTrocado } from './seus-resultados-regras'

describe('dataDoResultado', () => {
  const hoje = new Date('2026-09-24T12:00:00-03:00')

  it('no ano corrente, sai sem o ano', () => {
    expect(dataDoResultado('2026-09-03T15:00:00-03:00', hoje)).toBe('3 de setembro')
  })

  it('nos anos anteriores, sai com o ano', () => {
    expect(dataDoResultado('2025-11-18T15:00:00-03:00', hoje)).toBe('18 de novembro de 2025')
  })

  // O servidor pode estar em UTC. Um quiz das 22h em Vitória já é o dia seguinte lá, e a tela
  // não pode mostrar uma data que a pessoa não viveu.
  it('usa o dia de Vitória, e não o do servidor', () => {
    expect(dataDoResultado('2026-09-04T01:30:00Z', hoje)).toBe('3 de setembro')
  })

  it('a virada do ano também é a de Vitória', () => {
    const noReveillon = new Date('2027-01-01T02:00:00Z') // 31/12/2026, 23h em Vitória
    expect(dataDoResultado('2026-12-31T20:00:00-03:00', noReveillon)).toBe('31 de dezembro')
  })
})

describe('esporteTrocado', () => {
  const surf = { slug: 'surf' }
  const yoga = { slug: 'yoga' }

  it('avisa quando o ativo não é o 1º lugar do mais recente', () => {
    expect(esporteTrocado(yoga, surf)).toBe(yoga)
  })

  it('não avisa quando o ativo é o 1º lugar', () => {
    expect(esporteTrocado(surf, surf)).toBeNull()
  })

  it('não avisa sem esporte ativo gravado nem sem resultado', () => {
    expect(esporteTrocado(null, surf)).toBeNull()
    expect(esporteTrocado(yoga, null)).toBeNull()
  })
})
