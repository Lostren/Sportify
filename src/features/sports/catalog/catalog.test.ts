import { describe, expect, it } from 'vitest'
import { AXES, AXIS_RANGE, REQUIREMENTS } from '../domain/axes'
import { SPORTS, findSport } from './index'

describe('catálogo de esportes', () => {
  it('tem slugs únicos', () => {
    const slugs = SPORTS.map((sport) => sport.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('usa slugs em kebab-case, seguros para URL', () => {
    for (const sport of SPORTS) {
      expect(sport.slug, `slug inválido: ${sport.slug}`).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
  })

  it('posiciona todo esporte em todos os eixos, dentro da escala', () => {
    for (const sport of SPORTS) {
      for (const axis of AXES) {
        const value = sport.axes[axis]
        expect(value, `${sport.slug}.${axis}`).toBeGreaterThanOrEqual(AXIS_RANGE.min)
        expect(value, `${sport.slug}.${axis}`).toBeLessThanOrEqual(AXIS_RANGE.max)
      }
    }
  })

  /**
   * Dois esportes com o mesmo vetor são indistinguíveis para o algoritmo: um deles
   * sempre perderá o desempate e nunca aparecerá em primeiro. É assim que uma
   * modalidade some do produto sem ninguém notar.
   */
  it('não tem dois esportes com vetores idênticos', () => {
    const seen = new Map<string, string>()
    for (const sport of SPORTS) {
      const fingerprint = AXES.map((axis) => sport.axes[axis]).join(',')
      const twin = seen.get(fingerprint)
      expect(twin, `${sport.slug} e ${twin} têm o mesmo vetor (${fingerprint})`).toBeUndefined()
      seen.set(fingerprint, sport.slug)
    }
  })

  it('só declara requisitos conhecidos', () => {
    for (const sport of SPORTS) {
      for (const requirement of sport.requires) {
        expect(REQUIREMENTS).toContain(requirement)
      }
    }
  })

  it('tem conteúdo editorial completo', () => {
    for (const sport of SPORTS) {
      expect(sport.name.length, sport.slug).toBeGreaterThan(0)
      expect(sport.tag.length, sport.slug).toBeGreaterThan(0)
      expect(sport.description.length, sport.slug).toBeGreaterThan(80)
      expect(sport.benefits.length, sport.slug).toBeGreaterThanOrEqual(3)
      expect(sport.fact.length, sport.slug).toBeGreaterThan(20)
      expect(sport.howToStart.length, sport.slug).toBeGreaterThan(40)
      expect(sport.where.length, sport.slug).toBeGreaterThanOrEqual(3)
      expect(sport.color, sport.slug).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })

  it('encontra esporte por slug', () => {
    expect(findSport('ciclismo')?.name).toBe('Ciclismo')
    expect(findSport('nao-existe')).toBeUndefined()
  })
})
