import { describe, expect, it } from 'vitest'

import { bairrosDaCidade, cepDoBairro, pontoDoCep } from './ceps'
import {
  CEP_DE_FORA,
  CEP_MAL_FORMADO,
  digitosDoCep,
  modoDeEndereco,
  resolverEndereco,
} from './endereco'

/**
 * Os testes leem `data/ceps/*.json` de verdade, e não um dublê.
 *
 * O que se quer garantir aqui é que o segundo caminho do cadastro — escolher o bairro —
 * sempre termina num CEP que a tela de locais consegue usar. Com dados falsos, o teste
 * passaria mesmo se os arquivos reais não tivessem bairro nenhum.
 */

describe('dígitos do CEP', () => {
  it('tira a máscara e deixa o que o banco guarda', () => {
    expect(digitosDoCep('29055-350')).toBe('29055350')
    expect(digitosDoCep(' 29055 350 ')).toBe('29055350')
  })
})

describe('modo do endereço', () => {
  it('só "bairro" é bairro; qualquer outra coisa cai no CEP', () => {
    expect(modoDeEndereco('bairro')).toBe('bairro')
    expect(modoDeEndereco('cep')).toBe('cep')
    expect(modoDeEndereco('')).toBe('cep')
    expect(modoDeEndereco('qualquer coisa')).toBe('cep')
  })
})

describe('bairros das quatro cidades', () => {
  it('cada cidade tem bairros, em ordem alfabética', async () => {
    for (const cidade of ['Vitória', 'Vila Velha', 'Cariacica', 'Serra']) {
      const bairros = await bairrosDaCidade(cidade)
      expect(bairros.length).toBeGreaterThan(50)

      const nomes = bairros.map((b) => b.nome)
      expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')))
    }
  })

  it('cidade de fora não explode: devolve lista vazia', async () => {
    expect(await bairrosDaCidade('Guarapari')).toEqual([])
  })

  it('o CEP que representa o bairro é um CEP daquele bairro', async () => {
    const bairros = await bairrosDaCidade('Vitória')

    for (const bairro of bairros) {
      const ponto = await pontoDoCep(bairro.cep)
      expect(ponto?.bairro).toBe(bairro.nome)
      expect(ponto?.cidade).toBe('Vitória')
    }
  })

  it('o mesmo nome em cidades diferentes dá CEPs diferentes', async () => {
    // "Centro" existe em Vitória, Vila Velha e Serra, e é por isso que `cepDoBairro` exige
    // a cidade junto: o nome sozinho não diz qual dos três.
    const emVitoria = await cepDoBairro('Vitória', 'Centro')
    const emVilaVelha = await cepDoBairro('Vila Velha', 'Centro')

    expect(emVitoria).toMatch(/^[0-9]{8}$/)
    expect(emVilaVelha).toMatch(/^[0-9]{8}$/)
    expect(emVitoria).not.toBe(emVilaVelha)
  })
})

describe('grafias de bairro unificadas', () => {
  it('"Bairro X" vira "X" quando "X" existe sozinho na cidade', async () => {
    const nomes = (await bairrosDaCidade('Vitória')).map((b) => b.nome)

    expect(nomes).toContain('Nazareth')
    expect(nomes).not.toContain('Bairro Nazareth')
    expect(nomes).toContain('Monte Belo')
    expect(nomes).not.toContain('Bairro Monte Belo')
  })

  it('"Bairro X" fica de pé quando "X" não existe sozinho — é o nome de verdade', async () => {
    const nomes = (await bairrosDaCidade('Vitória')).map((b) => b.nome)

    // Se a condição caísse, estes virariam "de Lourdes" e "Republica".
    expect(nomes).toContain('Bairro de Lourdes')
    expect(nomes).toContain('Bairro Republica')
    expect(nomes).toContain('Bairro do Moscoso')
    expect(await bairrosDaCidade('Serra')).toContainEqual(
      expect.objectContaining({ nome: 'Bairro Novo' }),
    )
  })

  it('numeral romano e arábico do mesmo bairro viram um só', async () => {
    const nomes = (await bairrosDaCidade('Serra')).map((b) => b.nome)

    // "Taquara I" tem 28 CEPs e "Taquara 1" tem 2: fica a grafia mais frequente.
    expect(nomes).toContain('Taquara I')
    expect(nomes).not.toContain('Taquara 1')
  })

  it('subdivisões numeradas diferentes continuam separadas', async () => {
    const nomes = (await bairrosDaCidade('Serra')).map((b) => b.nome)

    // O erro que a regra de semelhança cometeria: juntar bairros de verdade diferentes.
    expect(nomes).toContain('Serra Dourada I')
    expect(nomes).toContain('Serra Dourada Ii')
    expect(nomes).toContain('Serra Dourada Iii')
  })

  it('nomes parecidos que são bairros diferentes não se juntam', async () => {
    const nomes = (await bairrosDaCidade('Vitória')).map((b) => b.nome)

    expect(nomes).toContain('Santa Lucia')
    expect(nomes).toContain('Santa Luiza')
    expect(nomes).toContain('Moscoso')
    expect(nomes).toContain('Parque Moscoso')
  })

  it('a unificação vale para o bairro que o CEP resolve, e não só para a lista', async () => {
    // O bairro aparece em três telas: o campo do cadastro, o `/perfil` e o "A partir de…".
    // Unificar só a lista deixaria as outras duas mostrando a grafia descartada.
    for (const bairro of await bairrosDaCidade('Vitória')) {
      expect((await pontoDoCep(bairro.cep))?.bairro).toBe(bairro.nome)
    }
  })

  it('nenhuma cidade ficou com nome duplicado', async () => {
    for (const cidade of ['Vitória', 'Vila Velha', 'Cariacica', 'Serra']) {
      const nomes = (await bairrosDaCidade(cidade)).map((b) => b.nome)
      expect(new Set(nomes).size).toBe(nomes.length)
    }
  })
})

