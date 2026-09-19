import { describe, expect, it } from 'vitest'

import { areasEsportivas, centroDoPoligono, lerNucleosCariacica, nomeProprio } from './cariacica'

describe('núcleos de Cariacica', () => {
  it('lê a modalidade e um núcleo por linha, com o bairro do parêntese ou da praça', () => {
    const texto = [
      'Confira as modalidades e os locais com vagas disponíveis:',
      'Futsal infanto-juvenil',
      '- Praça de Bandeirantes – Segundas e quartas, às 9h e 10h – 10 vagas',
      '- Campo Bom de Bola (Vila Progresso) – Terças e quintas, das 17h às 19h – 10 vagas',
      'Karatê (a partir de 4 anos)',
      '- Estação Cidadania (Itanguá) – Terças e quintas, às 18h – 20 vagas',
    ].join('\n')
    expect(lerNucleosCariacica(texto)).toEqual([
      {
        modalidade: 'Futsal infanto-juvenil',
        esporte: 'futebol',
        bairro: 'Bandeirantes',
        local: 'Praça de Bandeirantes',
        horarios: ['Segundas e quartas, às 9h e 10h'],
      },
      {
        modalidade: 'Futsal infanto-juvenil',
        esporte: 'futebol',
        bairro: 'Vila Progresso',
        local: 'Campo Bom de Bola (Vila Progresso)',
        horarios: ['Terças e quintas, das 17h às 19h'],
      },
      {
        modalidade: 'Karatê',
        esporte: null,
        bairro: 'Itanguá',
        local: 'Estação Cidadania (Itanguá)',
        horarios: ['Terças e quintas, às 18h'],
      },
    ])
  })
})

describe('áreas públicas de Cariacica', () => {
  const quadrado = (x: number, y: number) => ({
    type: 'Polygon',
    coordinates: [
      [
        [x, y],
        [x + 0.002, y],
        [x + 0.002, y + 0.002],
        [x, y + 0.002],
        [x, y],
      ],
    ],
  })

  it('o centro do polígono', () => {
    expect(centroDoPoligono(quadrado(-40.4, -20.3))).toEqual({
      latitude: -20.299,
      longitude: -40.399,
    })
  })

  it('volta os acentos e o numeral romano do CNEFE', () => {
    expect(nomeProprio('SAO GERALDO II')).toBe('São Geraldo II')
    expect(nomeProprio('PRAÇA COM QUADRA')).toBe('Praça com Quadra')
  })

  it('só campo e quadra, sem zona no nome; genérico leva o bairro', () => {
    const cnefe = { vizinho: () => ({ rua: 'RUA COLATINA', bairro: 'JARDIM BOTANICO' }) }
    const camada = {
      features: [
        { properties: { NOME: '39 Campo do Corinthias-Z3' }, geometry: quadrado(-40.38, -20.25) },
        { properties: { NOME: '08 Quadra Poliesportiva' }, geometry: quadrado(-40.37, -20.36) },
        { properties: { NOME: 'Pra�a COM QUADRA' }, geometry: quadrado(-40.36, -20.35) },
        { properties: { NOME: '25 Campo de Bocha-ZONA 5' }, geometry: quadrado(-40.36, -20.35) },
        { properties: { NOME: '03 CMEI Jacy Pereira' }, geometry: quadrado(-40.36, -20.35) },
      ],
    }
    expect(areasEsportivas(camada, cnefe).map((a) => [a.nome, a.endereco, a.bairro])).toEqual([
      ['Campo do Corinthias', 'Rua Colatina', 'Jardim Botânico'],
      ['Quadra Poliesportiva (Jardim Botânico)', 'Rua Colatina', 'Jardim Botânico'],
      ['Praça com Quadra (Jardim Botânico)', 'Rua Colatina', 'Jardim Botânico'],
    ])
  })
})
