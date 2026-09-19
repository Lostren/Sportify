import { describe, expect, it } from 'vitest'

import { esporteDaModalidade, locaisDasTurmas, resumirHorarios, type Turma } from './vivacidade'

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

describe('resumirHorarios', () => {
  it('junta as faixas seguidas dos mesmos dias e resume a semana', () => {
    expect(
      resumirHorarios([
        'SEG, TER, QUA, QUI e SEX 06:00h às 07:00h',
        'SEG, TER, QUA, QUI e SEX 07:00h às 08:00h',
        'SEG, TER, QUA, QUI e SEX 18:00h às 19:00h',
        'SEG, TER, QUA, QUI e SEX 17:00h às 18:00h',
        'TER e QUI 14:40h às 15:30h',
      ]),
    ).toBe('SEG a SEX 6h–8h e 17h–19h; TER e QUI 14h40–15h30')
  })

  it('junta turmas com até 10 minutos de troca e separa o resto', () => {
    expect(
      resumirHorarios(['SEG, QUA e SEX 07:00h às 07:40h', 'SEG, QUA e SEX 07:45h às 08:25h']),
    ).toBe('SEG, QUA e SEX 7h–8h25')
  })
})
