import { describe, expect, it } from 'vitest'

import { type Candidato } from './candidatos'
import {
  conferir,
  dataDoSinal,
  dozeMesesAntes,
  extrairDoSite,
  lerJson,
  lerLista,
  lerResposta,
  modalidadesEm,
  montarPedido,
  montarPedidoLote,
  type Resultado,
} from './verificacao'

function aberto(sobre: Partial<Resultado> = {}): Resultado {
  return {
    classificacao: 'aberto',
    esportes: ['danca'],
    fora_do_catalogo: [],
    prova_url: 'https://www.instagram.com/escolaexemplo/',
    endereco_prova: 'Rua Exemplo, 100, Jardim da Penha',
    sinal_url: '',
    sinal_ativo: 'post de aula',
    sinal_ativo_data: '2026-08-10',
    observacao: '',
    ...sobre,
  }
}

const DESDE = '2025-09-18'

describe('lerResposta', () => {
  it('lê o JSON entre crases', () => {
    const texto = '```json\n' + JSON.stringify(aberto()) + '\n```'
    expect(lerResposta(texto)?.classificacao).toBe('aberto')
  })

  it('recusa classificação fora da lista', () => {
    expect(lerResposta(JSON.stringify(aberto({ classificacao: 'talvez' as never })))).toBeNull()
  })

  it('recusa texto sem JSON', () => {
    expect(lerResposta('não consegui')).toBeNull()
  })
})

describe('dataDoSinal', () => {
  it.each([
    ['2026-08-10', '2026-08-10'],
    ['2026-08', '2026-08'],
    ['2026', '2026'],
    ['2026 (ativo recentemente)', null],
    ['Junho 2026', null],
    ['2026-13', null],
    ['', null],
  ])('%s vira %s', (entrada, saida) => {
    expect(dataDoSinal(entrada)).toBe(saida)
  })
})

describe('conferir', () => {
  it('mantém o aberto que passa em tudo', () => {
    expect(conferir(aberto(), DESDE).classificacao).toBe('aberto')
  })

  it('rebaixa endereço sem número (o erro do Haiku no teste de dança)', () => {
    const r = conferir(aberto({ endereco_prova: 'Jardim Camburi, Vitória-ES' }), DESDE)
    expect(r.classificacao).toBe('endereco-nao-confirmado')
    expect(r.observacao).toContain('conferência')
  })

  it.each([
    'https://www.apontador.com.br/local/x',
    'https://www.encontravitoria.com.br/guia/x',
    'https://wellhub.com/pt-br/search/partners/x',
    'https://cnpj.biz/123',
  ])('rebaixa prova em %s', (url) => {
    expect(conferir(aberto({ prova_url: url }), DESDE).classificacao).toBe(
      'endereco-nao-confirmado',
    )
  })

  it('rebaixa sem URL', () => {
    expect(conferir(aberto({ prova_url: '' }), DESDE).classificacao).toBe('endereco-nao-confirmado')
  })

  it('rebaixa data vaga', () => {
    expect(
      conferir(aberto({ sinal_ativo_data: '2026 (ativo recentemente)' }), DESDE).classificacao,
    ).toBe('sem-evidencia-recente')
  })

  it('rebaixa data antiga, e aceita o mês da janela', () => {
    expect(conferir(aberto({ sinal_ativo_data: '2025-08' }), DESDE).classificacao).toBe(
      'sem-evidencia-recente',
    )
    expect(conferir(aberto({ sinal_ativo_data: '2025-09' }), DESDE).classificacao).toBe('aberto')
  })

  it('aceita o ano inteiro só quando ele cabe na janela', () => {
    expect(conferir(aberto({ sinal_ativo_data: '2026' }), DESDE).classificacao).toBe('aberto')
    expect(conferir(aberto({ sinal_ativo_data: '2025' }), DESDE).classificacao).toBe(
      'sem-evidencia-recente',
    )
  })

  it('rebaixa a data que é o próprio dia da checagem', () => {
    const r = conferir(aberto({ sinal_ativo_data: '2026-09-18' }), DESDE, '2026-09-18')
    expect(r.classificacao).toBe('sem-evidencia-recente')
  })

  it('tira esporte fora do catálogo', () => {
    expect(conferir(aberto({ esportes: ['danca', 'capoeira'] }), DESDE).esportes).toEqual(['danca'])
  })

  it('não mexe no que não é aberto', () => {
    const r = aberto({ classificacao: 'nao-encontrado', prova_url: '' })
    expect(conferir(r, DESDE).classificacao).toBe('nao-encontrado')
  })
})

