import type { Page } from '@playwright/test'

import { chaves } from './apoio/chaves'
import { entrar, expect, test } from './apoio/fixtures'
import { CEP_DA_PRIMEIRA_CIDADE, dadosDoPerfil, idDaCidade } from './apoio/supabase'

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
 * O CEP da URL vence o da conta. E abrir um link com CEP não é buscar: quem grava é o envio do
 * formulário (critério 30 da issue #64), senão abrir o link compartilhado por outra pessoa
 * trocaria o CEP da conta de quem o abriu.
 */
test('CEP da URL tem precedência sobre o da conta, e abrir o link não grava', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/locais/musculacao?cep=29055-350')

  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()

  await page.goto('/perfil')
  await expect(page.getByText('Roda Dagua')).toBeVisible()
  expect((await dadosDoPerfil(usuario)).postalCode).toBe(CEP_DA_PRIMEIRA_CIDADE)
})

test('visitante sem sessão continua vendo o campo vazio', async ({ page }) => {
  await page.goto('/locais/musculacao')

  await expect(page.getByLabel('Seu CEP')).toHaveValue('')
  await expect(page.getByText(/ou digite o CEP para ver os locais/)).toBeVisible()
})

/**
 * A busca por CEP pelo formulário (critérios 30 a 33 da issue #64). A conta tem um CEP só: o
 * que a busca grava é o mesmo que o perfil edita, e a cidade da conta vai junto com ele
 * (critério 5).
 */
async function buscarPeloCep(page: Page, cep: string): Promise<void> {
  await page.getByLabel('Seu CEP').fill(cep)
  await page.getByRole('button', { name: 'Buscar por CEP' }).click()
}

test('com sessão, buscar um CEP válido grava na conta, com a cidade dele', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/locais/musculacao')
  await expect(page.getByText(/A partir de Roda Dagua, Cariacica/)).toBeVisible()

  await buscarPeloCep(page, '29055-350')

  // A busca continua na URL, para o link ser compartilhável.
  await expect(page).toHaveURL('/locais/musculacao?cep=29055350')
  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()

  expect(await dadosDoPerfil(usuario)).toMatchObject({
    postalCode: '29055350',
    cityId: await idDaCidade('Vitória'),
  })

  // É o mesmo CEP que o perfil mostra e edita.
  await page.goto('/perfil')
  await expect(page.getByText('Praia do Canto')).toBeVisible()

  // E a visita seguinte já abre listando a partir dele (critério 31).
  await page.goto('/locais/musculacao')
  await expect(
    page.getByText('A partir de Praia do Canto, Vitória, o endereço do seu perfil.'),
  ).toBeVisible()
})

test('CEP inválido, não reconhecido ou vazio não é gravado', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/locais/musculacao')

  await buscarPeloCep(page, '2905')
  await expect(page.getByText('Escreva os oito números do CEP, como 29060-900.')).toBeVisible()

  // 01310-100 é a Avenida Paulista: forma válida, cidade nenhuma nossa.
  await buscarPeloCep(page, '01310-100')
  await expect(page.getByText(/não é de Vitória, Vila Velha, Cariacica ou Serra/)).toBeVisible()

  // No perfil, vazio apaga o CEP. Aqui é só uma busca sem origem, e não apaga nada.
  await buscarPeloCep(page, '')
  await expect(page).toHaveURL('/locais/musculacao?cep=')

  expect(await dadosDoPerfil(usuario)).toMatchObject({
    postalCode: CEP_DA_PRIMEIRA_CIDADE,
    cityId: await idDaCidade('Cariacica'),
  })
})

