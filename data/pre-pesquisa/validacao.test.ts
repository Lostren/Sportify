import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { SPORTS } from '../../src/features/sports/catalog'
import { validarEsporte, validarFontes } from './validacao'

const AQUI = dirname(fileURLToPath(import.meta.url))
const FONTES = join(AQUI, 'fontes.json')
const ESPORTES = join(AQUI, 'esportes')

const alvos = JSON.parse(readFileSync(join(AQUI, '..', 'locais', 'alvos.json'), 'utf8')) as {
  cidades: { nome: string }[]
}
const CIDADES = alvos.cidades.map((cidade) => cidade.nome)
const SLUGS = SPORTS.map((sport) => sport.slug)

const ler = (caminho: string): unknown => JSON.parse(readFileSync(caminho, 'utf8'))

/** Tudo em `esportes/`, relativo a `data/pre-pesquisa/`. Vazio até a pré-pesquisa chegar. */
function arquivosDeEsporte(): string[] {
  if (!existsSync(ESPORTES)) return []
  return readdirSync(ESPORTES).map((nome) => `esportes/${nome}`)
}

describe('arquivos de data/pre-pesquisa/', () => {
  const esportes = arquivosDeEsporte()

  it('só têm arquivos de esporte com o fontes.json ao lado', () => {
    if (esportes.length > 0) expect(existsSync(FONTES)).toBe(true)
  })

  it('seguem o formato do README.md', () => {
    const catalogo = existsSync(FONTES)
      ? validarFontes(ler(FONTES))
      : { problemas: [], ids: [], utilizaveis: [] }

    const problemas = [
      ...catalogo.problemas.map((problema) => `fontes.json: ${problema}`),
      ...esportes.flatMap((caminho) =>
        validarEsporte(
          caminho,
          ler(join(AQUI, caminho)),
          catalogo.ids,
          catalogo.utilizaveis,
          CIDADES,
          SLUGS,
        ).map((problema) => `${caminho}: ${problema}`),
      ),
    ]

    expect(problemas).toEqual([])
  })
})

/**
 * O validador contra casos conhecidos. Sem isto, um validador que aprova tudo passaria
 * despercebido enquanto a pasta estiver vazia.
 */
describe('validarFontes', () => {
  const osm = () => ({
    id: 'osm',
    nome: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org',
    tipo: 'mapa-colaborativo',
    uso: 'com-condicao',
    condicao: 'Atribuição ODbL visível no app',
    termos_url: 'https://www.openstreetmap.org/copyright',
    termos_consultados_em: '2026-09-18',
    dados: ['nome', 'coordenadas'],
    confiabilidade: 'media',
    confiabilidade_motivo: 'Colaborativo',
    acesso: 'API Overpass',
  })

  it('aprova o exemplo do README', () => {
    expect(validarFontes({ fontes: [osm()] })).toEqual({
      problemas: [],
      ids: ['osm'],
      utilizaveis: ['osm'],
    })
  })

  it('aprova fonte não verificada sem termos', () => {
    const semTermos = { ...osm(), id: 'google', uso: 'nao-verificado', termos_url: undefined }
    const catalogo = { fontes: [osm(), { ...semTermos, termos_consultados_em: undefined }] }
    expect(validarFontes(catalogo)).toMatchObject({ problemas: [], utilizaveis: ['osm'] })
  })

  it('aprova catálogo sem coordenada quando a dúvida está escrita', () => {
    const catalogo = { fontes: [{ ...osm(), dados: ['nome'] }], duvidas: ['Sem coordenada'] }
    expect(validarFontes(catalogo).problemas).toEqual([])
  })

  const casos: [string, unknown][] = [
    ['uso afirmado sem termos', { fontes: [{ ...osm(), uso: 'sim', termos_url: undefined }] }],
    ['com-condicao sem condicao', { fontes: [{ ...osm(), condicao: undefined }] }],
    ['id repetido', { fontes: [osm(), osm()] }],
    ['tipo fora da lista', { fontes: [{ ...osm(), tipo: 'blog' }] }],
    ['dado fora da lista', { fontes: [{ ...osm(), dados: ['email'] }] }],
    ['nenhuma fonte utilizável dá coordenadas', { fontes: [{ ...osm(), dados: ['nome'] }] }],
    ['coordenada só em fonte proibida', { fontes: [{ ...osm(), uso: 'nao' }] }],
    ['catálogo vazio', { fontes: [] }],
  ]

  for (const [nome, catalogo] of casos) {
    it(`recusa: ${nome}`, () => {
      expect(validarFontes(catalogo).problemas).not.toEqual([])
    })
  }
})