describe('resolver endereço pelo CEP', () => {
  it('aceita com máscara e devolve os oito dígitos', async () => {
    const resultado = await resolverEndereco({
      modo: 'cep',
      cep: '29055-350',
      bairro: '',
      cidade: null,
    })

    expect(resultado).toEqual({ ok: true, postalCode: '29055350' })
  })

  it('recusa o que não tem oito dígitos, no campo do CEP', async () => {
    const resultado = await resolverEndereco({ modo: 'cep', cep: '2905', bairro: '', cidade: null })

    expect(resultado).toEqual({ ok: false, campo: 'cep', mensagem: CEP_MAL_FORMADO })
  })

  it('recusa CEP de uma cidade diferente da escolhida no formulário', async () => {
    const resultado = await resolverEndereco({
      modo: 'cep',
      cep: '29055350', // Praia do Canto, Vitória
      bairro: '',
      cidade: 'Cariacica',
    })

    expect(resultado).toMatchObject({ ok: false, campo: 'cep' })
    if (!resultado.ok) {
      expect(resultado.mensagem).toContain('Vitória')
      expect(resultado.mensagem).toContain('Cariacica')
    }
  })

  it('aceita quando o CEP e a cidade escolhida concordam', async () => {
    expect(
      await resolverEndereco({ modo: 'cep', cep: '29055350', bairro: '', cidade: 'Vitória' }),
    ).toEqual({ ok: true, postalCode: '29055350' })
  })

  it('recusa CEP de fora das quatro cidades', async () => {
    // 01310-100 é a Avenida Paulista: forma válida, cidade nenhuma nossa.
    const resultado = await resolverEndereco({
      modo: 'cep',
      cep: '01310100',
      bairro: '',
      cidade: null,
    })

    expect(resultado).toEqual({ ok: false, campo: 'cep', mensagem: CEP_DE_FORA })
  })
})

describe('resolver endereço pelo bairro', () => {
  it('devolve o CEP do bairro na cidade escolhida', async () => {
    const resultado = await resolverEndereco({
      modo: 'bairro',
      cep: '',
      bairro: 'Centro',
      cidade: 'Vitória',
    })

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect((await pontoDoCep(resultado.postalCode))?.cidade).toBe('Vitória')
    }
  })

  it('sem cidade, pede a cidade antes — e o erro é do campo do bairro', async () => {
    const resultado = await resolverEndereco({
      modo: 'bairro',
      cep: '',
      bairro: 'Centro',
      cidade: null,
    })

    expect(resultado).toMatchObject({ ok: false, campo: 'bairro' })
  })

  it('bairro vazio e bairro de outra cidade são recusados', async () => {
    expect(
      await resolverEndereco({ modo: 'bairro', cep: '', bairro: '', cidade: 'Serra' }),
    ).toMatchObject({ ok: false, campo: 'bairro' })

    // Jardim Camburi é de Vitória; pedi-lo em Cariacica não pode devolver um CEP qualquer.
    expect(
      await resolverEndereco({
        modo: 'bairro',
        cep: '',
        bairro: 'Jardim Camburi',
        cidade: 'Cariacica',
      }),
    ).toMatchObject({ ok: false, campo: 'bairro' })
  })

  it('ignora o CEP digitado quando o caminho é o do bairro', async () => {
    const resultado = await resolverEndereco({
      modo: 'bairro',
      cep: '01310100',
      bairro: 'Centro',
      cidade: 'Serra',
    })

    expect(resultado.ok).toBe(true)
  })
})
