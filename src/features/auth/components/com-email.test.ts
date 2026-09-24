import { describe, expect, it } from 'vitest'

import { comEmail, emailDaUrl } from './com-email'

describe('comEmail', () => {
  it('acrescenta o e-mail codificado', () => {
    expect(comEmail('/entrar', 'ana+teste@exemplo.com')).toBe(
      '/entrar?email=ana%2Bteste%40exemplo.com',
    )
  })

  it('respeita a query que o caminho já tem', () => {
    expect(comEmail('/entrar?proximo=%2Fperfil', 'ana@exemplo.com')).toBe(
      '/entrar?proximo=%2Fperfil&email=ana%40exemplo.com',
    )
  })

  it('sem e-mail, devolve o caminho como veio', () => {
    expect(comEmail('/recuperar-senha?proximo=%2Fperfil', '')).toBe(
      '/recuperar-senha?proximo=%2Fperfil',
    )
    expect(comEmail('/entrar', '   ')).toBe('/entrar')
    expect(comEmail('/entrar', undefined)).toBe('/entrar')
  })
})

describe('emailDaUrl', () => {
  it('aceita um texto do tamanho de um e-mail', () => {
    expect(emailDaUrl(' ana@exemplo.com ')).toBe('ana@exemplo.com')
  })

  it('recusa vazio, repetido e comprido demais', () => {
    expect(emailDaUrl(undefined)).toBeUndefined()
    expect(emailDaUrl('')).toBeUndefined()
    expect(emailDaUrl(['a@b.c', 'd@e.f'])).toBeUndefined()
    expect(emailDaUrl(`${'a'.repeat(250)}@b.co`)).toBeUndefined()
  })
})
