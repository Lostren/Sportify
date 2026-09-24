import { describe, expect, it } from 'vitest'

import {
  anuncioDoFiltro,
  horarioCurto,
  nivelNoFiltro,
  ordemDosEsportes,
  situacaoDaLista,
  urlDaComunidade,
  urlDoGrupoNovo,
} from './lista'

const CIDADE = '6f1c1b1e-3d2a-4c5b-9e8f-0a1b2c3d4e5f'

describe('situacaoDaLista', () => {
  it('sem grupo nenhum no banco é o lançamento, com ou sem filtro', () => {
    const base = { paraDescobrir: 0, meusNoEsporte: 0, existeAlgumGrupo: false }
    expect(situacaoDaLista({ ...base, filtros: {} })).toBe('lancamento')
    expect(situacaoDaLista({ ...base, filtros: { esporte: 'surf', nivel: 'avancado' } })).toBe(
      'lancamento',
    )
  })

  it('com grupos de outras pessoas no filtro, mostra a lista', () => {
    expect(
      situacaoDaLista({
        filtros: { esporte: 'surf' },
        paraDescobrir: 2,
        meusNoEsporte: 1,
        existeAlgumGrupo: true,
      }),
    ).toBe('grupos')
  })

  it('o esporte sem grupo nenhum convida a criar o primeiro', () => {
    expect(
      situacaoDaLista({
        filtros: { esporte: 'surf' },
        paraDescobrir: 0,
        meusNoEsporte: 0,
        existeAlgumGrupo: true,
      }),
    ).toBe('vazioDoEsporte')
  })

  it('o esporte em que só há os grupos da pessoa não finge estar vazio', () => {
    expect(
      situacaoDaLista({
        filtros: { esporte: 'surf' },
        paraDescobrir: 0,
        meusNoEsporte: 1,
        existeAlgumGrupo: true,
      }),
    ).toBe('soOsSeus')
  })

  it('cidade ou nível ligados pedem para afrouxar, e não para criar', () => {
    const base = { paraDescobrir: 0, meusNoEsporte: 0, existeAlgumGrupo: true }
    expect(situacaoDaLista({ ...base, filtros: { esporte: 'surf', cidadeId: CIDADE } })).toBe(
      'vazioComFiltros',
    )
    expect(situacaoDaLista({ ...base, filtros: { nivel: 'avancado' } })).toBe('vazioComFiltros')
  })

  it('sem filtro e sem nada para descobrir, tudo o que existe é da pessoa', () => {
    expect(
      situacaoDaLista({ filtros: {}, paraDescobrir: 0, meusNoEsporte: 2, existeAlgumGrupo: true }),
    ).toBe('soOsSeus')
  })
})

describe('urlDaComunidade', () => {
  it('sem filtro é a rota pura', () => {
    expect(urlDaComunidade({})).toBe('/comunidade')
  })

  it('escreve os filtros sempre na mesma ordem, e só os que têm valor', () => {
    expect(urlDaComunidade({ nivel: 'todos', esporte: 'surf' })).toBe(
      '/comunidade?esporte=surf&nivel=todos',
    )
    expect(urlDaComunidade({ cidadeId: CIDADE })).toBe(`/comunidade?cidadeId=${CIDADE}`)
  })
})

describe('urlDoGrupoNovo', () => {
  it('leva o esporte quando há um', () => {
    expect(urlDoGrupoNovo('beach-tennis')).toBe('/comunidade/novo?esporte=beach-tennis')
    expect(urlDoGrupoNovo(null)).toBe('/comunidade/novo')
  })
})

describe('horarioCurto', () => {
  it('troca só a vírgula que separa os dias da hora', () => {
    expect(horarioCurto([2, 4], '06:00:00')).toBe('Terças e quintas · 6h')
    expect(horarioCurto([1, 3, 5], '07:30:00')).toBe('Segundas, quartas e sextas · 7h30')
    expect(horarioCurto([1, 2, 3, 4, 5, 6, 7], '06:00')).toBe('Todo dia · 6h')
  })

  it('grupo que não disse quando treina continua sem frase', () => {
    expect(horarioCurto(null, null)).toBeNull()
    expect(horarioCurto([6], null)).toBeNull()
  })
})

describe('nivelNoFiltro', () => {
  it('encurta o que não cabe na pílula', () => {
    expect(nivelNoFiltro('iniciante')).toEqual({
      rotulo: 'Para quem está começando',
      curto: 'Começando',
    })
    expect(nivelNoFiltro('todos').curto).toBe('Todos os níveis')
  })
})

describe('ordemDosEsportes', () => {
  const catalogo = [
    { slug: 'surf', name: 'Surf' },
    { slug: 'corrida', name: 'Corrida' },
    { slug: 'volei', name: 'Vôlei' },
    { slug: 'basquete', name: 'Basquete' },
  ]

  it('põe o ativo à parte e segue a ordem do resultado', () => {
    const ordem = ordemDosEsportes({
      catalogo,
      doResultado: ['volei', 'surf', 'corrida'],
      ativo: 'surf',
    })
    expect(ordem.ativo?.slug).toBe('surf')
    expect(ordem.outros.map((esporte) => esporte.slug)).toEqual(['volei', 'corrida', 'basquete'])
  })

  it('sem resultado nem ativo, é a ordem alfabética', () => {
    const ordem = ordemDosEsportes({ catalogo, doResultado: [], ativo: null })
    expect(ordem.ativo).toBeNull()
    expect(ordem.outros.map((esporte) => esporte.name)).toEqual([
      'Basquete',
      'Corrida',
      'Surf',
      'Vôlei',
    ])
  })

  it('ignora slug que o catálogo não conhece', () => {
    const ordem = ordemDosEsportes({ catalogo, doResultado: ['quadribol'], ativo: 'quadribol' })
    expect(ordem.ativo).toBeNull()
    expect(ordem.outros).toHaveLength(4)
  })
})

describe('anuncioDoFiltro', () => {
  it('diz o filtro e a contagem', () => {
    expect(anuncioDoFiltro({ esporte: 'Surf', cidade: null, nivel: null, quantidade: 3 })).toBe(
      'Mostrando grupos de Surf. 3 grupos.',
    )
    expect(
      anuncioDoFiltro({ esporte: null, cidade: 'Serra', nivel: 'avancado', quantidade: 0 }),
    ).toBe(
      'Mostrando grupos de todos os esportes em Serra (nível avançado). Nenhum grupo encontrado.',
    )
  })
})
