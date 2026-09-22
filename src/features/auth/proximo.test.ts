import { describe, expect, it } from 'vitest'

import { caminhoSeguro, comProximo } from './proximo'

describe('caminhoSeguro', () => {
  it('preserva caminho interno, com query', () => {
    expect(caminhoSeguro('/perfil')).toBe('/perfil')
    expect(caminhoSeguro('/esporte/surf?de=quiz')).toBe('/esporte/surf?de=quiz')
  })

  it('não inventa destino quando não há parâmetro', () => {
    expect(caminhoSeguro(null)).toBeNull()
    expect(caminhoSeguro(undefined)).toBeNull()
    expect(caminhoSeguro('')).toBeNull()
  })

  it.each([
    ['URL absoluta', 'https://evil.com'],
    ['protocolo-relativa', '//evil.com'],
    ['protocolo-relativa com barra invertida', '/\\evil.com'],
    ['esquema javascript', 'javascript:alert(1)'],
    ['caminho relativo sem barra', 'perfil'],
    ['quebra de linha escondendo o alvo', '/\n//evil.com'],
    ['tabulação no início do alvo', '/\t/evil.com'],
  ])('descarta %s', (_caso, entrada) => {
    expect(caminhoSeguro(entrada)).toBeNull()
  })
})

describe('comProximo', () => {
  it('guarda o destino codificado na query', () => {
    expect(comProximo('/entrar', '/resultado/abc?x=1')).toBe(
      '/entrar?proximo=%2Fresultado%2Fabc%3Fx%3D1',
    )
  })

  it('não deixa `?proximo=` vazio quando não há destino', () => {
    expect(comProximo('/entrar', null)).toBe('/entrar')
    expect(comProximo('/entrar', undefined)).toBe('/entrar')
    expect(comProximo('/entrar', '')).toBe('/entrar')
  })
})
