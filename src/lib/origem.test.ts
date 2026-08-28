import { describe, expect, it } from 'vitest'

import { origemDaRequisicao } from './origem'

const cabecalhos = (pares: Record<string, string>) => new Headers(pares)

describe('origemDaRequisicao', () => {
  it('usa o host da request em desenvolvimento', () => {
    expect(origemDaRequisicao(cabecalhos({ host: '127.0.0.1:3001' }))).toBe('http://127.0.0.1:3001')
    expect(origemDaRequisicao(cabecalhos({ host: 'localhost:3000' }))).toBe('http://localhost:3000')
  })

  it('prefere o host encaminhado pelo proxy', () => {
    const origem = origemDaRequisicao(
      cabecalhos({ host: 'interno:3000', 'x-forwarded-host': 'sportify.app' }),
    )

    expect(origem).toBe('https://sportify.app')
  })

  it('fica com o primeiro salto quando o proxy encadeia', () => {
    const origem = origemDaRequisicao(
      cabecalhos({
        host: 'interno:3000',
        'x-forwarded-host': 'sportify.app, interno',
        'x-forwarded-proto': 'https, http',
      }),
    )

    expect(origem).toBe('https://sportify.app')
  })

  it('assume https fora do loopback, para o link do e-mail não sair em texto claro', () => {
    expect(origemDaRequisicao(cabecalhos({ host: 'sportify.app' }))).toBe('https://sportify.app')
  })

  it('honra o protocolo declarado pelo proxy', () => {
    const origem = origemDaRequisicao(
      cabecalhos({ host: '127.0.0.1:3001', 'x-forwarded-proto': 'https' }),
    )

    expect(origem).toBe('https://127.0.0.1:3001')
  })
})
