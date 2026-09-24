import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { findSport } from '@/features/sports/catalog'
import { editorialDoEsporte } from '@/features/sports/editorial'

import { lerPesquisa, slugDoNome } from './pesquisa'

/** Um esporte no formato da pesquisa, com os blocos que o teste não mexe já preenchidos. */
function pesquisa(nome: string, blocos: Record<string, string> = {}): string {
  const padrao: Record<string, string> = {
    Descrição: 'Uma descrição.',
    'Sua primeira vez': 'A primeira aula.',
    'Orientação para iniciante': 'Um conselho.\n— Uma entidade',
    'Dúvidas de quem começa': '- **Uma pergunta?** Uma resposta.',
    'História curta': 'Curta.',
    'História completa': 'Completa.',
    'No Espírito Santo': 'Em Vitória.',
    'Custo de entrada': 'R$ 10 (set/2026).',
    Benefícios: '- Um\n- Dois\n- Três',
    Curiosidade: 'Um fato.',
  }
  const texto = Object.entries({ ...padrao, ...blocos })
    .map(([titulo, conteudo]) => `### ${titulo}\n${conteudo}\n`)
    .join('\n')
  return `# ${nome}\n\n## Dossiê\n### Origem e história\n- Algo [1].\n\n## Textos para a tela\n${texto}\n## Fontes\n1. Uma fonte\n\n---\n`
}

/** O único esporte do texto: os testes de formato montam um só. */
function umEsporte(markdown: string) {
  const [esporte] = lerPesquisa(markdown)
  if (!esporte) throw new Error('a pesquisa não trouxe esporte nenhum')
  return esporte
}

describe('lerPesquisa', () => {
  it('lê o nome, o slug e os blocos da tela, e deixa o dossiê de fora', () => {
    const esporte = umEsporte(`# Abertura\n\nTexto solto.\n\n${pesquisa('Stand Up Paddle')}`)

    expect(esporte.nome).toBe('Stand Up Paddle')
    expect(esporte.slug).toBe('stand-up-paddle')
    expect(esporte.catalogo).toEqual({
      description: 'Uma descrição.',
      benefits: ['Um', 'Dois', 'Três'],
      fact: 'Um fato.',
      howToStart: 'A primeira aula.',
    })
    expect(esporte.editorial).toEqual({
      historiaCurta: 'Curta.',
      historiaCompleta: 'Completa.',
      orientacao: { texto: 'Um conselho.', autor: 'Uma entidade' },
      duvidas: [{ pergunta: 'Uma pergunta?', resposta: 'Uma resposta.' }],
      noEspiritoSanto: 'Em Vitória.',
      custo: 'R$ 10 (set/2026).',
    })
    expect(esporte.vazios).toEqual([])
  })

  it('lê as dúvidas em lista e em parágrafos, os dois formatos da pesquisa', () => {
    const emLista = '- **Preciso comprar?** Não.\n- **E se eu cair?** Tem colchão.'
    const emParagrafos = '**Preciso comprar?**\nNão.\n\n**E se eu cair?**\nTem colchão.'
    const esperado = [
      { pergunta: 'Preciso comprar?', resposta: 'Não.' },
      { pergunta: 'E se eu cair?', resposta: 'Tem colchão.' },
    ]

    for (const duvidas of [emLista, emParagrafos]) {
      const esporte = umEsporte(pesquisa('Surf', { 'Dúvidas de quem começa': duvidas }))
      expect(esporte.editorial.duvidas).toEqual(esperado)
    }
  })

  it('tira as marcas de fonte e deixa os colchetes que são texto', () => {
    const esporte = umEsporte(
      pesquisa('Surf', {
        Descrição: 'Remar cansa [3]. Muito [4][18].',
        'Orientação para iniciante': '"Nade [atividade física] […] sempre" [2]\n— Sobrasa [5]',
      }),
    )

    expect(esporte.catalogo.description).toBe('Remar cansa. Muito.')
    expect(esporte.editorial.orientacao).toEqual({
      texto: '"Nade [atividade física] […] sempre"',
      autor: 'Sobrasa',
    })
  })

  it('bloco vazio não vira texto, e fica anotado', () => {
    const esporte = umEsporte(
      pesquisa('Basquete', {
        Descrição: '(vazio — sem fonte nesta rodada)',
        'No Espírito Santo': '',
        'Custo de entrada': '(vazio)',
      }),
    )

    expect(esporte.catalogo.description).toBeUndefined()
    expect(esporte.editorial).not.toHaveProperty('noEspiritoSanto')
    expect(esporte.editorial).not.toHaveProperty('custo')
    expect(esporte.vazios).toEqual(['Descrição', 'No Espírito Santo', 'Custo de entrada'])
  })

  it('recusa o que não sabe ler, em vez de adivinhar', () => {
    expect(() => lerPesquisa(pesquisa('Surf', { Benefícios: '- Um\n- Dois' }))).toThrow(
      /de 3 a 5, e vieram 2/,
    )
    expect(() =>
      lerPesquisa(pesquisa('Surf', { 'Orientação para iniciante': 'Sem autor.' })),
    ).toThrow(/— autor/)
    expect(() => lerPesquisa(pesquisa('Surf', { 'Um bloco novo': 'x' }))).toThrow(
      /bloco desconhecido/,
    )
  })

  it('tira o acento do nome no slug', () => {
    expect(slugDoNome('Judô')).toBe('judo')
    expect(slugDoNome('Jiu-Jitsu')).toBe('jiu-jitsu')
    expect(slugDoNome('Dança')).toBe('danca')
  })
})

/**
 * A pesquisa de verdade, contra o que está no app. Se alguém editar à mão um arquivo gerado, ou
 * trocar a pesquisa sem rodar `npm run esportes:textos`, é aqui que aparece.
 */
describe('a pesquisa em data/esportes/', () => {
  const pasta = join(process.cwd(), 'data', 'esportes')
  const esportes = readdirSync(pasta)
    .filter((nome) => /^pesquisa-.*\.md$/.test(nome))
    .sort()
    .flatMap((nome) => lerPesquisa(readFileSync(join(pasta, nome), 'utf8')))
  const ultimo = new Map(esportes.map((esporte) => [esporte.slug, esporte]))

  it('cobre os 20 esportes do catálogo', () => {
    expect([...ultimo.keys()].filter((slug) => !findSport(slug))).toEqual([])
    expect(ultimo.size).toBe(20)
  })

  it.each([...ultimo.values()].map((esporte) => [esporte.slug, esporte] as const))(
    '%s: o app mostra o que a pesquisa traz',
    (slug, esporte) => {
      expect(editorialDoEsporte(slug)).toEqual(esporte.editorial)
      expect(findSport(slug)).toMatchObject(esporte.catalogo)
    },
  )
})