describe('validarEsporte', () => {
  const escola = () => ({
    tipo: 'escola',
    descricao: 'Escola ou clube que dá aula',
    conta_como_local: true,
    motivo: 'Tem endereço fixo',
    geometria: 'ponto',
    termos_de_busca: ['escola de surf'],
    fontes: ['osm'],
    sinais_de_ativo: [],
    exemplos: [{ nome: 'Escola X', cidade: 'Vitória', fonte_url: 'https://exemplo.com.br' }],
  })

  const valido = () => ({
    esporte: 'surf',
    pesquisado_em: '2026-09-18',
    tipos_de_local: [escola()],
    por_cidade: [
      { cidade: 'Vitória', expectativa: 'ha' },
      { cidade: 'Vila Velha', expectativa: 'ha' },
      { cidade: 'Cariacica', expectativa: 'nao-ha', nota: 'Sem litoral' },
      { cidade: 'Serra', expectativa: 'desconhecido' },
    ],
    criterio_de_completo: 'Consultou osm nas quatro cidades',
    duvidas: [] as string[],
  })

  const validar = (conteudo: unknown, caminho = 'esportes/surf.json') =>
    validarEsporte(caminho, conteudo, ['osm', 'google'], ['osm'], CIDADES, SLUGS)

  it('aprova o exemplo do README', () => {
    expect(validar(valido())).toEqual([])
  })

  it('aprova tipo que não conta, sem exemplo nem fonte', () => {
    const naoConta = {
      ...escola(),
      tipo: 'piscina-de-condominio',
      conta_como_local: false,
      termos_de_busca: [],
      fontes: [],
      exemplos: [],
    }
    expect(validar({ ...valido(), tipos_de_local: [escola(), naoConta] })).toEqual([])
  })

  it('aprova linha que conta quando a dúvida está escrita', () => {
    const arquivo = {
      ...valido(),
      tipos_de_local: [{ ...escola(), geometria: 'linha' }],
      duvidas: ['Ciclovia é linha; a sport_locations só guarda ponto'],
    }
    expect(validar(arquivo)).toEqual([])
  })

  const casos: [string, (arquivo: ReturnType<typeof valido>) => unknown, string?][] = [
    [
      'tipo que conta sem exemplo',
      (a) => ({ ...a, tipos_de_local: [{ ...escola(), exemplos: [] }] }),
    ],
    [
      'tipo que conta sem termos de busca',
      (a) => ({ ...a, tipos_de_local: [{ ...escola(), termos_de_busca: [] }] }),
    ],
    [
      'fonte citada fora do catálogo',
      (a) => ({ ...a, tipos_de_local: [{ ...escola(), fontes: ['osm', 'instagram'] }] }),
    ],
    [
      'tipo que conta só com fonte não verificada',
      (a) => ({ ...a, tipos_de_local: [{ ...escola(), fontes: ['google'] }] }),
    ],
    [
      'exemplo em cidade fora do alvo',
      (a) => ({
        ...a,
        tipos_de_local: [
          {
            ...escola(),
            exemplos: [{ nome: 'X', cidade: 'Guarapari', fonte_url: 'https://x.com' }],
          },
        ],
      }),
    ],
    [
      'linha que conta sem dúvida registrada',
      (a) => ({ ...a, tipos_de_local: [{ ...escola(), geometria: 'linha' }] }),
    ],
    ['tipo repetido', (a) => ({ ...a, tipos_de_local: [escola(), escola()] })],
    ['nenhum tipo de local', (a) => ({ ...a, tipos_de_local: [] })],
    ['cidade faltando', (a) => ({ ...a, por_cidade: a.por_cidade.slice(0, 3) })],
    [
      'nao-ha sem nota',
      (a) => ({
        ...a,
        por_cidade: [...a.por_cidade.slice(0, 3), { cidade: 'Serra', expectativa: 'nao-ha' }],
      }),
    ],
    ['esporte diferente do arquivo', (a) => ({ ...a, esporte: 'skate' })],
    ['pesquisa no futuro', (a) => ({ ...a, pesquisado_em: '2999-01-01' })],
    ['campo com erro de digitação', (a) => ({ ...a, duvida: [] })],
    [
      'esporte fora do catálogo',
      (a) => ({ ...a, esporte: 'quadribol' }),
      'esportes/quadribol.json',
    ],
    ['arquivo fora de esportes/', (a) => a, 'surf.json'],
  ]

  for (const [nome, estraga, caminho] of casos) {
    it(`recusa: ${nome}`, () => {
      expect(validar(estraga(valido()), caminho)).not.toEqual([])
    })
  }
})
