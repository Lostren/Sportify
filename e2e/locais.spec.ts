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
const SEU_CEP = { name: 'Seu CEP' }
const PERTO_DE_MIM = { name: 'Perto de mim' }

test('visitante acha locais pelo CEP, com distância e tipo', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Onde praticar Musculação')
  await expect(page.getByText('Locais reais na Grande Vitória')).toBeVisible()
  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()

  const primeiro = page.getByRole('listitem').first()
  await expect(primeiro.getByRole('heading', { level: 3 })).toBeVisible()
  await expect(primeiro).toContainText(/\d+\s?(m|km)/)
  await expect(primeiro).toContainText(/Público|Estabelecimento/)
})

/**
 * Yoga tem locais em Vitória e Vila Velha e nunca foi pesquisada em Cariacica: a lista pode
 * até trazer um local de Vitória dentro do raio, mas a tela avisa que a pesquisa da cidade de
 * partida não existe. 29140-010 é Roda Dagua, em Cariacica.
 */
test('esporte sem pesquisa na cidade diz isso, em vez de lista vazia', async ({ page }) => {
  await page.goto('/locais/yoga?cep=29140-010')

  await expect(page.getByText(/^Ainda não pesquisamos Yoga em Cariacica\./)).toBeVisible()
})

/**
 * Judô só tem locais em Vitória e Vila Velha, e Nova Almeida, no norte da Serra, fica a mais
 * de 20 km de todos: a lista vazia vem com o resumo, o aviso e o raio em destaque, e sem mapa.
 */
test('nenhum local no raio: resumo, aviso e o raio como saída, sem mapa', async ({ page }) => {
  await page.goto('/locais/judo?cep=29182-010')

  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Nenhum local a até 5 km')
  await expect(page.getByText(/^Ainda não pesquisamos .+ em Serra\./)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Procurar a até 15 km' })).toBeVisible()
  await expect(page.getByRole('group', { name: /^Mapa com você/ })).toHaveCount(0)
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

/**
 * Escalada não tem local nenhum nas quatro cidades. A tela diz isso antes de pedir o CEP ou a
 * localização — pedir para depois dizer "não há nada" seria o pedágio que o design tirou — e
 * as saídas do esporte viram o conteúdo.
 */
test('esporte sem nenhum local diz isso antes de pedir o ponto de partida', async ({ page }) => {
  await page.goto('/locais/escalada?cep=29055-350')

  await expect(
    page.getByRole('heading', {
      name: 'Ainda não temos locais de Escalada cadastrados na Grande Vitória.',
    }),
  ).toBeVisible()
  await expect(page.getByRole('tab')).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'Seu CEP' })).toHaveCount(0)
  await expect(page.getByRole('listitem')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Grupos de Escalada' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Conhecer Escalada' })).toBeVisible()
})

test('CEP de fora das quatro cidades é recusado com explicação e saída', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=01310-100')

  await expect(
    page.getByText(
      'Não encontramos esse CEP em Vitória, Vila Velha, Cariacica ou Serra, as cidades que pesquisamos.',
    ),
  ).toBeVisible()
  await expect(page.getByText(/busque pelo CEP de lá, como o do trabalho/)).toBeVisible()
})

/**
 * O CEP da conta preenchendo a tela (issue #37).
 *
 * Antes disto, a tela pedia o CEP a cada visita a quem já tinha dado o endereço. Agora, sem
 * `?cep=` na URL, quem tem sessão abre já listando, na aba "Seu CEP" — e o campo diz que aquele
 * é o CEP guardado, para a distância não aparecer sem explicação.
 */
test('quem tem sessão abre a tela já listando, na aba do CEP guardado', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/locais/musculacao')

  await expect(page.getByRole('tab', SEU_CEP)).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab', PERTO_DE_MIM)).toHaveAttribute('aria-selected', 'false')
  await expect(page.getByText('A partir de Roda Dagua, Cariacica.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Seu CEP' })).toHaveValue('29140010')
  await expect(page.getByText('O último CEP que você buscou. Troque quando quiser.')).toBeVisible()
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

  await expect(page.getByRole('textbox', { name: 'Seu CEP' })).toHaveValue('')
  await expect(page.getByText(/ou digite o CEP para ver os locais/)).toBeVisible()
  await expect(page.getByText(/Não sabe o seu CEP\?/)).toBeVisible()
})

/**
 * A busca por CEP pelo formulário (critérios 30 a 33 da issue #64). A conta tem um CEP só: o
 * que a busca grava é o mesmo que o perfil edita, e a cidade da conta vai junto com ele
 * (critério 5).
 */
