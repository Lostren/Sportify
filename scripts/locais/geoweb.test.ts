import { describe, expect, it } from 'vitest'

import {
  agruparPorLugar,
  equipamentos,
  lerDbf,
  lerPontosShp,
  ligarAoEsporte,
  nomeDoLugar,
  utmParaGeo,
  type Equipamento,
} from './geoweb'

/** Um `.dbf` mínimo, com campos de texto. */
function dbf(campos: [string, number][], registros: string[][]): Buffer {
  const cabecalho = 32 + 32 * campos.length + 1
  const tamanho = 1 + campos.reduce((s, [, l]) => s + l, 0)
  const b = Buffer.alloc(cabecalho + tamanho * registros.length, 0x20)
  b.fill(0, 0, cabecalho)
  b[0] = 3
  b.writeUInt32LE(registros.length, 4)
  b.writeUInt16LE(cabecalho, 8)
  b.writeUInt16LE(tamanho, 10)
  campos.forEach(([nome, largura], i) => {
    b.write(nome, 32 + 32 * i, 'latin1')
    b[32 + 32 * i + 11] = 0x43
    b[32 + 32 * i + 16] = largura
  })
  b[cabecalho - 1] = 0x0d
  registros.forEach((valores, i) => {
    let o = cabecalho + i * tamanho + 1
    valores.forEach((v, j) => {
      b.write(v, o, 'utf8')
      o += campos[j]![1]
    })
  })
  return b
}

/** Um `.shp` de pontos. */
function shp(pontos: [number, number][]): Buffer {
  const b = Buffer.alloc(100 + 28 * pontos.length)
  b.writeInt32LE(1, 32)
  pontos.forEach(([x, y], i) => {
    const o = 100 + 28 * i
    b.writeInt32BE(i + 1, o)
    b.writeInt32BE(10, o + 4)
    b.writeInt32LE(1, o + 8)
    b.writeDoubleLE(x, o + 12)
    b.writeDoubleLE(y, o + 20)
  })
  return b
}

describe('utmParaGeo', () => {
  it('passa UTM 24S para latitude e longitude (Academia Popular do Horto de Maruípe)', () => {
    // Conferido com o proj4js (EPSG:31984 → EPSG:4674) no teste de 18/09/2026.
    expect(utmParaGeo(362_931.559, 7_755_079.1318)).toEqual({
      latitude: -20.297255,
      longitude: -40.312734,
    })
  })

  it('no meridiano central e no equador dá a origem da zona', () => {
    expect(utmParaGeo(500_000, 10_000_000)).toEqual({ latitude: 0, longitude: -39 })
  })
})

describe('equipamentos', () => {
  const campos: [string, number][] = [
    ['OBJECTID', 10],
    ['nomeUnidad', 40],
    ['nomeLocal', 40],
    ['endereco', 30],
    ['natureza', 15],
    ['tipo', 30],
    ['areaAtuaca', 20],
    ['bairro', 20],
  ]

  it('junta o .dbf e o .shp, com acento e espaço repetido no endereço', () => {
    const [e] = equipamentos(
      dbf(campos, [
        [
          '264',
          'ACADEMIA POPULAR NO HORTO',
          'PARQUE HORTO DE MARUÍPE',
          'AV  MARUÍPE,',
          'MUNICIPAL',
          'ACADEMIA POPULAR',
          'ESPORTE E LAZER',
          'DA PENHA',
        ],
      ]),
      shp([[500_000, 10_000_000]]),
    )
    expect(e).toEqual({
      objectid: 264,
      nome: 'ACADEMIA POPULAR NO HORTO',
      local: 'PARQUE HORTO DE MARUÍPE',
      endereco: 'AV MARUÍPE,',
      bairro: 'DA PENHA',
      area: 'ESPORTE E LAZER',
      tipo: 'ACADEMIA POPULAR',
      latitude: 0,
      longitude: -39,
    })
  })

  it('recusa .dbf e .shp de tamanhos diferentes', () => {
    expect(() => equipamentos(dbf(campos, [['1'], ['2']]), shp([[0, 0]]))).toThrow(/2 registros/)
  })

  it('lê cada registro e cada ponto na ordem', () => {
    expect(lerDbf(dbf([['A', 3]], [['x'], ['y']])).map((r) => r.A)).toEqual(['x', 'y'])
    expect(
      lerPontosShp(
        shp([
          [1, 2],
          [3, 4],
        ]),
      ),
    ).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ])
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
    objectid: 0,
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
