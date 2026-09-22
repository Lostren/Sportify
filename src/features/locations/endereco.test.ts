import { describe, expect, it } from 'vitest'

import { bairrosDaCidade, cepDoBairro, pontoDoCep } from './ceps'
import { CEP_DE_FORA, CEP_MAL_FORMADO, digitosDoCep, resolverCep } from './endereco'

/**
 * Os testes leem `data/ceps/*.json` de verdade, e não um dublê.
 *
 * O que se quer garantir aqui é que o CEP e o bairro que as telas mostram saem dos arquivos
 * reais. Com dados falsos, o teste passaria mesmo se os arquivos não tivessem bairro nenhum.
 */

describe('dígitos do CEP', () => {
  it('tira a máscara e deixa o que o banco guarda', () => {
    expect(digitosDoCep('29055-350')).toBe('29055350')
    expect(digitosDoCep(' 29055 350 ')).toBe('29055350')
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

describe('resolver o CEP da conta', () => {
  it('aceita com máscara e devolve os oito dígitos e a cidade do CEP', async () => {
    expect(await resolverCep('29055-350')).toEqual({
      ok: true,
      postalCode: '29055350',
      cidade: 'Vitória',
    })
  })

  it('vazio é "sem CEP", e não erro: o CEP é opcional', async () => {
    expect(await resolverCep('')).toEqual({ ok: true, postalCode: null, cidade: null })
    expect(await resolverCep('   ')).toEqual({ ok: true, postalCode: null, cidade: null })
  })

  it('recusa o que não tem oito dígitos', async () => {
    expect(await resolverCep('2905')).toEqual({ ok: false, mensagem: CEP_MAL_FORMADO })
  })

  it('recusa CEP de fora das quatro cidades', async () => {
    // 01310-100 é a Avenida Paulista: forma válida, cidade nenhuma nossa.
    expect(await resolverCep('01310100')).toEqual({ ok: false, mensagem: CEP_DE_FORA })
  })
})