test('sem sessão, a busca por CEP funciona e diz que nada fica guardado', async ({ page }) => {
  await page.goto('/locais/musculacao')
  await expect(page.getByText(/Só para medir a distância/)).toBeVisible()

  await buscarPeloCep(page, '29055-350')

  await expect(page).toHaveURL('/locais/musculacao?cep=29055350')
  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()
  await expect(page.getByRole('listitem').first()).toBeVisible()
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

/**
 * "Ver perto de mim" (critérios 24 a 29 da issue #64).
 *
 * A localização é a do navegador de teste: `grantPermissions` e `setGeolocation` para a
 * permissão dada, e um `getCurrentPosition` trocado antes de a página carregar para os casos
 * que o Chromium não simula sozinho — a posição indisponível e a que nunca chega.
 *
 * O ponto de dentro é o do CEP 29055-350 (Praia do Canto) em `data/ceps/vitoria.json`, para a
 * lista poder ser comparada com a da busca por CEP. O de fora é Guarapari, a 20 km do endereço
 * mais próximo das quatro cidades.
 */
const PRAIA_DO_CANTO = { latitude: -20.29995, longitude: -40.294295 }
const GUARAPARI = { latitude: -20.67, longitude: -40.5 }

const VER_PERTO_DE_MIM = { name: 'Ver perto de mim' }
const DA_LOCALIZACAO = 'A partir da sua localização atual.'

/** O erro que o navegador devolve, e que a tela nunca deve mostrar. */
const ERRO_DE_SISTEMA = /User denied|Geolocation|PERMISSION_DENIED|POSITION_UNAVAILABLE|expired/i

/** Os nomes dos locais, na ordem da lista. */
function nomesDaLista(page: Page): Promise<string[]> {
  return page.getByRole('listitem').getByRole('heading', { level: 3 }).allTextContents()
}

/** As distâncias da lista, em metros, na ordem em que aparecem. */
async function distanciasDaLista(page: Page): Promise<number[]> {
  const textos = await page.locator('li p', { hasText: 'Distância:' }).allTextContents()
  return textos.map((texto) => {
    const [, numero = '', unidade] = /([\d,]+)\s?(m|km)/.exec(texto) ?? []
    const valor = Number(numero.replace(',', '.'))
    return unidade === 'km' ? valor * 1000 : valor
  })
}

/**
 * Troca o `getCurrentPosition` do navegador por um que falha com o código dado, ou que nunca
 * responde (`null`). O erro leva uma mensagem de sistema de verdade, para o teste provar que
 * ela não chega à tela.
 */
async function localizacaoQueFalha(page: Page, codigo: 2 | 3 | null): Promise<void> {
  await page.addInitScript((codigo) => {
    navigator.geolocation.getCurrentPosition = (_ok, erro) => {
      if (codigo === null) return
      erro?.({
        code: codigo,
        message: codigo === 2 ? 'POSITION_UNAVAILABLE: provider failed' : 'Timeout expired',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      })
    }
  }, codigo)
}

test('a tela oferece "Ver perto de mim" e só pede a localização no toque', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(PRAIA_DO_CANTO)

  // Conta os pedidos ao navegador, sem mudar o que eles fazem.
  await page.addInitScript(() => {
    const janela = window as Window & { pedidosDeLocalizacao?: number }
    janela.pedidosDeLocalizacao = 0
    const geo = navigator.geolocation
    const pedir = geo.getCurrentPosition.bind(geo)
    const vigiar = geo.watchPosition.bind(geo)
    geo.getCurrentPosition = (...args) => {
      janela.pedidosDeLocalizacao = (janela.pedidosDeLocalizacao ?? 0) + 1
      pedir(...args)
    }
    geo.watchPosition = (...args) => {
      janela.pedidosDeLocalizacao = (janela.pedidosDeLocalizacao ?? 0) + 1
      return vigiar(...args)
    }
  })
  const pedidos = () =>
    page.evaluate(() => (window as Window & { pedidosDeLocalizacao?: number }).pedidosDeLocalizacao)

  await page.goto('/locais/musculacao')

  // As duas origens, com o CEP como alternativa.
  await expect(page.getByRole('button', VER_PERTO_DE_MIM)).toBeVisible()
  await expect(page.getByLabel('Seu CEP')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Buscar por CEP' })).toBeVisible()

  // Abrir a tela não pede nada: a página já hidratou e ainda não houve pedido.
  await page.waitForLoadState('networkidle')
  expect(await pedidos()).toBe(0)

  await page.getByRole('button', VER_PERTO_DE_MIM).click()
  await expect(page.getByText(DA_LOCALIZACAO)).toBeVisible()
  expect(await pedidos()).toBe(1)
})

test('com a localização dentro das quatro cidades, a lista sai por distância a partir dela', async ({
  page,
  context,
}) => {
  // A lista da busca por CEP a partir do mesmo ponto é a referência.
  await page.goto('/locais/musculacao?cep=29055-350')
  await expect(page.getByRole('listitem').first()).toBeVisible()
  const peloCep = await nomesDaLista(page)
  expect(peloCep.length).toBeGreaterThan(1)

  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(PRAIA_DO_CANTO)
  await page.goto('/locais/musculacao')
  await page.getByRole('button', VER_PERTO_DE_MIM).click()

  await expect(page.getByText(DA_LOCALIZACAO)).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toContainText('a até 5 km')
  expect(await nomesDaLista(page)).toEqual(peloCep)

  const distancias = await distanciasDaLista(page)
  expect(distancias).toEqual([...distancias].sort((a, b) => a - b))

  // O mapa parte da localização, como parte do CEP.
  await expect(page.getByRole('region', MAPA)).toBeVisible()

  // Trocar de raio refaz a busca da mesma localização, sem ir para a URL.
  await page.getByRole('button', { name: 'Procurar a até 15 km' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toContainText('a até 15 km')
  await expect(page.getByText(DA_LOCALIZACAO)).toBeVisible()
  await expect(page).toHaveURL('/locais/musculacao')
})

test('a localização não vai para a conta nem para o endereço da página', async ({
  page,
  context,
  usuario,
}) => {
  await entrar(page, usuario)
  const antes = await dadosDoPerfil(usuario)

  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(PRAIA_DO_CANTO)
  await page.goto('/locais/musculacao')

  // A tela abre pelo CEP da conta, e a localização toma o lugar dele.
  await expect(page.getByText(/A partir de Roda Dagua, Cariacica/)).toBeVisible()
  await page.getByRole('button', VER_PERTO_DE_MIM).click()
  await expect(page.getByText(DA_LOCALIZACAO)).toBeVisible()
  await expect(page.getByText(/A partir de Roda Dagua/)).toHaveCount(0)

  await expect(page).toHaveURL('/locais/musculacao')
  expect(await dadosDoPerfil(usuario)).toEqual(antes)

  // E buscar pelo CEP devolve a tela a ele.
  await page.getByRole('button', { name: 'Buscar por CEP' }).click()
  await expect(page.getByText('A partir de Roda Dagua, Cariacica.')).toBeVisible()
  await expect(page.getByText(DA_LOCALIZACAO)).toHaveCount(0)
})

test('localização fora das quatro cidades orienta a buscar pelo CEP de onde vai treinar', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(GUARAPARI)
  await page.goto('/locais/musculacao')
  await page.getByRole('button', VER_PERTO_DE_MIM).click()

  await expect(page.getByRole('status').filter({ hasText: /fora de Vitória/ })).toContainText(
    'Busque pelo CEP de onde você vai treinar',
  )
  await expect(page.getByRole('listitem')).toHaveCount(0)
  await expect(page.getByLabel('Seu CEP')).toBeVisible()
})

test('localização negada orienta a busca por CEP, sem erro de sistema', async ({
  page,
  context,
}) => {
  await context.clearPermissions()
  await page.goto('/locais/musculacao')
  await page.getByRole('button', VER_PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText(
    'Sem permissão para usar a sua localização. Busque pelo CEP, logo abaixo.',
  )
  await expect(page.getByText(ERRO_DE_SISTEMA)).toHaveCount(0)
})

test('localização indisponível orienta a busca por CEP, sem erro de sistema', async ({ page }) => {
  await localizacaoQueFalha(page, 2)
  await page.goto('/locais/musculacao')
  await page.getByRole('button', VER_PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText(
    'Não foi possível descobrir a sua localização. Busque pelo CEP, logo abaixo.',
  )
  await expect(page.getByText(ERRO_DE_SISTEMA)).toHaveCount(0)
})

test('localização que não responde a tempo orienta a busca por CEP', async ({ page }) => {
  // O pior caso: o navegador nunca chama de volta, nem com erro — é o que faz o navegador que
  // ignora o pedido de permissão dispensado. Só a espera da própria tela resolve.
  await page.clock.install()
  await localizacaoQueFalha(page, null)
  await page.goto('/locais/musculacao')
  await page.getByRole('button', VER_PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText('Procurando locais perto de você…')
  await page.clock.runFor(20_000)

  await expect(page.getByRole('status')).toHaveText(
    'A localização demorou demais para responder. Tente de novo ou busque pelo CEP, logo abaixo.',
  )
})

test('o tempo esgotado do próprio navegador tem a mesma orientação', async ({ page }) => {
  await localizacaoQueFalha(page, 3)
  await page.goto('/locais/musculacao')
  await page.getByRole('button', VER_PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText(
    'A localização demorou demais para responder. Tente de novo ou busque pelo CEP, logo abaixo.',
  )
  await expect(page.getByText(ERRO_DE_SISTEMA)).toHaveCount(0)
})
