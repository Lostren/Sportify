import { expect, test } from '@playwright/test'

import { chaves } from './apoio/chaves'

/**
 * A migration 007 pelo caminho que a v2 vai usar: o PostgREST, com a chave `anon`.
 *
 * Direto na API, e não pelo `supabase-js`, pelo mesmo motivo do `patchDoPerfil`: o que se
 * mede é privilégio, e para isso é preciso ver o status HTTP. Um teste feito como
 * `postgres` passaria em tudo, porque o dono da tabela escapa das duas checagens.
 */
function comAnon(caminho: string, init: RequestInit = {}): Promise<Response> {
  const { url, anon } = chaves()
  return fetch(`${url}/rest/v1/${caminho}`, {
    ...init,
    headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
  })
}

test('visitante chama a busca por proximidade', async () => {
  const resposta = await comAnon('rpc/nearby_locations', {
    method: 'POST',
    body: JSON.stringify({ p_sport_slug: 'surf', p_lat: -20.3155, p_lng: -40.3128 }),
  })

  expect(resposta.status).toBe(200)
  expect(Array.isArray(await resposta.json())).toBe(true)
})

for (const tabela of ['sport_locations', 'city_sport_coverage']) {
  test(`visitante lê ${tabela}, e não escreve`, async () => {
    expect((await comAnon(`${tabela}?select=*`)).status).toBe(200)

    const escrita = await comAnon(tabela, { method: 'POST', body: JSON.stringify({}) })
    expect(escrita.status).toBe(401)
  })
}
