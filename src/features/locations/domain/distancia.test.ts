import { describe, expect, it } from 'vitest'

import { avisoDeCobertura, distanciaEscrita, raioOferecido, tituloDaLista } from './distancia'

describe('distância escrita', () => {
  it('metros até 1 km, arredondados na dezena', () => {
    expect(distanciaEscrita(84)).toBe('80 m')
    expect(distanciaEscrita(247)).toBe('250 m')
    expect(distanciaEscrita(999)).toBe('1000 m')
  })

  it('quilômetros com vírgula, e sem casa depois de 10 km', () => {
    expect(distanciaEscrita(1200)).toBe('1,2 km')
    expect(distanciaEscrita(9900)).toBe('9,9 km')
    expect(distanciaEscrita(14800)).toBe('15 km')
  })
})

describe('aviso de cobertura', () => {
  it('lista cheia e pesquisa terminada não avisa nada', () => {
    expect(avisoDeCobertura('importado', 'surf', 'Vitória', 3)).toBeNull()
  })

  it('pesquisa terminada e lista vazia fala do raio, não de ausência', () => {
    expect(avisoDeCobertura('importado', 'surf', 'Vitória', 0)).toContain('raio')
  })

  it('parcial avisa mesmo com locais na lista', () => {
    expect(avisoDeCobertura('parcial', 'surf', 'Vitória', 5)).toContain('incompleta')
  })

  it('ausente diz que procuramos e não achamos', () => {
    expect(avisoDeCobertura('ausente', 'surf', 'Cariacica', 0)).toContain('não encontramos')
  })

  it('par nunca pesquisado não vira "não existe"', () => {
    const aviso = avisoDeCobertura(null, 'escalada', 'Serra', 0)
    expect(aviso).toContain('Ainda não pesquisamos')
  })
})

describe('raio e título da lista', () => {
  it('raio fora dos oferecidos cai no padrão, venha da URL ou da action', () => {
    expect(raioOferecido('15')).toBe(15)
    expect(raioOferecido(15)).toBe(15)
    expect(raioOferecido('7')).toBe(5)
    expect(raioOferecido(undefined)).toBe(5)
  })

  it('o corte da RPC não passa por total', () => {
    expect(tituloDaLista(50, 5)).toBe('Os 50 locais mais perto, a até 5 km')
    expect(tituloDaLista(1, 15)).toBe('1 local a até 15 km')
    expect(tituloDaLista(0, 5)).toBe('Nenhum local a até 5 km')
  })
})
