import { describe, expect, it } from 'vitest'

import {
  IndiceCnefe,
  candidatos,
  coordenadaDoTexto,
  enderecosLotados,
  lerEstabelecimento,
  lerPontoCnefe,
  normalizar,
  numeroDoEndereco,
  type Estabelecimento,
  type PontoCnefe,
} from './candidatos'

/** Uma linha no leiaute da Receita; os campos depois do município não importam aqui. */
function linha(campos: Partial<Record<number, string>>): string {
  const base = Array.from({ length: 30 }, (_, i) => campos[i] ?? '')
  return `"${base.join('";"')}"`
}

function estabelecimento(sobre: Partial<Estabelecimento> = {}): Estabelecimento {
  return {
    cnpj: '12345678000190',
    nomeFantasia: 'ACADEMIA EXEMPLO',
    situacao: '02',
    inicio: '20200115',
    cnaePrincipal: '9313100',
    tipoLogradouro: 'RUA',
    logradouro: 'EURICO DE AGUIAR',
    numero: '130',
    complemento: '',
    bairro: 'SANTA HELENA',
    cep: '29055045',
    uf: 'ES',
    municipio: '5705',
    ...sobre,
  }
}

function ponto(sobre: Partial<PontoCnefe> = {}): PontoCnefe {
  return {
    cep: '29055045',
    numero: '130',
    ruas: ['EURICO DE AGUIAR', 'DOUTOR EURICO DE AGUIAR'],
    especie: '6',
    nivel: 1,
    latitude: -20.3,
    longitude: -40.3,
    ...sobre,
  }
}

describe('lerEstabelecimento', () => {
  it('lê os campos do leiaute da Receita', () => {
    const lido = lerEstabelecimento(
      linha({
        0: '12345678',
        1: '0001',
        2: '90',
        4: 'BOX',
        5: '02',
        11: '9313100',
        15: '48',
        18: '29045453',
        19: 'ES',
        20: '5705',
      }),
    )
    expect(lido).toMatchObject({
      cnpj: '12345678000190',
      nomeFantasia: 'BOX',
      situacao: '02',
      cnaePrincipal: '9313100',
      numero: '48',
      cep: '29045453',
      uf: 'ES',
      municipio: '5705',
    })
  })

  it('recusa linha curta', () => {
    expect(lerEstabelecimento('"1";"2"')).toBeNull()
  })
})

describe('normalizar e numeroDoEndereco', () => {
  it('tira acento e pontuação', () => {
    expect(normalizar('Av. Jerônimo  Monteiro')).toBe('AV JERONIMO MONTEIRO')
  })

  it.each([
    ['540', '540'],
    ['0540', '540'],
    ['296B', '296'],
    ['S/N', ''],
    ['SN', ''],
    ['0', ''],
  ])('%s vira "%s"', (entrada, saida) => {
    expect(numeroDoEndereco(entrada)).toBe(saida)
  })
})

describe('lerPontoCnefe', () => {
  it('guarda a rua com e sem título', () => {
    const lido = lerPontoCnefe({
      CEP: '29055045',
      NUM_ENDERECO: '130',
      NOM_TITULO_SEGLOGR: 'DOUTOR',
      NOM_SEGLOGR: 'EURICO DE AGUIAR',
      COD_ESPECIE: '6',
      NV_GEO_COORD: '1',
      LATITUDE: '-20.3',
      LONGITUDE: '-40.3',
    })
    expect(lido?.ruas).toEqual(['EURICO DE AGUIAR', 'DOUTOR EURICO DE AGUIAR'])
  })
})

describe('IndiceCnefe.coordenada', () => {
  it('casa por CEP e número', () => {
    const indice = new IndiceCnefe([ponto()])
    expect(indice.coordenada('29055045', 'QUALQUER', '130')).toEqual({
      latitude: -20.3,
      longitude: -40.3,
      origem: 'cnefe',
    })
  })

  it('marca como aproximada a coordenada estimada pelo IBGE (nível 3)', () => {
    const indice = new IndiceCnefe([ponto({ nivel: 3 })])
    expect(indice.coordenada('29055045', '', '130')?.origem).toBe('cnefe-aproximada')
  })

  it('não usa ponto de localidade ou setor (nível 5 e 6)', () => {
    const indice = new IndiceCnefe([ponto({ nivel: 5 }), ponto({ nivel: 6, cep: '1' })])
    expect(indice.coordenada('29055045', 'EURICO DE AGUIAR', '130')).toBeNull()
  })

  it('casa por rua e número quando o CEP do CNPJ está errado', () => {
    const indice = new IndiceCnefe([ponto()])
    expect(indice.coordenada('29000000', 'Doutor Eurico de Aguiar', '130')?.origem).toBe('cnefe')
  })

  it('não casa por rua quando o par rua e número existe em dois CEPs', () => {
    const indice = new IndiceCnefe([ponto(), ponto({ cep: '29100000', latitude: -20.4 })])
    expect(indice.coordenada('29000000', 'EURICO DE AGUIAR', '130')).toBeNull()
  })

  it('usa o número mais perto, até 10, no mesmo CEP, como aproximada', () => {
    const indice = new IndiceCnefe([
      ponto({ numero: '120', latitude: -20.1 }),
      ponto({ numero: '136', latitude: -20.2 }),
    ])
    expect(indice.coordenada('29055045', 'OUTRA RUA', '133')).toEqual({
      latitude: -20.2,
      longitude: -40.3,
      origem: 'cnefe-aproximada',
    })
  })

  it('não aproxima além de 10 números', () => {
    const indice = new IndiceCnefe([ponto({ numero: '150' })])
    expect(indice.coordenada('29055045', 'OUTRA RUA', '130')).toBeNull()
  })

  it('sem número, não casa', () => {
    expect(new IndiceCnefe([ponto()]).coordenada('29055045', 'EURICO DE AGUIAR', '')).toBeNull()
  })
})

