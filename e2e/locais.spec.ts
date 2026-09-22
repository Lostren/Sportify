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

/**
 * O mapa (issue #60).
 *
 * Tudo aqui afirma **DOM**, e nada afirma pixel do canvas. O MapLibre desenha inteiramente
 * dentro do `requestAnimationFrame`, que o navegador suspende em aba oculta — e a aba do
 * Playwright pode estar oculta. Um teste de pixel reprovaria sempre, e pela razão errada:
 * foi exatamente esse artefato que escondeu o defeito real da #60 por semanas.
 *
 * Marcador, controle de zoom e atribuição são HTML posicionado por cima do canvas, criados
 * fora do ciclo de pintura. Esses aparecem com ou sem quadro, e por isso valem como medida.
 */
const MAPA = { name: /^Mapa com \d+ locais? e o seu ponto de partida$/ }

test('a tela traz o mapa, com um marcador por local mais a origem', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  const mapa = page.getByRole('region', MAPA)
  await expect(mapa).toBeVisible()

  // Cada local da lista tem um `h3`; a conta amarra o mapa à lista em vez de a um número
  // fixo, que mudaria junto com os dados de `data/locais/`.
  const quantosLocais = await page.getByRole('heading', { level: 3 }).count()
  expect(quantosLocais).toBeGreaterThan(0)

  await expect(mapa.locator('.maplibregl-marker')).toHaveCount(quantosLocais + 1)
  await expect(mapa.locator('.maplibregl-ctrl-zoom-in')).toBeVisible()
})

/**
 * A atribuição vem do TileJSON do OpenFreeMap, e o controle padrão a mostra sozinho. O teste
 * existe para o dia em que alguém "melhorar" isso escrevendo o crédito à mão: aí aparecem duas
 * cópias, livres para discordar da fonte, e creditar o OSM é obrigação da licença, não enfeite.
 */
test('o mapa credita o OpenStreetMap, numa cópia só', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  const atribuicao = page.locator('.maplibregl-ctrl-attrib-inner')
  await expect(atribuicao).toHaveCount(1)
  await expect(atribuicao).toContainText('OpenStreetMap')
})

test('sem local para mostrar, não há mapa', async ({ page }) => {
  await page.goto('/locais/escalada?cep=29055-350')

  await expect(page.getByRole('region', MAPA)).toHaveCount(0)
})

/**
 * O aviso de falha só deve existir quando o mapa falha de verdade. Ele é contado por um relógio
 * que só corre com a aba visível — se essa guarda quebrar, ele passa a aparecer em toda execução
 * automatizada, e este teste é quem avisa.
 */
test('o mapa que carrega não acusa falha', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  await expect(page.getByRole('region', MAPA)).toBeVisible()
  await expect(page.getByText('Não foi possível carregar o mapa')).toHaveCount(0)
})

/**
 * A prova de que o basemap chega — sem olhar um pixel.
 *
 * Os testes acima passariam com o mapa **quebrado**: marcador, controle e atribuição são DOM da
 * thread principal, e continuam ali mesmo quando nenhum tile carrega. Foi assim que a #60 pareceu
 * quase pronta por semanas, e é o buraco que este teste fecha.
 *
 * O que separa o mapa vivo do morto é o pedido do tile vetorial, que sai de dentro do worker do
 * MapLibre — e foi exatamente ele que sumiu quando o worker parou de ser empacotado junto
 * (`maplibre-gl` 6.x distribui o worker como arquivo à parte, que o bundler do Next não emite).
 * O Playwright enxerga a requisição do worker; o `performance.getEntriesByType('resource')` da
 * página, não. Daí a medida ser aqui, e não dentro do navegador.
 */
test('o mapa pede tile vetorial de verdade, e não só monta o HTML', async ({ page }) => {
  const tile = page.waitForRequest(/\.pbf(\?|$)/, { timeout: 30_000 })

  await page.goto('/locais/musculacao?cep=29055-350')
  await expect(page.getByRole('region', MAPA)).toBeVisible()

  expect((await tile).url()).toContain('tiles.openfreemap.org')
})

/**
 * O cruzamento da v2 com a v3.
 *
 * A base de 961 locais é o que nenhum concorrente genérico copia, e `groups.location_id`
 * é o que a transforma em comunidade (data-model §8, decisão B). Sem estes dois links, o
 * gancho existia no banco e não tinha porta na interface.
 */
test('a tela de locais leva à comunidade, pelo local e pelo esporte', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  // O link geral usa o filtro que a comunidade já tem — sem rota nova.
  await expect(page.getByRole('link', { name: /Ver grupos de musculação/ })).toHaveAttribute(
    'href',
    '/comunidade?esporte=musculacao',
  )

  // E cada local leva ao formulário já apontando para ele.
  const primeiro = page.getByRole('listitem').first()
  const criar = primeiro.getByRole('link', { name: /Criar grupo aqui/ })
  await expect(criar).toHaveAttribute('href', /^\/comunidade\/novo\?local=[0-9a-f-]{36}$/)
})

/**
 * A tela de locais é pública e `/comunidade/novo` não. O visitante sem sessão não pode
 * cair num 404 nem numa tela vazia: o middleware o manda ao cadastro guardando o destino,
 * e ele volta para o formulário certo depois de entrar.
 */
test('visitante que clica em criar grupo entra e volta para o local certo', async ({
  page,
  usuario,
}) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  const criar = page
    .getByRole('listitem')
    .first()
    .getByRole('link', { name: /Criar grupo aqui/ })
  const destino = await criar.getAttribute('href')
  await criar.click()

  // Cai no cadastro, e quem já tem conta segue pelo "Entrar" dele, que leva o destino junto.
  await expect(page).toHaveURL(`/cadastro?proximo=${encodeURIComponent(destino ?? '')}`)
  await page.getByRole('link', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(`/entrar?proximo=${encodeURIComponent(destino ?? '')}`)

  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page).toHaveURL(destino ?? '')
  // O formulário abre com o esporte e a cidade do local, e diz qual local é.
  await expect(page.getByLabel('Esporte')).toHaveValue('musculacao')
  await expect(page.getByText('Este grupo vai ficar ancorado em')).toBeVisible()
})
