import { describe, expect, it } from 'vitest'

import {
  enderecoDoLocal,
  esportesDoTipo,
  lerNucleos,
  lugarDaLista,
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

describe('relação de quadras e campos', () => {
  const lugar = (id: number, nome: string, bairro: string, endereco: string, tipo: string) => ({
    id,
    nome,
    bairro,
    endereco,
    tipo,
    latitude: -20.35,
    longitude: -40.3,
  })
  const lista = [
    lugar(
      11,
      'Praça Esportiva do Ibes',
      'Ibes',
      'Praça Assis Chateaubriand - Entre as Ruas José Floriano Canal',
      'Quadra Poliesportiva e Campo de Areia',
    ),
    lugar(
      21,
      'Ginásio Poliesportivo Presidente João Goulart (Tartarugão)',
      'Santa Mônica',
      'Rua Três',
      'Ginásio Poliesportivo',
    ),
    lugar(
      10,
      'Quadra de Novo México',
      'Novo México',
      'Praça Djalma Miranda Rodrigues - Entre as Ruas Rosa de Prata',
      'Quadra Poliesportiva',
    ),
    lugar(
      12,
      'Campo de Vila Nova',
      'Vila Nova',
      'Praça Tio Souza - Entre a Av. Junior Marangoni',
      'Campo de Areia',
    ),
    lugar(
      54,
      'Campo de Barramares',
      'Barramares',
      'Entre as Avenidas Califórnia e Boa Vista',
      'Campo Gramado',
    ),
  ]

  it('esportes pelo tipo: quadra e ginásio em três esportes, campo em futebol', () => {
    expect(esportesDoTipo('Quadra Poliesportiva e Campo Society')).toEqual([
      'futebol',
      'volei',
      'basquete',
    ])
    expect(esportesDoTipo('Ginásio Poliesportivo')).toEqual(['futebol', 'volei', 'basquete'])
    expect(esportesDoTipo('Campo de Areia')).toEqual(['futebol'])
  })

  it('casa o núcleo pelo nome do lugar ou da praça, na cidade toda', () => {
    expect(lugarDaLista({ local: 'Praça Assis Chateaubriand', bairro: 'Ibes' }, lista)?.id).toBe(11)
    expect(
      lugarDaLista(
        { local: 'Arena Tartarugão - Rua Itaperuna, 150', bairro: 'Coqueiral de Itaparica' },
        lista,
      )?.id,
    ).toBe(21)
  })

  it('casa o núcleo sem nome próprio com o único lugar do bairro', () => {
    expect(
      lugarDaLista({ local: 'Campo society do bairro', bairro: 'Barramares' }, lista)?.id,
    ).toBe(54)
  })

  it('não casa por rua nem por sobrenome solto', () => {
    expect(
      lugarDaLista(
        { local: 'Av. Estudante José Júlio de Souza, s/n', bairro: 'Praia de Itaparica' },
        lista,
      ),
    ).toBeUndefined()
    expect(
      lugarDaLista(
        {
          local: 'UMEI Diretora BelyCarlla Rodrigues Juniar - Rua Machado de Assis, 623',
          bairro: 'São Conrado',
        },
        lista,
      ),
    ).toBeUndefined()
    expect(
      lugarDaLista(
        { local: 'Praça Duque de Caxias – R. Sete de Setembro', bairro: 'Barramares' },
        lista,
      ),
    ).toBeUndefined()
  })
})