describe('IndiceCnefe.soDomicilio', () => {
  it('é verdade quando o endereço só tem domicílio', () => {
    const indice = new IndiceCnefe([ponto({ especie: '1' }), ponto({ especie: '2' })])
    expect(indice.soDomicilio('29055045', '130')).toBe(true)
  })

  it('é falso quando há um estabelecimento no endereço', () => {
    const indice = new IndiceCnefe([ponto({ especie: '1' }), ponto({ especie: '6' })])
    expect(indice.soDomicilio('29055045', '130')).toBe(false)
  })

  it('é falso quando o endereço não está no CNEFE', () => {
    expect(new IndiceCnefe([]).soDomicilio('29055045', '130')).toBe(false)
  })
})

describe('enderecosLotados', () => {
  const noMesmoLugar = (cnae: string, i: number) =>
    estabelecimento({ cnpj: `${i}`, cnaePrincipal: cnae, complemento: 'SALA 401' })

  it('marca dez CNPJs de cinco ramos no mesmo endereço', () => {
    const ramos = ['86', '69', '47', '62', '93']
    const lista = Array.from({ length: 10 }, (_, i) => noMesmoLugar(`${ramos[i % 5]}00000`, i))
    expect(enderecosLotados(lista).size).toBe(1)
  })

  it('não marca dez CNPJs do mesmo ramo, como um centro esportivo', () => {
    const lista = Array.from({ length: 10 }, (_, i) => noMesmoLugar('9313100', i))
    expect(enderecosLotados(lista).size).toBe(0)
  })
})

describe('candidatos', () => {
  const indice = new IndiceCnefe([ponto()])

  it('fica só com ativo de CNAE esportivo principal', () => {
    const lista = candidatos(
      [
        estabelecimento(),
        estabelecimento({ cnpj: '2', situacao: '08' }),
        estabelecimento({ cnpj: '3', cnaePrincipal: '8650004' }),
      ],
      indice,
    )
    expect(lista.map((c) => c.cnpj)).toEqual(['12345678000190'])
    expect(lista[0]).toMatchObject({
      nome_fantasia: 'ACADEMIA EXEMPLO',
      inicio: '2020-01-15',
      endereco: 'RUA EURICO DE AGUIAR, 130',
      coordenada: { origem: 'cnefe' },
    })
    expect(lista[0]).not.toHaveProperty('descarte')
  })

  it('descarta endereço que só tem domicílio', () => {
    const [candidato] = candidatos([estabelecimento()], new IndiceCnefe([ponto({ especie: '1' })]))
    expect(candidato?.descarte).toBe('endereco-residencial')
  })
})

describe('coordenadaDoTexto', () => {
  const indice = new IndiceCnefe([ponto()])

  it('acha o endereço escrito numa página, com tipo e título abreviados', () => {
    expect(coordenadaDoTexto(indice, 'R. Dr. Eurico de Aguiar, 130')?.origem).toBe('cnefe')
    expect(coordenadaDoTexto(indice, 'Rua Eurico de Aguiar 130')?.origem).toBe('cnefe')
  })

  it('outro número, ou sem número, não tem coordenada', () => {
    expect(coordenadaDoTexto(indice, 'R. Eurico de Aguiar, 999')).toBeNull()
    expect(coordenadaDoTexto(indice, 'Rua Eurico de Aguiar')).toBeNull()
  })
})

describe('IndiceCnefe.porNome', () => {
  const ponto = (estabelecimento: string, localidade: string, latitude: number): PontoCnefe => ({
    cep: '29100000',
    numero: '',
    ruas: [],
    especie: '4',
    estabelecimento,
    localidade,
    endereco: 'RUA SAPUCAIA, 30',
    nivel: 1,
    latitude,
    longitude: -40.3,
  })
  const indice = new IndiceCnefe([
    ponto('UMEF DESENBARGADOR FERREIRA COELHO', 'GLORIA', -20.33),
    ponto('MERCEARIA PRAIA DOS RECIFES', 'PRAIA DOS RECIFES', -20.44),
  ])

  it('acha pelo nome no bairro, com erro de grafia', () => {
    expect(indice.porNome('Quadra da UMEF Desembargador Ferreira Coelho', 'Glória')).toEqual({
      latitude: -20.33,
      longitude: -40.3,
      origem: 'cnefe',
      endereco: 'RUA SAPUCAIA, 30',
    })
  })

  it('não casa em outro bairro nem pelas palavras do bairro', () => {
    expect(indice.porNome('UMEF Desembargador Ferreira Coelho', 'Aribiri')).toBeNull()
    expect(indice.porNome('Orla da Praia dos Recifes', 'Praia dos Recifes')).toBeNull()
  })
})
