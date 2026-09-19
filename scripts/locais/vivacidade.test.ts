import { describe, expect, it } from 'vitest'

import { esporteDaModalidade, locaisDasTurmas, type Turma } from './vivacidade'

describe('esporteDaModalidade', () => {
  it('só o esporte escrito na modalidade', () => {
    expect(esporteDaModalidade('Musculação')).toBe('musculacao')
    expect(esporteDaModalidade('Futebol de Areia')).toBe('futebol')
    expect(esporteDaModalidade('Futsal')).toBe('futebol')
    expect(esporteDaModalidade('Natação no Mar')).toBe('natacao')
    expect(esporteDaModalidade('Vôlei Adaptado (idoso)')).toBe('volei')
    expect(esporteDaModalidade('Volei Areia')).toBe('volei')
    expect(esporteDaModalidade('Basquetebol')).toBe('basquete')
    expect(esporteDaModalidade('Atletismo')).toBe('corrida')
    expect(esporteDaModalidade('Balé')).toBe('danca')
    expect(esporteDaModalidade('Hidroginástica')).toBeNull()
    expect(esporteDaModalidade('Circuito Funcional na Areia (adulto)')).toBeNull()
    expect(esporteDaModalidade('Lutas')).toBeNull()
  })
})

describe('locaisDasTurmas', () => {
  const turma = (id: number, modalidade: string, periodoA = '31/12/2028'): Turma => ({
    id,
    local: 'Escolinha de Esportes - Núcleo Salesiano',
    codLocal: 1699,
    endereco: 'Avenida Vitória,  950,',
    bairro: 'Forte São João',
    modalidade,
    periodoA,
    horarios: { a: { horario: '07:00h às 07:50h', diasSemanaAbrev: 'TER e QUI' } },
  })

  it('junta as turmas vigentes por local, com esporte, horário e uma turma por esporte', () => {
    const [local] = locaisDasTurmas(
      [
        turma(1, 'Futsal'),
        turma(2, 'Natação'),
        turma(3, 'Natação'),
        turma(4, 'Lutas'),
        turma(5, 'Voleibol', '31/12/2025'),
      ],
      '2026-09-19',
    )
    expect(local).toEqual({
      codLocal: 1699,
      nome: 'Escolinha de Esportes - Núcleo Salesiano',
      endereco: 'Avenida Vitória, 950',
      bairro: 'Forte São João',
      esportes: ['futebol', 'natacao'],
      horarios: {
        futebol: ['TER e QUI 07:00h às 07:50h'],
        natacao: ['TER e QUI 07:00h às 07:50h'],
      },
      turmas: { futebol: 1, natacao: 2 },
    })
  })
})