describe('montarPedido e dozeMesesAntes', () => {
  it('preenche os campos do modelo', () => {
    const c: Candidato = {
      cnpj: '1',
      nome_fantasia: 'BALE EXEMPLO',
      cnae_principal: '8592901',
      inicio: '2020-01-01',
      endereco: 'RUA X, 10',
      bairro: 'CENTRO',
      cep: '29000000',
      coordenada: null,
    }
    const pedido = montarPedido('{cidade}: {dados} desde {desde}', c, 'Vitória', DESDE)
    expect(pedido).toBe(
      'Vitória: BALE EXEMPLO | RUA X, 10, CENTRO, CEP 29000000 | início 2020-01-01 desde 2025-09-18',
    )
  })

  it('volta um ano', () => {
    expect(dozeMesesAntes('2026-09-18')).toBe('2025-09-18')
  })
})

describe('lerJson', () => {
  it('lê o objeto entre crases', () => {
    expect(lerJson('```json\n{"instagram":"@x"}\n```')).toEqual({ instagram: '@x' })
  })

  it('devolve null sem JSON', () => {
    expect(lerJson('nada')).toBeNull()
  })
})

describe('modalidadesEm', () => {
  it.each([
    ['Ballet Clássico, Jazz e Contemporâneo', ['danca']],
    ['Aulas de Zumba e musculação', ['danca', 'musculacao']],
    ['Kitesurf em Camburi', ['kitesurf']],
    ['Escola de surf', ['surf']],
    ['Futevôlei na praia', []],
    ['Beach tennis', ['beach-tennis']],
    ['Hatha Yoga', ['yoga']],
  ])('%s', (texto, esportes) => {
    expect(modalidadesEm(texto)).toEqual(esportes)
  })
})

describe('extrairDoSite', () => {
  const html = `<html><head><style>.a{}</style><script>var x = "Rua Falsa, 1"</script></head>
    <body><h1>Escola de Dança</h1><p>Aulas de Ballet e Jazz.</p>
    <p>Rua Doutor Dido Fontes, 775 - Jardim da Penha</p>
    <p>Postado em 16/06/2026. Atualizado 2025-01-10.</p></body></html>`

  it('tira endereço, a data mais recente e as modalidades', () => {
    expect(extrairDoSite(html)).toEqual({
      endereco: 'Rua Doutor Dido Fontes, 775',
      data: '2026-06-16',
      esportes: ['danca'],
    })
  })

  it('ignora o que está em script', () => {
    expect(extrairDoSite('<script>Rua Falsa, 1</script><p>sem endereço</p>').endereco).toBe('')
  })

  it('site sem nada', () => {
    expect(extrairDoSite('')).toEqual({ endereco: '', data: '', esportes: [] })
  })
})

describe('montarPedidoLote e lerLista', () => {
  const c = (nome: string): Candidato => ({
    cnpj: nome,
    nome_fantasia: nome,
    cnae_principal: '8592901',
    inicio: '2020-01-01',
    endereco: 'RUA X, 10',
    bairro: 'CENTRO',
    cep: '29000000',
    coordenada: null,
  })

  it('numera o lote', () => {
    expect(montarPedidoLote('{n} em {cidade}:\n{lista}', [c('A'), c('B')], 'Vitória', DESDE)).toBe(
      '2 em Vitória:\n1. A | RUA X, 10, CENTRO, CEP 29000000\n2. B | RUA X, 10, CENTRO, CEP 29000000',
    )
  })

  it('lê a lista e completa o que faltar', () => {
    expect(lerLista('```json\n[{"instagram":"@a"}]\n```', 2)).toEqual([{ instagram: '@a' }, {}])
  })

  it('texto sem lista vira itens vazios', () => {
    expect(lerLista('nada', 2)).toEqual([{}, {}])
  })
})
