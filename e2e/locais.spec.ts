import { chaves } from './apoio/chaves'
import { entrar, expect, test } from './apoio/fixtures'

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

/**
 * A tela: o CEP vira origem da distância, e o que a lista não tem, ela diz.
 *
 * Os dados são os de `data/locais/`, carregados pelo `setup-global` depois do reset. O CEP
 * 29055-350 é da Praia do Canto, em Vitória, e vem de `data/ceps/vitoria.json`.
 */
test('visitante acha locais pelo CEP, com distância e ramo', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Onde praticar Musculação')
  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()

  const primeiro = page.getByRole('listitem').first()
  await expect(primeiro.getByRole('heading', { level: 3 })).toBeVisible()
  await expect(primeiro).toContainText(/\d+\s?(m|km)/)
  await expect(primeiro).toContainText(/Público|Estabelecimento/)
})

test('esporte sem pesquisa na cidade diz isso, em vez de lista vazia', async ({ page }) => {
  await page.goto('/locais/escalada?cep=29055-350')

  await expect(page.getByText('Ainda não pesquisamos escalada em Vitória.')).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

test('CEP de fora das quatro cidades é recusado com explicação', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=01310-100')

  await expect(page.getByText(/não é de Vitória, Vila Velha, Cariacica ou Serra/)).toBeVisible()
})

/**
 * O CEP do perfil preenchendo a tela (issue #37).
 *
 * Antes disto, a tela pedia o CEP a cada visita a quem já tinha dado o endereço no cadastro.
 * Agora, sem `?cep=` na URL, quem tem sessão abre já listando — e a tela diz de onde tirou a
 * origem, para a distância não aparecer sem explicação.
 */
test('quem tem sessão abre a tela já listando, a partir do CEP do perfil', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/locais/musculacao')

  await expect(
    page.getByText('A partir de Roda Dagua, Cariacica, o endereço do seu perfil.'),
  ).toBeVisible()
  await expect(page.getByLabel('Seu CEP')).toHaveValue('29140010')
})

/**
 * O perfil preenche, mas não manda: buscar outro CEP na tela é uma busca, não uma edição.
 */
test('CEP digitado na tela tem precedência sobre o do perfil', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/locais/musculacao?cep=29055-350')

  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()

  // E o perfil continua o que era: a tela de locais não grava nada.
  await page.goto('/perfil')
  await expect(page.getByText('Roda Dagua')).toBeVisible()
})

test('visitante sem sessão continua vendo o campo vazio', async ({ page }) => {
  await page.goto('/locais/musculacao')

  await expect(page.getByLabel('Seu CEP')).toHaveValue('')
  await expect(page.getByText(/Digite o CEP para ver os locais/)).toBeVisible()
})

test('a página do esporte leva aos locais', async ({ page }) => {
  await page.goto('/esporte/musculacao')
  await page.getByRole('link', { name: /Ver locais de musculação/ }).click()

  await expect(page).toHaveURL(/\/locais\/musculacao$/)
})