async function buscarPeloCep(page: Page, cep: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Seu CEP' }).fill(cep)
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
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
  await expect(page.getByText(/O último CEP que você buscou/)).toBeVisible()

  expect(await dadosDoPerfil(usuario)).toMatchObject({
    postalCode: '29055350',
    cityId: await idDaCidade('Vitória'),
  })

  // É o mesmo CEP que o perfil mostra e edita.
  await page.goto('/perfil')
  await expect(page.getByText('Praia do Canto')).toBeVisible()

  // E a visita seguinte já abre listando a partir dele (critério 31).
  await page.goto('/locais/musculacao')
  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Seu CEP' })).toHaveValue('29055350')
})

test('CEP inválido, não reconhecido ou vazio não é gravado', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/locais/musculacao')

  await buscarPeloCep(page, '2905')
  await expect(page.getByText('Escreva os oito números do CEP, como 29060-900.')).toBeVisible()
  // O valor digitado continua no campo.
  await expect(page.getByRole('textbox', { name: 'Seu CEP' })).toHaveValue('2905')

  // 01310-100 é a Avenida Paulista: forma válida, cidade nenhuma nossa.
  await buscarPeloCep(page, '01310-100')
  await expect(page.getByText(/Não encontramos esse CEP em Vitória/)).toBeVisible()

  // No perfil, vazio apaga o CEP. Aqui é só uma busca sem origem, e não apaga nada.
  await buscarPeloCep(page, '')
  await expect(page).toHaveURL('/locais/musculacao?cep=')

  expect(await dadosDoPerfil(usuario)).toMatchObject({
    postalCode: CEP_DA_PRIMEIRA_CIDADE,
    cityId: await idDaCidade('Cariacica'),
  })
})

test('sem sessão, a busca por CEP funciona e não promete guardar nada', async ({ page }) => {
  await page.goto('/locais/musculacao')
  await expect(page.getByText(/Só para medir a distância/)).toBeVisible()
  await expect(page.getByText(/Guardamos na sua conta/)).toHaveCount(0)

  await buscarPeloCep(page, '29055-350')

  await expect(page).toHaveURL('/locais/musculacao?cep=29055350')
  await expect(page.getByText('A partir de Praia do Canto, Vitória.')).toBeVisible()
  await expect(page.getByRole('listitem').first()).toBeVisible()
})

/**
 * O mapa (issue #60, e a prévia com o mapa em tela cheia do D48).
 *
 * Tudo aqui afirma **DOM**, e nada afirma pixel do canvas. O MapLibre desenha inteiramente
 * dentro do `requestAnimationFrame`, que o navegador suspende em aba oculta — e a aba do
 * Playwright pode estar oculta. Um teste de pixel reprovaria sempre, e pela razão errada:
 * foi exatamente esse artefato que escondeu o defeito real da #60 por semanas.
 *
 * Marcador e atribuição são HTML posicionado por cima do canvas, criados fora do ciclo de
 * pintura. Esses aparecem com ou sem quadro, e por isso valem como medida.
 */
const MAPA = { name: /^Mapa com você e .+\. A lista abaixo tem os mesmos locais\.$/ }
const AMPLIAR = { name: 'Ver o mapa em tela cheia' }

test('a tela traz a prévia do mapa, parada, com um marcador por local mais a origem', async ({
  page,
}) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  const mapa = page.getByRole('group', MAPA)
  await expect(mapa).toBeVisible()

  // Cada local da lista tem um `h3`; a conta amarra o mapa à lista em vez de a um número
  // fixo, que mudaria junto com os dados de `data/locais/`.
  const quantosLocais = await page.getByRole('heading', { level: 3 }).count()
  expect(quantosLocais).toBeGreaterThan(0)

  await expect(mapa.locator('.maplibregl-marker')).toHaveCount(quantosLocais + 1)
  // Prévia parada (D48): sem zoom nem arrasto, para não prender a rolagem da página.
  await expect(mapa.locator('.maplibregl-ctrl-zoom-in')).toHaveCount(0)
  await expect(page.getByRole('button', AMPLIAR)).toBeVisible()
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

/**
 * O aviso de falha só deve existir quando o mapa falha de verdade. Ele é contado por um relógio
 * que só corre com a aba visível — se essa guarda quebrar, ele passa a aparecer em toda execução
 * automatizada, e este teste é quem avisa.
 */
test('o mapa que carrega não acusa falha', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  await expect(page.getByRole('group', MAPA)).toBeVisible()
  await expect(page.getByText('Não foi possível carregar o mapa')).toHaveCount(0)
})

