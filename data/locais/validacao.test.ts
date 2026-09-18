import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { SPORTS } from '../../src/features/sports/catalog'
import { validarArquivo, type Cidade } from './validacao'

const AQUI = dirname(fileURLToPath(import.meta.url))
const MIGRATION_001 = join(
  AQUI,
  '..',
  '..',
  'supabase',
  'migrations',
  '20260804000001_extensions_and_cities.sql',
)

const alvos = JSON.parse(readFileSync(join(AQUI, 'alvos.json'), 'utf8')) as {
  cidades: Cidade[]
  esportes: { slug: string; nome: string }[]
}
const SLUGS = SPORTS.map((sport) => sport.slug)

/** Todo `.json` abaixo de `data/locais/`, menos o `alvos.json`, relativo à pasta. */
function arquivosDeLocais(): string[] {
  return readdirSync(AQUI, { recursive: true, encoding: 'utf8' })
    .filter((caminho) => caminho.endsWith('.json'))
    .map((caminho) => relative(AQUI, join(AQUI, caminho)).split('\\').join('/'))
    .filter((caminho) => caminho !== 'alvos.json')
}

function ler(caminho: string): unknown {
  return JSON.parse(readFileSync(join(AQUI, caminho), 'utf8'))
}

describe('data/locais/alvos.json', () => {
  it('tem exatamente os esportes do catálogo, com os mesmos nomes', () => {
    const doCatalogo = SPORTS.map((sport) => ({ slug: sport.slug, nome: sport.name }))
    const porSlug = (a: { slug: string }, b: { slug: string }) => a.slug.localeCompare(b.slug)

    expect([...alvos.esportes].sort(porSlug)).toEqual(doCatalogo.sort(porSlug))
  })

  /** As cidades são as do seed da migration 001: nome e centro iguais aos do banco. */
  it('tem exatamente as cidades da migration 001', () => {
    const seed = [
      ...readFileSync(MIGRATION_001, 'utf8').matchAll(
        /\('([^']+)',\s*'ES',\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)\)/g,
      ),
    ].map(([, nome, latitude, longitude]) => ({
      nome,
      latitude: Number(latitude),
      longitude: Number(longitude),
    }))

    expect(seed).toHaveLength(4)
    expect(
      alvos.cidades.map(({ nome, latitude, longitude }) => ({ nome, latitude, longitude })),
    ).toEqual(seed)
  })
})

describe('arquivos de data/locais/', () => {
  const arquivos = arquivosDeLocais()

  // Vazio até a primeira pesquisa chegar; `it.each` sem casos falharia, então o laço é
  // um teste só que lista todos os problemas de todos os arquivos de uma vez.
  it('seguem o formato do README.md', () => {
    const problemas = arquivos.flatMap((caminho) =>
      validarArquivo(caminho, ler(caminho), alvos.cidades, SLUGS).map(
        (problema) => `${caminho}: ${problema}`,
      ),
    )

    expect(problemas).toEqual([])
  })

  it('não repetem id entre arquivos', () => {
    const vistos = new Map<string, string>()
    const repetidos: string[] = []

    for (const caminho of arquivos) {
      const { locais = [] } = ler(caminho) as { locais?: { id?: string }[] }
      for (const { id } of locais) {
        if (!id) continue
        const anterior = vistos.get(id)
        if (anterior) repetidos.push(`${id} em ${anterior} e ${caminho}`)
        vistos.set(id, caminho)
      }
    }

    expect(repetidos).toEqual([])
  })
})

/**
 * O validador contra casos conhecidos. Sem isto, um validador quebrado que aprova tudo
 * passaria despercebido enquanto `data/locais/` estiver vazia.
 */
