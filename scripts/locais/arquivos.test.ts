import { describe, expect, it } from 'vitest'

import {
  emTitulo,
  jaPublicado,
  montarLocalPublico,
  notasComRamoPublico,
  type LugarPublico,
  mesmoLugar,
  montarLocal,
  slug,
  type Local,
  type RegistroDaChecagem,
} from './arquivos'
import type { Candidato } from './candidatos'

const candidato: Candidato = {
  cnpj: '11047851000106',
  nome_fantasia: 'ESCOLA DE DANCA MONICA TENORE',
  cnae_principal: '8592901',
  inicio: '2009-01-01',
  endereco: 'RUA DOUTOR DIDO FONTES, 775',
  bairro: 'JARDIM DA PENHA',
  cep: '29060280',
  coordenada: { latitude: -20.28, longitude: -40.29, origem: 'cnefe' },
}

const registro = {
  cnpj: '11047851000106',
  nome: 'ESCOLA DE DANCA MONICA TENORE',
  classificacao: 'aberto',
  esportes: ['danca'],
  fora_do_catalogo: [],
  prova_url: 'https://www.balletenore.com/',
  endereco_prova: 'Rua Doutor Dido Fontes 775',
  sinal_url: 'https://www.instagram.com/reel/DWPx5QtjkEV/',
  sinal_ativo: '',
  sinal_ativo_data: '2026-03-24',
  observacao: '',
  conferido_em: '2026-09-19',
} as RegistroDaChecagem

describe('slug e emTitulo', () => {
  it('escrevem o id e o nome', () => {
    expect(slug('Clube Ítalo Brasileiro')).toBe('clube-italo-brasileiro')
    expect(emTitulo('ESCOLA DE DANCA MONICA TENORE')).toBe('Escola de Danca Monica Tenore')
    expect(emTitulo('CT GOUVEIA')).toBe('CT Gouveia')
  })
})

describe('montarLocal', () => {
  it('usa a coordenada do candidato quando a prova é o endereço do CNPJ', () => {
    const local = montarLocal(registro, candidato, 'danca', 'vitoria', null, {
      nome: 'Escola de Dança Monica Tenore',
    })!
    expect(local).toMatchObject({
      id: 'vitoria-danca-escola-de-danca-monica-tenore',
      latitude: -20.28,
      coordenada_origem: 'cnefe',
      site: 'https://www.balletenore.com/',
      endereco: 'Rua Doutor Dido Fontes 775 — Jardim da Penha',
    })
    expect(local.fontes).toHaveLength(2)
  })

  it('com outro endereço, só a coordenada do endereço da prova serve', () => {
    const outro = { ...registro, endereco_prova: 'Rua Sete, 10' }
    expect(montarLocal(outro, candidato, 'danca', 'vitoria', null)).toBeNull()
    expect(
      montarLocal(outro, candidato, 'danca', 'vitoria', {
        latitude: -20.1,
        longitude: -40.1,
        origem: 'cnefe',
      })?.latitude,
    ).toBe(-20.1)
  })
})

describe('mesmoLugar', () => {
  const base = {
    nome: 'A',
    ramo: 'estabelecimento',
    coordenada_origem: 'cnefe',
    fontes: [],
  } as unknown as Local
  it('mesma coordenada ou mesmo endereço', () => {
    const a = {
      ...base,
      id: 'a',
      cnpj: '1',
      latitude: -20.1,
      longitude: -40.1,
      endereco: 'Rua Graciano Neves, 156 — Centro',
    }
    expect(mesmoLugar(a, { ...a, id: 'b', cnpj: '2' })).toBe(true)
    expect(
      mesmoLugar(a, {
        ...a,
        id: 'b',
        cnpj: '2',
        latitude: -20.2,
        endereco: 'R. Graciano Neves, 156 — Centro',
      }),
    ).toBe(true)
    expect(
      mesmoLugar(a, { ...a, id: 'b', cnpj: '2', latitude: -20.2, endereco: 'Rua Sete, 99' }),
    ).toBe(false)
  })
})

describe('ramo público', () => {
  const lugar: LugarPublico = {
    codLocal: 3265,
    nome: 'Academia Popular de Itararé',
    latitude: -20.29573,
    longitude: -40.307752,
    endereco: 'Praça Luis Cozer Filho, 145 — Itararé',
    horario: 'SEG a SEX 6h–10h e 17h–21h',
    fontes: [
      {
        url: 'https://vivacidade.vitoria.es.gov.br/inscricao/inscrever/1',
        consultado_em: '2026-09-19',
      },
    ],
  }

  it('monta o local sem cnpj, com coordenada da base oficial', () => {
    expect(montarLocalPublico(lugar, 'musculacao', 'vitoria')).toEqual({
      id: 'vitoria-musculacao-academia-popular-de-itarare',
      nome: 'Academia Popular de Itararé',
      ramo: 'publico',
      latitude: -20.29573,
      longitude: -40.307752,
      coordenada_origem: 'fonte-oficial',
      endereco: 'Praça Luis Cozer Filho, 145 — Itararé',
      horario: 'SEG a SEX 6h–10h e 17h–21h',
      fontes: lugar.fontes,
    })
  })

  it('já publicado: mesmo nome ou a até 100 m, só no ramo público', () => {
    const publicado = montarLocalPublico(lugar, 'musculacao', 'vitoria')
    const perto = { ...lugar, nome: 'Outro nome', latitude: lugar.latitude + 0.0005 }
    const longe = { ...lugar, nome: 'Outro nome', latitude: lugar.latitude + 0.002 }
    expect(jaPublicado([publicado], perto)).toBe(publicado)
    expect(jaPublicado([publicado], longe)).toBeUndefined()
    expect(jaPublicado([{ ...publicado, ramo: 'estabelecimento' }], perto)).toBeUndefined()
  })

  it('troca a frase de ramo público não pesquisado, ou acrescenta', () => {
    expect(
      notasComRamoPublico('Ramo estabelecimento. Ramo público não pesquisado.', 'Público: X.'),
    ).toBe('Ramo estabelecimento. Público: X.')
    expect(
      notasComRamoPublico(
        'Ramo estabelecimento. Campos e quadras públicos (ramo público) não pesquisados.',
        'Público: X.',
      ),
    ).toBe('Ramo estabelecimento. Público: X.')
    expect(notasComRamoPublico('Ramo estabelecimento.', 'Público: X.')).toBe(
      'Ramo estabelecimento. Público: X.',
    )
    expect(notasComRamoPublico('A. Público: X.', 'Público: X.')).toBe('A. Público: X.')
  })
})

describe('ramo público sem endereço', () => {
  it('o local sai sem o campo, não com texto vazio', () => {
    const local = montarLocalPublico(
      {
        nome: 'Campo do Palmeiras',
        latitude: -20.24941,
        longitude: -40.379097,
        endereco: '',
        fontes: [{ url: 'https://ide.geobases.es.gov.br/layers/x', consultado_em: '2026-09-19' }],
      },
      'futebol',
      'cariacica',
    )
    expect(local).not.toHaveProperty('endereco')
  })
})
