import { describe, expect, it } from 'vitest'

import {
  enderecoDoLocal,
  lerNucleos,
  nomeDoNucleo,
  semProfessor,
  textoDaNoticia,
} from './vilavelha'

const NOTICIA = `<html><body><p>Menu</p>
<p>Confira os n&uacute;cleos esportivos que possuem vagas</p>
<p><strong>Basquete &ndash; 20 vagas</strong></p>
<p>Jabaet&eacute; &ndash; 10 vagas</p>
<p>Segundas e quartas-feiras, das 18 &agrave;s 20h</p>
<p>Local: Quadra de Jabaet&eacute;</p>
<p>Dan&ccedil;a e ritmos &ndash; 1.320 vagas</p>
<p>Ara&ccedil;as &ndash; 45 vagas</p>
<p>Segundas e quartas-feiras, das 19h30 &agrave;s 20h30 &ndash; com o professor Thiago Pinheiro</p>
<p>Local: Pra&ccedil;a de Ara&ccedil;as</p>
<p>Boxe &ndash; 10 vagas</p>
<p>Ulisses Guimar&atilde;es &ndash; 10 vagas</p>
<p>Local: Avenida Evaldo Braga, s/ n&ordm;, Ulisses Guimar&atilde;es</p>
<p>V&ocirc;lei de quadra &ndash; Cobil&acirc;ndia &ndash; 10 vagas</p>
<p>Ter&ccedil;as, quintas e sextas-feiras, das 11:30 &agrave;s 13:00h</p>
<p>Local: UMEF Paulo Mares Guia - Pra&ccedil;a Arari&uacute;s, 163, Cobil&acirc;ndia</p>
<p>Compartilhe</p></body></html>`

describe('núcleos de Vila Velha', () => {
  const nucleos = lerNucleos(textoDaNoticia(NOTICIA))

  it('lê a lista da notícia: modalidade, esporte, bairro, local e horário sem professor', () => {
    expect(nucleos).toEqual([
      {
        modalidade: 'Basquete',
        esporte: 'basquete',
        bairro: 'Jabaeté',
        local: 'Quadra de Jabaeté',
        horarios: ['Segundas e quartas-feiras, das 18 às 20h'],
      },
      {
        modalidade: 'Dança e ritmos',
        esporte: 'danca',
        bairro: 'Araças',
        local: 'Praça de Araças',
        horarios: ['Segundas e quartas-feiras, das 19h30 às 20h30'],
      },
      {
        modalidade: 'Boxe',
        esporte: null,
        bairro: 'Ulisses Guimarães',
        local: 'Avenida Evaldo Braga, s/ nº, Ulisses Guimarães',
        horarios: [],
      },
      {
        modalidade: 'Vôlei de quadra',
        esporte: 'volei',
        bairro: 'Cobilândia',
        local: 'UMEF Paulo Mares Guia - Praça Arariús, 163, Cobilândia',
        horarios: ['Terças, quintas e sextas-feiras, das 11:30 às 13:00h'],
      },
    ])
  })

  it('tira o endereço e o nome do lugar do "Local:"', () => {
    expect(enderecoDoLocal(nucleos[3]!.local)).toBe('Praça Arariús, 163')
    expect(enderecoDoLocal('Quadra de Jabaeté')).toBe('')
    expect(nomeDoNucleo(nucleos[3]!)).toBe('UMEF Paulo Mares Guia')
    expect(nomeDoNucleo(nucleos[2]!)).toBe('Núcleo esportivo (Ulisses Guimarães)')
    expect(nomeDoNucleo({ local: 'Praça do bairro', bairro: 'Riviera da Barra' })).toBe(
      'Praça do bairro (Riviera da Barra)',
    )
    expect(
      nomeDoNucleo({ local: 'Av. Estudante José Júlio de Souza, s/n', bairro: 'Itaparica' }),
    ).toBe('Núcleo esportivo (Itaparica)')
  })

  it('tira o nome do professor do horário', () => {
    expect(
      semProfessor(
        'Terças e quintas, das 7 às 8 horas (professora Fabiane Santos) e das 8h10 às 9h',
      ),
    ).toBe('Terças e quintas, das 7 às 8 horas e das 8h10 às 9h')
  })
})
