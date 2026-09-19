import { describe, expect, it } from 'vitest'

import { equipamentosDaSerra, lerNucleosSerra, umPorEspacoEEsporte } from './serra'
import { esportesDoTipo, lugarDaLista } from './vilavelha'

const ponto = (OBJECTID: number, atributos: Record<string, string | null>) => ({
  attributes: {
    OBJECTID,
    ESFERA_ADMINISTRATIVA: 'Municipal',
    CD_EQUIPAMENTOSEDE: 'Praça',
    CD_SITUACAO: 'Em funcionamento',
    ENDERECO: 'R. Alfredo Galeno, s/nº',
    ...atributos,
  },
  geometry: { x: -40.21, y: -20.13 },
})

describe('equipamentos da Serra', () => {
  it('fica fora o particular, o de escola, o fechado para obra e o fora do catálogo', () => {
    const { lugares, fora } = equipamentosDaSerra({
      features: [
        ponto(1, {
          CD_TIPO: 'Quadra',
          CD_EQUIPAMENTO: 'Quadra Esportiva',
          TX_NOME_EQUIPAMENTO: 'Quadra da Pç. X',
        }),
        ponto(2, {
          CD_TIPO: 'Ginásio',
          CD_EQUIPAMENTO: 'Ginásio',
          TX_NOME_EQUIPAMENTO: 'Ginásio da EMEF Y',
          CD_EQUIPAMENTOSEDE: 'Escola',
        }),
        ponto(3, {
          CD_TIPO: 'Academia',
          CD_EQUIPAMENTO: 'Academia Popular',
          TX_NOME_EQUIPAMENTO: 'Academia Z',
          ESFERA_ADMINISTRATIVA: 'Particular',
        }),
        ponto(4, {
          CD_TIPO: 'Campo de Futebol',
          CD_EQUIPAMENTO: 'Campo Esportivo',
          TX_NOME_EQUIPAMENTO: 'Campo W',
          CD_SITUACAO: 'Em reforma',
        }),
        ponto(5, {
          CD_TIPO: 'Campo de Bocha',
          CD_EQUIPAMENTO: 'Campo de Bocha',
          TX_NOME_EQUIPAMENTO: 'Bocha V',
        }),
        ponto(6, {
          CD_TIPO: 'Campo de Futebol',
          CD_EQUIPAMENTO: 'Campo Esportivo',
          TX_NOME_EQUIPAMENTO: 'Estádio U - Google Maps',
          ESFERA_ADMINISTRATIVA: null,
        }),
      ],
    })
    expect(lugares.map((l) => [l.id, l.nome])).toEqual([
      [1, 'Quadra da Pç. X'],
      [6, 'Estádio U'],
    ])
    expect(fora).toEqual([
      'Ginásio da EMEF Y (dentro de escola)',
      'Academia Z (particular)',
      'Campo W (em reforma)',
      'Bocha V (fora dos 20 esportes)',
    ])
  })

  it('os esportes pelo tipo da camada', () => {
    expect(esportesDoTipo('Quadra Quadra de Tênis')).toEqual(['tenis'])
    expect(esportesDoTipo('Academia Academia Popular')).toEqual(['musculacao'])
    expect(esportesDoTipo('Pista/Rampa de Skate Esporte Radicais')).toEqual(['skate'])
    expect(esportesDoTipo('Pista de Atletismo Pista de Atletismo')).toEqual(['corrida'])
    expect(esportesDoTipo('Futebol de Praia Campo Esportivo')).toEqual(['futebol'])
  })
})

describe('núcleos da Serra', () => {
  const texto = [
    'Quantidade de vagas por espaço',
    'Estação Cidadania Esporte – Vila Nova de Colares',
    'Endereço: Rua Alfredo Galeno – Vila Nova de Colares',
    'Futsal: 26 vagas',
    'Atletismo: 25 vagas',
    'Wrestling (luta olímpica): 27 vagas',
    'Ginásio de Jardim Limoeiro',
    'Endereço: Rua Guimarães Júnior, 344 – Jardim Limoeiro',
    'Futsal – Sub-11: 5 vagas',
    'Futsal – Sub-13: 4 vagas',
  ].join('\n')

  it('um núcleo por espaço e esporte, com o bairro do endereço', () => {
    expect(
      umPorEspacoEEsporte(lerNucleosSerra(texto)).map((n) => [n.local, n.bairro, n.esporte]),
    ).toEqual([
      ['Estação Cidadania Esporte - Rua Alfredo Galeno', 'Vila Nova de Colares', 'futebol'],
      ['Estação Cidadania Esporte - Rua Alfredo Galeno', 'Vila Nova de Colares', 'corrida'],
      ['Estação Cidadania Esporte - Rua Alfredo Galeno', 'Vila Nova de Colares', null],
      ['Ginásio de Jardim Limoeiro - Rua Guimarães Júnior, 344', 'Jardim Limoeiro', 'futebol'],
    ])
  })

  it('com vários lugares do mesmo nome, o que serve ao esporte', () => {
    const lugar = (id: number, nome: string, tipo: string, latitude: number) => ({
      id,
      nome,
      bairro: 'Vila Nova de Colares',
      endereco: 'R. Alfredo Galeno, s/nº',
      tipo,
      latitude,
      longitude: -40.2,
    })
    const lista = [
      lugar(
        234,
        'Ginásio da Estação Cidadania - Esporte Prof. José Carlos',
        'Ginásio Ginásio',
        -20.2,
      ),
      lugar(
        342,
        'Pista de Atletismo da Estação Cidadania - Esporte Prof. José Carlos',
        'Pista de Atletismo Pista de Atletismo',
        -20.201,
      ),
    ]
    const nucleo = {
      local: 'Estação Cidadania Esporte - Rua Alfredo Galeno',
      bairro: 'Vila Nova de Colares',
    }
    expect(lugarDaLista({ ...nucleo, esporte: 'volei' }, lista)?.id).toBe(234)
    expect(lugarDaLista({ ...nucleo, esporte: 'corrida' }, lista)?.id).toBe(342)
  })
})