describe('validarArquivo', () => {
  const valido = () => ({
    cidade: 'Vitória',
    esporte: 'surf',
    cobertura: 'parcial',
    pesquisado_em: '2026-09-18',
    locais: [
      {
        id: 'vitoria-surf-escola-exemplo',
        nome: 'Escola de Surf Exemplo',
        ramo: 'estabelecimento',
        latitude: -20.2896,
        longitude: -40.2923,
        coordenada_origem: 'cnefe',
        cnpj: '12345678000190',
        site: 'https://exemplo.com.br',
        fontes: [{ url: 'https://exemplo.com.br/contato', consultado_em: '2026-09-18' }],
      },
    ],
  })

  const validar = (conteudo: unknown, caminho = 'vitoria/surf.json') =>
    validarArquivo(caminho, conteudo, alvos.cidades, SLUGS)

  it('aprova o exemplo do README', () => {
    expect(validar(valido())).toEqual([])
  })

  it('aprova percurso como ponto de referência', () => {
    const arquivo = valido()
    expect(validar({ ...arquivo, locais: [{ ...arquivo.locais[0]!, percurso: true }] })).toEqual([])
  })

  it('aprova cobertura ausente sem locais', () => {
    expect(validar({ ...valido(), cobertura: 'ausente', locais: [] })).toEqual([])
  })

  const casos: [string, (arquivo: ReturnType<typeof valido>) => unknown, string?][] = [
    [
      'latitude e longitude invertidas',
      (a) => {
        const [item] = a.locais
        a.locais = [{ ...item!, latitude: item!.longitude, longitude: item!.latitude }]
        return a
      },
    ],
    ['local sem fonte', (a) => ({ ...a, locais: [{ ...a.locais[0]!, fontes: [] }] })],
    [
      'local sem coordenada',
      (a) => {
        const semLatitude: Partial<(typeof a.locais)[number]> = { ...a.locais[0]! }
        delete semLatitude.latitude
        return { ...a, locais: [semLatitude] }
      },
    ],
    ['ausente com locais', (a) => ({ ...a, cobertura: 'ausente' })],
    ['parcial sem locais', (a) => ({ ...a, locais: [] })],
    ['ramo fora da lista', (a) => ({ ...a, locais: [{ ...a.locais[0]!, ramo: 'privado' }] })],
    [
      'local sem ramo',
      (a) => {
        const semRamo: Partial<(typeof a.locais)[number]> = { ...a.locais[0]! }
        delete semRamo.ramo
        return { ...a, locais: [semRamo] }
      },
    ],
    [
      'coordenada sem origem',
      (a) => {
        const semOrigem: Partial<(typeof a.locais)[number]> = { ...a.locais[0]! }
        delete semOrigem.coordenada_origem
        return { ...a, locais: [semOrigem] }
      },
    ],
    [
      'coordenada tirada do OpenStreetMap',
      (a) => ({ ...a, locais: [{ ...a.locais[0]!, coordenada_origem: 'osm' }] }),
    ],
    [
      'CNPJ com pontuação',
      (a) => ({ ...a, locais: [{ ...a.locais[0]!, cnpj: '12.345.678/0001-90' }] }),
    ],
    ['cobertura fora da lista', (a) => ({ ...a, cobertura: 'imported' })],
    ['cidade diferente da pasta', (a) => ({ ...a, cidade: 'Serra' })],
    ['esporte diferente do arquivo', (a) => ({ ...a, esporte: 'skate' })],
    [
      'id sem o prefixo da cidade e do esporte',
      (a) => ({
        ...a,
        locais: [{ ...a.locais[0]!, id: 'escola-exemplo' }],
      }),
    ],
    [
      'id com acento',
      (a) => ({ ...a, locais: [{ ...a.locais[0]!, id: 'vitoria-surf-escola-ção' }] }),
    ],
    [
      'campo com erro de digitação',
      (a) => ({ ...a, locais: [{ ...a.locais[0]!, endereço: 'x' }] }),
    ],
    ['site sem http', (a) => ({ ...a, locais: [{ ...a.locais[0]!, site: 'exemplo.com.br' }] })],
    ['data inexistente', (a) => ({ ...a, pesquisado_em: '2026-13-40' })],
    ['30 de fevereiro', (a) => ({ ...a, pesquisado_em: '2026-02-30' })],
    ['pesquisa no futuro', (a) => ({ ...a, pesquisado_em: '2999-01-01' })],
    ['pasta que não é cidade', (a) => a, 'guarapari/surf.json'],
    ['esporte fora do catálogo', (a) => ({ ...a, esporte: 'quadribol' }), 'vitoria/quadribol.json'],
    ['arquivo fora de uma pasta de cidade', (a) => a, 'surf.json'],
  ]

  for (const [nome, estraga, caminho] of casos) {
    it(`recusa: ${nome}`, () => {
      expect(validar(estraga(valido()), caminho)).not.toEqual([])
    })
  }
})
