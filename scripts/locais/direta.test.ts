import { describe, expect, it } from 'vitest'

import {
  candidatoDaPagina,
  chaveDaUrl,
  nomeDoTitulo,
  paginasDaBusca,
  praiasNoTexto,
} from './direta'

describe('busca direta por esporte', () => {
  it('tira o nome do título do Instagram e do site', () => {
    expect(
      nomeDoTitulo('Moulin Surf School (@moulinsurfschool) • Instagram photos and videos'),
    ).toBe('Moulin Surf School')
    expect(nomeDoTitulo('Toca Escalada Indoor - Ginásio de escalada em Vitória')).toBe(
      'Toca Escalada Indoor',
    )
  })

  it('uma chave por perfil ou domínio; post do Instagram só com autor', () => {
    expect(chaveDaUrl('https://www.instagram.com/TocaEscalada/reels/')).toBe(
      'instagram.com/tocaescalada',
    )
    expect(chaveDaUrl('https://www.instagram.com/p/DAbc123xyz/', 'Toca (@tocaescalada)')).toBe(
      'instagram.com/tocaescalada',
    )
    expect(chaveDaUrl('https://www.instagram.com/p/DAbc123xyz/')).toBeNull()
    expect(chaveDaUrl('https://www.facebook.com/picodosup/')).toBe('facebook.com/picodosup')
    expect(chaveDaUrl('https://www.facebook.com/groups/123/')).toBeNull()
    expect(chaveDaUrl('https://www.tocaescalada.com.br/aulas?x=1')).toBe('tocaescalada.com.br')
  })

  it('deixa fora agregador e plataforma, marca notícia, e junta a mesma chave', () => {
    const paginas = paginasDaBusca([
      {
        title: 'Toca (@tocaescalada) • Instagram',
        link: 'https://www.instagram.com/tocaescalada/',
      },
      { title: 'Post', link: 'https://www.instagram.com/p/DAbc123xyz/', snippet: '@tocaescalada' },
      { title: 'Toca — TripAdvisor', link: 'https://www.tripadvisor.com.br/x' },
      { title: 'Vídeo', link: 'https://www.youtube.com/watch?v=1' },
      { title: 'Escalada cresce no ES', link: 'https://www.agazeta.com.br/esportes/x' },
    ])
    expect(paginas.map((p) => [p.chave, p.tipo])).toEqual([
      ['instagram.com/tocaescalada', 'instagram'],
      ['agazeta.com.br', 'noticia'],
    ])
  })

  it('o candidato sem CNPJ usa o perfil quando o título não distingue o local', () => {
    const pagina = {
      chave: 'instagram.com/almar.027',
      tipo: 'instagram' as const,
      nome: 'Vitória',
      url: 'https://www.instagram.com/almar.027/',
      trecho: '',
    }
    expect(candidatoDaPagina(pagina)).toMatchObject({
      cnpj: 'direta:instagram.com/almar.027',
      nome_fantasia: 'almar 027',
      endereco: '',
      pagina: 'https://www.instagram.com/almar.027/',
    })
  })
})

describe('escola de praia', () => {
  it('acha as praias da cidade no texto, sem acento e sem caixa', () => {
    expect(praiasNoTexto('serra', 'Aulas diárias na praia de MANGUINHOS e em Jacaraipe')).toEqual([
      'Manguinhos',
      'Jacaraípe',
    ])
    expect(praiasNoTexto('vila-velha', 'Escola na Praia de Camburi')).toEqual([])
    expect(praiasNoTexto('cariacica', 'Praia da Costa')).toEqual([])
  })
})