/**
 * A prova de que o basemap chega — sem olhar um pixel.
 *
 * Os testes acima passariam com o mapa **quebrado**: marcador e atribuição são DOM da thread
 * principal, e continuam ali mesmo quando nenhum tile carrega. Foi assim que a #60 pareceu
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
  await expect(page.getByRole('group', MAPA)).toBeVisible()

  expect((await tile).url()).toContain('tiles.openfreemap.org')
})

function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * O mapa em tela cheia (D48): o carrossel na ordem da lista, sincronizado com os pinos. Tocar
 * num pino traz o card dele para o centro; as setas trocam de card e a troca é anunciada. Esc,
 * "reduzir" e o voltar do navegador fecham sem sair da tela.
 *
 * O pino é clicado por evento, e não pela posição: sem quadro de animação (aba oculta) os
 * marcadores podem estar empilhados, e o que se mede aqui é a ligação pino → card.
 */
test('o mapa em tela cheia traz o carrossel sincronizado com os pinos', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')
  await expect(page.getByRole('listitem').getByRole('heading', { level: 3 }).first()).toBeVisible()
  const nomes = await page
    .getByRole('listitem')
    .getByRole('heading', { level: 3 })
    .allTextContents()
  expect(nomes.length).toBeGreaterThan(1)
  const [nomeDoPrimeiro = '', nomeDoSegundo = ''] = nomes

  await page.getByRole('button', AMPLIAR).click()

  const dialogo = page.getByRole('dialog')
  await expect(dialogo).toBeVisible()
  await expect(dialogo.getByRole('heading', { level: 2 })).toContainText('a até 5 km')

  const carrossel = dialogo.getByRole('list', { name: 'Locais, do mais perto ao mais longe' })
  await expect(carrossel.getByRole('listitem')).toHaveCount(nomes.length)

  // Abre no mais perto.
  const primeiro = carrossel
    .getByRole('button', {
      name: new RegExp(`^${escapar(nomeDoPrimeiro)}, `),
    })
    .first()
  await expect(primeiro).toHaveAttribute('aria-current', 'true')

  // O pino do segundo traz o card dele para o centro. O nome do pino é "<nome>, <distância>";
  // o do card leva o tipo no meio, e por isso a expressão não o pega.
  await dialogo
    .getByRole('button', {
      name: new RegExp(`^${escapar(nomeDoSegundo)}, [\\d,]+\\s?(m|km)$`),
    })
    .first()
    .dispatchEvent('click')
  const segundo = carrossel.getByRole('button', {
    name: new RegExp(`^${escapar(nomeDoSegundo)}, `),
  })
  await expect(segundo.first()).toHaveAttribute('aria-current', 'true')

  // Pelo teclado: a seta volta ao primeiro, e a troca é anunciada.
  await segundo.first().focus()
  await page.keyboard.press('ArrowLeft')
  await expect(primeiro).toHaveAttribute('aria-current', 'true')
  await expect(dialogo.locator('[aria-live="polite"]')).toContainText(`1 de ${nomes.length}`)

  // Esc fecha, e o foco volta a quem abriu.
  await page.keyboard.press('Escape')
  await expect(dialogo).toBeHidden()
  await expect(page.getByRole('button', AMPLIAR)).toBeFocused()

  // O voltar do navegador também fecha, sem sair da tela de locais.
  await page.getByRole('button', AMPLIAR).click()
  await expect(dialogo).toBeVisible()
  await page.goBack()
  await expect(dialogo).toBeHidden()
  await expect(page).toHaveURL('/locais/musculacao?cep=29055-350')

  // E "reduzir" fecha pelo mesmo caminho.
  await page.getByRole('button', AMPLIAR).click()
  await dialogo.getByRole('button', { name: 'Reduzir o mapa' }).click()
  await expect(dialogo).toBeHidden()
  await expect(page).toHaveURL('/locais/musculacao?cep=29055-350')
})

/**
 * Os próximos passos com o mesmo esporte: os grupos, pelo filtro que a comunidade já tem, e a
 * lista de esportes com este aberto. Sem rota nova para nenhum dos dois.
 */
