import { describe, expect, it } from 'vitest'

import { avisoDeLink } from './mensagens'

describe('avisoDeLink', () => {
  it('traduz código conhecido', () => {
    expect(avisoDeLink('link-expirado')).toMatch(/expirou/)
  })

  it('ignora código desconhecido, para a query string não virar cartaz', () => {
    expect(avisoDeLink('Sua conta foi bloqueada, ligue 0800')).toBeUndefined()
    expect(avisoDeLink(undefined)).toBeUndefined()
  })

  it('não escorrega para propriedade herdada de Object', () => {
    expect(avisoDeLink('toString')).toBeUndefined()
    expect(avisoDeLink('constructor')).toBeUndefined()
  })
})
