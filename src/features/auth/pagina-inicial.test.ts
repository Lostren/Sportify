import type { SupabaseClient } from '@supabase/supabase-js'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Database } from '@/lib/database.types'

import { paginaInicial } from './pagina-inicial'

/**
 * Um cliente que responde à única consulta de `paginaInicial` com o que o teste mandar. O
 * encadeamento (`from().select().eq().order().limit().maybeSingle()`) é o do supabase-js; o
 * que importa aqui é o ramo que a resposta escolhe, não a consulta.
 */
function clienteQueResponde(resposta: { data: { id: string } | null; error: unknown }) {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    order: () => consulta,
    limit: () => consulta,
    maybeSingle: async () => resposta,
  }
  return { from: () => consulta } as unknown as SupabaseClient<Database>
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('paginaInicial', () => {
  it('com ao menos um resultado, é a home', async () => {
    const cliente = clienteQueResponde({ data: { id: 'abc' }, error: null })
    expect(await paginaInicial(cliente, 'pessoa')).toBe('/inicio')
  })

  it('sem resultado, continua sendo o quiz', async () => {
    const cliente = clienteQueResponde({ data: null, error: null })
    expect(await paginaInicial(cliente, 'pessoa')).toBe('/quiz')
  })

  it('com a leitura falhando, é a home, que refaz a leitura — nunca o quiz em branco', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const cliente = clienteQueResponde({ data: null, error: { message: 'fora do ar' } })
    expect(await paginaInicial(cliente, 'pessoa')).toBe('/inicio')
  })
})