test('a tela de locais leva aos grupos e à lista de esportes', async ({ page }) => {
  await page.goto('/locais/musculacao?cep=29055-350')

  await expect(page.getByRole('link', { name: 'Grupos de Musculação' })).toHaveAttribute(
    'href',
    '/comunidade?esporte=musculacao',
  )
  await expect(page.getByRole('link', { name: 'Conhecer Musculação' })).toHaveAttribute(
    'href',
    '/esportes?aberto=musculacao',
  )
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

const DA_LOCALIZACAO = 'A partir da sua localização atual.'

/** O erro que o navegador devolve, e que a tela nunca deve mostrar. */
const ERRO_DE_SISTEMA = /User denied|Geolocation|PERMISSION_DENIED|POSITION_UNAVAILABLE|expired/i

/** Os nomes dos locais, na ordem da lista. */
function nomesDaLista(page: Page): Promise<string[]> {
  return page.getByRole('listitem').getByRole('heading', { level: 3 }).allTextContents()
}

/** As distâncias da lista, em metros, na ordem em que aparecem. */
async function distanciasDaLista(page: Page): Promise<number[]> {
  const textos = await page.getByRole('listitem').allTextContents()
  return textos.map((texto) => {
    const [, numero = '', unidade] = /Distância:\s*([\d,]+)\s?(m|km)/.exec(texto) ?? []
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

test('a tela oferece "Perto de mim" e só pede a localização no toque', async ({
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

  // As duas origens, em abas. A tela abre em "Seu CEP": só o toque em "Perto de mim" pede.
  await expect(page.getByRole('tablist', { name: 'Como buscar' })).toBeVisible()
  await expect(page.getByRole('tab', PERTO_DE_MIM)).toBeVisible()
  await expect(page.getByRole('tab', SEU_CEP)).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('textbox', { name: 'Seu CEP' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Buscar', exact: true })).toBeVisible()

  // Abrir a tela não pede nada: a página já hidratou e ainda não houve pedido.
  await page.waitForLoadState('networkidle')
  expect(await pedidos()).toBe(0)

  // Nem passar pelas abas com o teclado: as setas só movem o foco (ativação manual).
  await page.getByRole('tab', SEU_CEP).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('tab', PERTO_DE_MIM)).toBeFocused()
  expect(await pedidos()).toBe(0)

  await page.getByRole('tab', PERTO_DE_MIM).click()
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
  await page.getByRole('tab', PERTO_DE_MIM).click()

  await expect(page.getByText(DA_LOCALIZACAO)).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toContainText('a até 5 km')
  expect(await nomesDaLista(page)).toEqual(peloCep)

  const distancias = await distanciasDaLista(page)
  expect(distancias).toEqual([...distancias].sort((a, b) => a - b))

  // O mapa parte da localização, como parte do CEP.
  await expect(page.getByRole('group', MAPA)).toBeVisible()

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
  await page.getByRole('tab', PERTO_DE_MIM).click()
  await expect(page.getByText(DA_LOCALIZACAO)).toBeVisible()
  await expect(page.getByText(/A partir de Roda Dagua/)).toHaveCount(0)

  await expect(page).toHaveURL('/locais/musculacao')
  expect(await dadosDoPerfil(usuario)).toEqual(antes)

  // E voltar à aba do CEP devolve a tela a ele.
  await page.getByRole('tab', SEU_CEP).click()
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
  await page.getByRole('tab', PERTO_DE_MIM).click()

  await expect(page.getByRole('status').filter({ hasText: /fora de Vitória/ })).toContainText(
    'Se vai treinar numa delas, busque pelo CEP de lá.',
  )
  await expect(page.getByRole('listitem')).toHaveCount(0)
  await page.getByRole('tab', SEU_CEP).click()
  await expect(page.getByRole('textbox', { name: 'Seu CEP' })).toBeVisible()
})

test('localização negada orienta a busca por CEP, sem erro de sistema', async ({
  page,
  context,
}) => {
  await context.clearPermissions()
  await page.goto('/locais/musculacao')
  await page.getByRole('tab', PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText(
    'Não conseguimos usar sua localização. Busque pelo CEP.',
  )
  await expect(page.getByText(ERRO_DE_SISTEMA)).toHaveCount(0)
})

test('localização indisponível orienta a busca por CEP, sem erro de sistema', async ({ page }) => {
  await localizacaoQueFalha(page, 2)
  await page.goto('/locais/musculacao')
  await page.getByRole('tab', PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText(
    'Não conseguimos usar sua localização. Busque pelo CEP.',
  )
  await expect(page.getByText(ERRO_DE_SISTEMA)).toHaveCount(0)
})

test('localização que não responde a tempo orienta a busca por CEP', async ({ page }) => {
  // O pior caso: o navegador nunca chama de volta, nem com erro — é o que faz o navegador que
  // ignora o pedido de permissão dispensado. Só a espera da própria tela resolve.
  await page.clock.install()
  await localizacaoQueFalha(page, null)
  await page.goto('/locais/musculacao')
  await page.getByRole('tab', PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText('Procurando locais perto de você…')
  await page.clock.runFor(20_000)

  await expect(page.getByRole('status')).toHaveText(
    'A localização demorou demais para responder. Tente de novo ou busque pelo CEP.',
  )
})

test('o tempo esgotado do próprio navegador tem a mesma orientação', async ({ page }) => {
  await localizacaoQueFalha(page, 3)
  await page.goto('/locais/musculacao')
  await page.getByRole('tab', PERTO_DE_MIM).click()

  await expect(page.getByRole('status')).toHaveText(
    'A localização demorou demais para responder. Tente de novo ou busque pelo CEP.',
  )
  await expect(page.getByText(ERRO_DE_SISTEMA)).toHaveCount(0)
})
