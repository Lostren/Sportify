import { describe, expect, it } from 'vitest'

import { avisoDeLink, avisoPedeNovoLink } from './mensagens'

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

describe('avisoPedeNovoLink', () => {
  it('oferece novo link só para link vencido ou inválido', () => {
    expect(avisoPedeNovoLink('link-expirado')).toBe(true)
    expect(avisoPedeNovoLink('link-invalido')).toBe(true)
    expect(avisoPedeNovoLink('senha-alterada')).toBe(false)
  })

  it('ignora código desconhecido ou ausente', () => {
    expect(avisoPedeNovoLink('toString')).toBe(false)
    expect(avisoPedeNovoLink(undefined)).toBe(false)
  })
})
