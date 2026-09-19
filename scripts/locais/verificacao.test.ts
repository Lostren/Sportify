import { describe, expect, it } from 'vitest'

import {
  conferir,
  dataDoPost,
  lerBusca,
  dataDaBusca,
  palavrasDistintivas,
  dataDoSinal,
  dozeMesesAntes,
  extrairDoSite,
  textoDoHtml,
  doProprioLocal,
  julgar,
  lerJulgamento,
  lerPerfil,
  mesmoEndereco,
  musculacaoPorAcademia,
  type Evidencia,
  enderecoDoCnpjEm,
  foraDoCatalogoEm,
  modalidadesEm,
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

describe('lerJulgamento e julgar', () => {
  const evidencia = (autor_conferido: boolean) =>
    ({ sinal: { autor_conferido } }) as unknown as Evidencia
  const julgamento = {
    cnpj: '1',
    endereco_ok: true,
    sinal_ok: true,
    esportes: ['danca', 'pilates'],
    observacao: '',
  }

  it('lê o array entre crases e recusa texto sem array', () => {
    expect(lerJulgamento('```json\n' + JSON.stringify([julgamento]) + '\n```')).toEqual([
      julgamento,
    ])
    expect(lerJulgamento('não consegui')).toBeNull()
  })

  it('fica com os esportes do catálogo que o juiz leu', () => {
    expect(julgar(aberto(), julgamento, evidencia(false)).esportes).toEqual(['danca'])
  })

  it('rebaixa o que o juiz não aceitou', () => {
    const semEndereco = { ...julgamento, endereco_ok: false }
    expect(julgar(aberto(), semEndereco, evidencia(true)).classificacao).toBe(
      'endereco-nao-confirmado',
    )
    const semSinal = { ...julgamento, sinal_ok: false }
    expect(julgar(aberto(), semSinal, evidencia(false)).classificacao).toBe('sem-evidencia-recente')
    expect(julgar(aberto(), semSinal, evidencia(true)).classificacao).toBe('aberto')
  })

  it('sem esporte escrito, volta para a conferência manual', () => {
    const semEsporte = { ...julgamento, esportes: [] }
    expect(julgar(aberto(), semEsporte, evidencia(true)).classificacao).toBe('pendente-manual')
    expect(
      julgar(aberto({ fora_do_catalogo: ['pilates'] }), semEsporte, evidencia(true)).classificacao,
    ).toBe('aberto')
  })

  it('sem julgamento, o mantenedor confere à mão', () => {
    expect(julgar(aberto(), undefined, evidencia(true)).classificacao).toBe('pendente-manual')
  })
})

describe('mesmoEndereco', () => {
  it('mesma rua e número, escritos de outro jeito', () => {
    expect(mesmoEndereco('R:José Teixeira 918', 'RUA JOSE TEIXEIRA, 918, CASA TERREO')).toBe(true)
    expect(mesmoEndereco('Av Maruípe 1655', 'AVENIDA MARUIPE, 1655, PAVMTO2')).toBe(true)
    expect(mesmoEndereco('R. Dr. Dido Fontes, 775', 'RUA DOUTOR DIDO FONTES, 775')).toBe(true)
    expect(mesmoEndereco('R. Romero Botelho, 7', 'RUA ROMERO LOFEGO BOTELHO, 07')).toBe(true)
    expect(
      mesmoEndereco(
        'Avenida Ranulpho Barbosa Santos, 145, Vitória, Brazil 29090-120',
        'AVENIDA RANULPHO BARBOSA DOS SANTOS, 145, SALA 201',
      ),
    ).toBe(true)
    expect(mesmoEndereco('Rua Humaitá, 12', 'RUA HUMAITA, QUADRA 38, S/N')).toBe(false)
  })

  it('outro número ou outra rua não é o mesmo', () => {
    expect(
      mesmoEndereco(
        'R. Antônio Guilherme do Nascimento, 173',
        'RUA ANTONIO GUILHERME DO NASCIMENTO, 171, LOJA 01',
      ),
    ).toBe(false)
    expect(mesmoEndereco('Rua Sete, 918', 'RUA JOSE TEIXEIRA, 918')).toBe(false)
  })
})

describe('doProprioLocal', () => {
  const distintivas = ['MONIQUE', 'VIEIRA']
  it('reconhece o autor pelo perfil ou pelo nome', () => {
    expect(
      doProprioLocal(
        'Pra sempre aluna 11 likes - moniquevieiradanca on April 22, 2026',
        'moniquevieiradanca',
        distintivas,
      ),
    ).toBe(true)
    expect(
      doProprioLocal(
        'Monique Vieira Estação de Dança on Instagram: "Mais de 20',
        undefined,
        distintivas,
      ),
    ).toBe(true)
    expect(
      doProprioLocal('Bachata! Photo by Monique Vieira Estação on May 2', undefined, distintivas),
    ).toBe(true)
  })

  it('menção não é autoria, e sem autor fica incerto', () => {
    expect(
      doProprioLocal('Aulas na @moniquevieiradanca on sábado', 'moniquevieiradanca', distintivas),
    ).toBe(false)
    expect(
      doProprioLocal(
        'Há 25 anos, a dança nos une. Quando eu Monique Vieira',
        'moniquevieiradanca',
        distintivas,
      ),
    ).toBe(false)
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

describe('dozeMesesAntes', () => {
  it('volta um ano', () => {
    expect(dozeMesesAntes('2026-09-18')).toBe('2025-09-18')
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

describe('textoDoHtml', () => {
  it('converte as entidades', () => {
    expect(
      textoDoHtml('<p>Endere&ccedil;o: Vit&oacute;ria &ndash; n&ordm; 10 &#233; &#xE3; &amp;</p>'),
    ).toBe(' Endereço: Vitória &ndash; nº 10 é ã & ')
  })
})

describe('extrairDoSite', () => {
  const html = `<html><head><style>.a{}</style><script>var x = "Rua Falsa, 1"</script></head>
    <body><h1>Escola de Dança</h1><p>Aulas de Ballet e Jazz.</p>
    <p>Rua Doutor Dido Fontes, 775 - Jardim da Penha</p>
    <p>Postado em 16/06/2026. Atualizado 2025-01-10.</p></body></html>`

  it('tira endereço, a data mais recente e as modalidades', () => {
    expect(extrairDoSite(html)).toMatchObject({
      endereco: 'Rua Doutor Dido Fontes, 775',
      data: '2026-06-16',
      esportes: ['danca'],
    })
  })

  it('data depois de hoje é de evento anunciado e fica fora', () => {
    expect(extrairDoSite(`${html}<p>Festival em 30/10/2026</p>`, '2026-09-19').data).toBe(
      '2026-06-16',
    )
  })

  it('ignora o que está em script', () => {
    expect(extrairDoSite('<script>Rua Falsa, 1</script><p>sem endereço</p>').endereco).toBe('')
  })

  it('site sem nada', () => {
    expect(extrairDoSite('')).toEqual({
      endereco: '',
      data: '',
      esportes: [],
      foraDoCatalogo: [],
      trecho: '',
    })
  })
})

describe('dataDoPost', () => {
  it.each([
    ['DZp_Y9mu7Pk', '2026-06-16'],
    ['DFklvthxWW7', '2025-02-02'],
  ])('%s foi publicado em %s', (codigo, data) => {
    expect(dataDoPost(codigo)).toBe(data)
  })

  it('recusa o que não é código de post', () => {
    expect(dataDoPost('explore')).toBeNull()
  })
})

describe('palavrasDistintivas', () => {
  it.each([
    ['ESCOLA DE DANCA MONICA TENORE', ['MONICA', 'TENORE']],
    ['Academia Fitness', []],
    ['CT PERFORMANCE & SAUDE', ['PERFORMANCE']],
  ])('%s', (nome, palavras) => {
    expect(palavrasDistintivas(nome)).toEqual(palavras)
  })
})

describe('lerBusca', () => {
  // Trecho do resultado real do Serper para a Monica Tenore, em 19/09/2026.
  const resultados = [
    {
      title: 'Escola de Dança Monica Tenore ( ...',
      link: 'https://www.instagram.com/escoladedanca_monicatenore/',
      snippet: 'Há mais de 35 anos ensinando a arte de dançar. Matrículas abertas Vitória - ES',
    },
    {
      title: 'Ballet infantil | Escola de Dança Monica Tenore | Brasil',
      link: 'https://www.balletenore.com/',
      snippet:
        'Nossa escola tem 36 anos de tradição em Jardim da Penha oferecendo vários estilos de dança.',
    },
    {
      title: 'Escola de Dança Monica Tenore on Instagram: "✨ Um espaço onde a dança ganha vida."',
      link: 'https://www.instagram.com/p/DZp_Y9mu7Pk/',
      snippet:
        'Escola de Dança Monica Tenore. Venha conhecer! R. Dr. Dido Fontes, 775 – Jardim da Penha, Vitória - ES',
    },
    {
      title: 'Outra escola qualquer',
      link: 'https://www.instagram.com/p/DFklvthxWW7/',
      snippet: 'Nada a ver com a Monica.',
    },
    { title: 'Monica Tenore no Apontador', link: 'https://www.apontador.com.br/x', snippet: '' },
    {
      title: 'Escola de Dança Monica Tenore | Vitória',
      link: 'https://www.facebook.com/monicatenore/',
      snippet: 'Aulas de ballet e jazz.',
    },
    {
      title: 'Escola de Dança Monica Tenore - Mostra de fim de ano',
      link: 'https://www.facebook.com/monicatenore/posts/123',
      snippet: 'Obrigada a todos!',
      date: 'há 3 semanas',
    },
    {
      title: 'Grupo de pais da Escola de Dança Monica Tenore',
      link: 'https://www.facebook.com/groups/999/',
      snippet: '',
      date: 'há 1 dia',
    },
    {
      title: 'Festival de dança reúne escolas',
      link: 'https://www.jornal.com.br/noticia',
      snippet: 'Escola de Dança Monica Tenore se apresenta na Rua Qualquer, 10.',
    },
  ]

  it('acha site, Instagram, post datado, endereço e modalidade do próprio local', () => {
    expect(lerBusca(resultados, 'ESCOLA DE DANCA MONICA TENORE', '2026-09-19')).toMatchObject({
      site: 'https://www.balletenore.com/',
      instagram: 'https://www.instagram.com/escoladedanca_monicatenore/',
      facebook: 'https://www.facebook.com/monicatenore/',
      posts: [
        {
          url: 'https://www.facebook.com/monicatenore/posts/123',
          data: '2026-08-29',
          proprio: false,
        },
        { url: 'https://www.instagram.com/p/DZp_Y9mu7Pk/', data: '2026-06-16', proprio: true },
      ],
      endereco: 'R. Dr. Dido Fontes, 775',
      enderecoUrl: 'https://www.instagram.com/p/DZp_Y9mu7Pk/',
      esportes: ['danca'],
    })
  })

  it('lê o endereço abreviado da bio do Instagram', () => {
    const bio = {
      title: 'Monique Vieira Estação de Dança (@moniquevieiradanca)',
      link: 'https://www.instagram.com/moniquevieiradanca/',
      snippet: 'Matrículas abertas! R:José Teixeira 918. Telefones: 27 98874.',
    }
    expect(lerBusca([bio], 'MONIQUE VIEIRA ESTACAO DE DANCA', '2026-09-19').endereco).toBe(
      'R:José Teixeira 918',
    )
  })

  it('nome genérico não aproveita nada', () => {
    expect(lerBusca(resultados, 'ACADEMIA FITNESS', '2026-09-19').instagram).toBe('')
  })
})

describe('dataDaBusca', () => {
  const hoje = '2026-09-19'

  it('lê a data absoluta que o Google mostra', () => {
    expect(dataDaBusca('28 de ago. de 2023', hoje)).toBe('2023-08-28')
    expect(dataDaBusca('3 de mar. de 2026', hoje)).toBe('2026-03-03')
  })

  it('lê a relativa na precisão que ela tem', () => {
    expect(dataDaBusca('há 2 dias', hoje)).toBe('2026-09-17')
    expect(dataDaBusca('há 2 semanas', hoje)).toBe('2026-09-05')
    expect(dataDaBusca('há 8 meses', hoje)).toBe('2026-01')
    expect(dataDaBusca('há 1 mês', hoje)).toBe('2026-08')
    expect(dataDaBusca('há 1 ano', hoje)).toBe('2025')
  })

  it('o que não reconhece não é data', () => {
    expect(dataDaBusca('', hoje)).toBeNull()
    expect(dataDaBusca('ontem', hoje)).toBeNull()
  })
})

describe('ajustes da rodada de Vitória (19/09/2026)', () => {
  const hoje = '2026-09-19'

  it('A: acha esporte fora do catálogo', () => {
    expect(foraDoCatalogoEm('Studio de Pilates e treino funcional')).toEqual(['pilates'])
    expect(foraDoCatalogoEm('o esporte que mais cresce, o BOXE')).toEqual(['boxe'])
    expect(foraDoCatalogoEm('Aulas de dança e ballet')).toEqual([])
  })

  it('B: esporte e palavra de razão social não distinguem; o bairro depois de " - " só conta sozinho', () => {
    expect(palavrasDistintivas('CROSSFIT VOICE - JARDIM CAMBURI')).toEqual(['VOICE'])
    expect(palavrasDistintivas('GRUPO ANGONAL')).toEqual(['ANGONAL'])
    expect(palavrasDistintivas('HEALTH AND WELLNESS CORP LTDA')).toEqual(['HEALTH', 'WELLNESS'])
    expect(palavrasDistintivas('ACADEMIA - JARDIM CAMBURI')).toEqual(['JARDIM', 'CAMBURI'])
  })

  it('C: com mais de um endereço, fica o do CNPJ', () => {
    const resultados = [
      {
        title: 'MaxZone Jardim Camburi',
        link: 'https://www.instagram.com/maxzone/',
        snippet: 'R. Carlos Martins, 825',
      },
      {
        title: 'MaxZone on Instagram: Praia do Canto',
        link: 'https://www.instagram.com/reel/DWPx5QtjkEV/',
        snippet: 'R. Celso Calmon, 267 - Praia do Canto',
      },
    ]
    expect(lerBusca(resultados, 'MAXZONE', hoje).endereco).toBe('R. Carlos Martins, 825')
    expect(lerBusca(resultados, 'MAXZONE', hoje, 'RUA CELSO CALMON, 267').endereco).toBe(
      'R. Celso Calmon, 267',
    )
  })

  it('D: CEP, "corrida de rua" e pedaço de outro resultado não são endereço', () => {
    const achar = (snippet: string) =>
      lerBusca(
        [{ title: 'Remo Adaptar', link: 'https://www.instagram.com/remoadaptar/', snippet }],
        'REMO ADAPTAR',
        hoje,
      ).endereco
    expect(achar('Av. Dário Lourenço S/N, 29026-000')).toBe('')
    expect(achar('Treinos de corrida de rua (@rp · 69 likes')).toBe('')
    expect(achar('Av. Dário Lourenço, 120')).toBe('Av. Dário Lourenço, 120')
  })
})

describe('ajustes da análise dos 96 pendentes (19/09/2026)', () => {
  const hoje = '2026-09-19'

  it('1: acha o endereço do CNPJ escrito sem "Rua" ou "Av."', () => {
    expect(
      enderecoDoCnpjEm(
        'Treinos! Waldir Soares de Mello, 55 - Jardim Camburi',
        'RUA WALDIR SOARES DE MELLO, 55',
      ),
    ).toBe('Waldir Soares de Mello, 55')
    expect(
      enderecoDoCnpjEm(
        'Paulino Muller, 433 ilha de Santa Maria',
        'AVENIDA PAULINO MULLER, 433, LOJA 2',
      ),
    ).toBe('Paulino Muller, 433')
    expect(enderecoDoCnpjEm('Paulino Muller, 12', 'AVENIDA PAULINO MULLER, 433')).toBe('')
  })

  it('2: perfil com ?hl= ou /reels/ é o perfil', () => {
    const achado = lerBusca(
      [
        {
          title: 'Coliseu Fight Club',
          link: 'https://www.instagram.com/coliseufightclub/reels/?hl=pt',
          snippet: '',
        },
      ],
      'COLISEU FIGHT CLUB',
      hoje,
    )
    expect(achado.instagram).toBe('https://www.instagram.com/coliseufightclub/')
  })

  it('4 e 5: golfe é fora do catálogo; pilates contemporâneo e escola de samba não são dança', () => {
    expect(foraDoCatalogoEm('Clube Capixaba de Golfe')).toEqual(['golfe'])
    expect(modalidadesEm('Pilates Contemporâneo')).toEqual([])
    expect(modalidadesEm('Grêmio Recreativo Escola de Samba')).toEqual([])
    expect(modalidadesEm('Aulas de samba e jazz contemporâneo')).toEqual(['danca'])
  })

  it('6: endereço de post de outra conta não vale', () => {
    const resultados = [
      {
        title: 'Replay (@replayvix)',
        link: 'https://www.instagram.com/replayvix/',
        snippet: 'Vitória',
      },
      {
        title: 'Nova coleção Replay',
        link: 'https://www.instagram.com/p/DZp_Y9mu7Pk/',
        snippet: 'Rua Oscar Freire, 778',
      },
    ]
    expect(lerBusca(resultados, 'REPLAY', hoje).endereco).toBe('')
  })
})

describe('lerPerfil', () => {
  const perfil = {
    username: 'vittafit_academia',
    biography: 'Onde corpo e mente evoluem juntos 📍R. Oitenta e Um - 99, Nova Rosa da Penha II',
    businessCategoryName: null,
    latestPosts: [
      {
        url: 'https://www.instagram.com/p/A1/',
        caption: 'Treino de musculação hoje!',
        timestamp: '2026-09-17T10:00:00.000Z',
        ownerUsername: 'vittafit_academia',
      },
      {
        url: 'https://www.instagram.com/p/B2/',
        caption: 'Aula de zumba na parceira',
        timestamp: '2026-09-18T10:00:00.000Z',
        ownerUsername: 'outra_conta',
      },
    ],
  }

  it('lê endereço do CNPJ, modalidade e posts só do dono', () => {
    const lido = lerPerfil(perfil, 'RUA OITENTA E UM, 99')
    expect(lido.endereco).toBe('Oitenta e Um - 99')
    expect(lido.enderecoUrl).toBe('https://www.instagram.com/vittafit_academia/')
    expect(lido.esportes).toEqual(['musculacao'])
    expect(lido.posts).toEqual([
      {
        url: 'https://www.instagram.com/p/A1/',
        texto: 'Treino de musculação hoje!',
        data: '2026-09-17',
        proprio: true,
      },
    ])
  })
})

describe('musculacaoPorAcademia', () => {
  it('academia de CNAE 9313100 sem ambiguidade é musculação', () => {
    expect(
      musculacaoPorAcademia('9313100', ['ACADEMIA GLORIA FIT', 'Academia raiz, bora treinar']),
    ).toBe(true)
  })

  it('outro CNAE, sem "academia" ou com ambiguidade, não é', () => {
    expect(musculacaoPorAcademia('8591100', ['Academia de ginástica'])).toBe(false)
    expect(musculacaoPorAcademia('9313100', ['Studio de treino'])).toBe(false)
    expect(musculacaoPorAcademia('9313100', ['Academia de pilates e funcional'])).toBe(false)
    expect(musculacaoPorAcademia('9313100', ['CROSS TRIBUS', 'Academia'])).toBe(false)
  })
})
