import { describe, expect, it } from 'vitest'

import type { PontoCnefe } from './candidatos'
import { cepEscrito, digitosDoCep, pontosDeCep } from './ceps'

const ponto = (
  cep: string,
  latitude: number,
  longitude: number,
  nivel = 1,
  localidade = 'CENTRO',
) =>
  ({
    cep,
    numero: '10',
    ruas: ['A'],
    especie: '1',
    localidade,
    logradouro: 'RUA A',
    nivel,
    latitude,
    longitude,
  }) satisfies PontoCnefe

describe('pontos de CEP', () => {
  it('lê e escreve o CEP', () => {
    expect(digitosDoCep('29060-900')).toBe('29060900')
    expect(digitosDoCep('2906090')).toBeNull()
    expect(digitosDoCep('não é CEP')).toBeNull()
    expect(cepEscrito('29060900')).toBe('29060-900')
  })

  it('o ponto do CEP é a média dos endereços dele', () => {
    expect(pontosDeCep([ponto('29060900', -20.3, -40.3), ponto('29060900', -20.2, -40.1)])).toEqual(
      [{ cep: '29060900', bairro: 'CENTRO', latitude: -20.25, longitude: -40.2, enderecos: 2 }],
    )
  })

  it('coordenada grossa (nível 4 a 6) só conta se o CEP não tiver nenhuma fina', () => {
    const misto = pontosDeCep([ponto('29060900', -20.3, -40.3), ponto('29060900', -21, -41, 5)])
    expect(misto[0]).toMatchObject({ latitude: -20.3, enderecos: 1 })
    const soGrossa = pontosDeCep([ponto('29060901', -21, -41, 5)])
    expect(soGrossa[0]).toMatchObject({ latitude: -21, enderecos: 1 })
  })

  it('o bairro é o que mais aparece no CEP, e desempata pelo nome', () => {
    const [achado] = pontosDeCep([
      ponto('29060900', -20.3, -40.3, 1, 'PRAIA DO CANTO'),
      ponto('29060900', -20.3, -40.3, 1, 'BENTO FERREIRA'),
      ponto('29060900', -20.3, -40.3, 1, 'BENTO FERREIRA'),
    ])
    expect(achado?.bairro).toBe('BENTO FERREIRA')
  })

  it('linha sem CEP de 8 dígitos fica de fora', () => {
    expect(pontosDeCep([ponto('', -20.3, -40.3), ponto('123', -20.3, -40.3)])).toEqual([])
  })
})
