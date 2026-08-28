import { describe, expect, it } from 'vitest'

import { caminhoSeguro, DESTINO_PADRAO } from './proximo'

describe('caminhoSeguro', () => {
  it('preserva caminho interno, com query', () => {
    expect(caminhoSeguro('/perfil')).toBe('/perfil')
    expect(caminhoSeguro('/esporte/surf?de=quiz')).toBe('/esporte/surf?de=quiz')
  })

  it('cai no destino padrão quando não há parâmetro', () => {
    expect(caminhoSeguro(null)).toBe(DESTINO_PADRAO)
    expect(caminhoSeguro(undefined)).toBe(DESTINO_PADRAO)
    expect(caminhoSeguro('')).toBe(DESTINO_PADRAO)
  })

  it.each([
    ['URL absoluta', 'https://evil.com'],
    ['protocolo-relativa', '//evil.com'],
    ['protocolo-relativa com barra invertida', '/\\evil.com'],
    ['esquema javascript', 'javascript:alert(1)'],
    ['caminho relativo sem barra', 'perfil'],
    ['quebra de linha escondendo o alvo', '/\n//evil.com'],
    ['tabulação no início do alvo', '/\t/evil.com'],
  ])('recusa %s', (_caso, entrada) => {
    expect(caminhoSeguro(entrada)).toBe(DESTINO_PADRAO)
  })
})
