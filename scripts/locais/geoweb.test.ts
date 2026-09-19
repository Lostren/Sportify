import { describe, expect, it } from 'vitest'

import {
  agruparPorLugar,
  equipamentos,
  ligarAoEsporte,
  nomeDoLugar,
  type Equipamento,
} from './geoweb'

describe('equipamentos', () => {
  const ponto = (attributes: Record<string, string | number | null>) => ({
    attributes,
    geometry: { x: -40.3127341, y: -20.2972549 },
  })

  it('lê a camada ao vivo, só os ativos, com espaço repetido tirado', () => {
    const lidos = equipamentos({
      features: [
        ponto({
          codLocal: 3265,
          nomeUnidade: 'Academia Popular de Itararé',
          nomeLocal: 'Academia Popular de Itararé',
          endereco: 'Praça  Luis Cozer Filho, 145',
          bairro: 'Itararé',
          areaAtuacao: 'ESPORTE E LAZER',
          tipo: 'ACADEMIA POPULAR',
          ativo: 1,
        }),
        ponto({ codLocal: 1, nomeUnidade: 'Desativado', ativo: 0 }),
      ],
    })
    expect(lidos).toEqual([
      {
        codLocal: 3265,
        nome: 'Academia Popular de Itararé',
        local: 'Academia Popular de Itararé',
        endereco: 'Praça Luis Cozer Filho, 145',
        bairro: 'Itararé',
        area: 'ESPORTE E LAZER',
        tipo: 'ACADEMIA POPULAR',
        latitude: -20.297255,
        longitude: -40.312734,
      },
    ])
  })

  it('recusa resposta cortada pelo limite do serviço', () => {
    expect(() => equipamentos({ exceededTransferLimit: true, features: [] })).toThrow(/limite/)
  })
})

describe('ligarAoEsporte', () => {
  const ligar = (nome: string, tipo = 'EQUIPAMENTO ESPORTIVO') => ligarAoEsporte({ nome, tipo })

  it('academia popular é musculação; SOE e bocha ficam fora', () => {
    expect(ligar('ACADEMIA POPULAR - SANTO ANTÔNIO', 'ACADEMIA POPULAR DA PESSOA IDOSA')).toEqual({
      esportes: ['musculacao'],
    })
    expect(ligar('SOE JARDIM CAMBURI', 'SERVIÇO DE ORIENTAÇÃO AO EXERCÍCIO').fora).toMatch(/SOE/)
    expect(ligar('CAMPO DE BOCHA EM LOURDES').fora).toMatch(/bocha/)
  })

  it('o esporte escrito no nome vale; quadra sem esporte é futebol, vôlei e basquete', () => {
    expect(ligar('QUADRA DE ESPORTES 2 - TANCREDÃO (VÔLEI E BASQUETE)').esportes).toEqual([
      'volei',
      'basquete',
    ])
    expect(ligar('QUADRA DE TÊNIS 1 - PRAÇA DOS NAMORADOS').esportes).toEqual(['tenis'])
    expect(ligar('PISTA DE BICICROSS DANILO SIMÕES').esportes).toEqual(['ciclismo'])
    expect(ligar('QUADRA POLIESPORTIVA - ITARARÉ').esportes).toEqual([
      'futebol',
      'volei',
      'basquete',
    ])
  })

  it('piscina de recreação fica fora; escolinha e centro esportivo dependem do programa', () => {
    expect(ligar('PISCINA SEMI-OLÍMPICA - TANCREDÃO').esportes).toEqual(['natacao'])
    expect(ligar('PISCINA DE RECREAÇÃO - TANCREDÃO').fora).toMatch(/recreação/)
    expect(
      ligar('ESCOLINHA DE ESPORTES - NÚCLEO GOIABEIRAS', 'NÚCLEO ESCOLINHAS DE ESPORTES'),
    ).toEqual({
      esportes: [],
      programa: true,
    })
  })
})

describe('agruparPorLugar', () => {
  const ponto = (nome: string, latitude: number, longitude: number): Equipamento => ({
    codLocal: 0,
    nome,
    local: nome,
    endereco: '',
    bairro: '',
    area: '',
    tipo: '',
    latitude,
    longitude,
  })

  it('tira o número da unidade do nome', () => {
    expect(nomeDoLugar('QUADRA DE ESPORTES 2  - SÃO PEDRO')).toBe('QUADRA DE ESPORTES - SÃO PEDRO')
  })

  it('junta as unidades do mesmo lugar, pelo nome ou a até 100 m', () => {
    const grupos = agruparPorLugar([
      ponto('QUADRA DE TÊNIS 1 - PRAÇA DA CIÊNCIA', -20.3, -40.3),
      ponto('QUADRA DE TÊNIS 2 - PRAÇA DA CIÊNCIA', -20.31, -40.3),
      ponto('QUADRA DE TÊNIS - MATA DA PRAIA', -20.28, -40.29),
      ponto('ARENA - MATA DA PRAIA', -20.2805, -40.29),
    ])
    expect(grupos.map((g) => [g.nome, g.juntos.length])).toEqual([
      ['QUADRA DE TÊNIS - PRAÇA DA CIÊNCIA', 2],
      ['QUADRA DE TÊNIS - MATA DA PRAIA', 2],
    ])
  })
})

describe('ligarAoEsporte com clube', () => {
  it('clube fica fora, mesmo com esporte no nome', () => {
    expect(ligarAoEsporte({ nome: 'Vitória Futebol Clube', tipo: 'CLUBE' }).fora).toMatch(/clube/)
  })
})
