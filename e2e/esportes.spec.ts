import type { Page } from '@playwright/test'

import { SPORTS, findSport } from '../src/features/sports/catalog'
import { entrar, expect, responderOQuiz, test } from './apoio/fixtures'
import { esporteAtivo, patchDoPerfil, primeiroLugarDaUltimaSubmissao } from './apoio/supabase'

/**
 * A lista de esportes (issue #71, critérios 26 a 29).
 *
 * As linhas são achadas pelo `id` do `<li>` (`esporte-<slug>`), e não pelo nome do botão: o
 * nome carrega posição, frase e porcentagem, e "Surf" casaria também com "Kitesurf".
 */
function linha(page: Page, slug: string) {
  return page.locator(`#esporte-${slug}`)
}

function botao(page: Page, slug: string) {
  return linha(page, slug).getByRole('button')
}

/** Os slugs na ordem em que a lista os mostra. */
async function ordemNaTela(page: Page): Promise<string[]> {
  const ids = await page
    .locator('ol > li[id^="esporte-"]')
    .evaluateAll((itens) => itens.map((item) => item.id))
  return ids.map((id) => id.replace(/^esporte-/, ''))
}

test('sem sessão, a lista traz os 20 em ordem alfabética, sem porcentagem', async ({ page }) => {
  const resposta = await page.goto('/esportes')

  expect(resposta?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: 'Todos os esportes' })).toBeVisible()

  const alfabetica = [...SPORTS]
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((esporte) => esporte.slug)
  expect(await ordemNaTela(page)).toEqual(alfabetica)

  await expect(page.getByText(/^\d+%$/)).toHaveCount(0)
  // Sem sessão não há resultado que tenha falhado: nada de aviso de erro.
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)
})

test('com resultado, a ordem é a do ranking e o esporte ativo está marcado', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const primeiro = await primeiroLugarDaUltimaSubmissao(usuario)

  await page.goto('/esportes')
  await expect(page.getByText(/Na ordem do seu resultado mais recente/)).toBeVisible()

  const ordem = await ordemNaTela(page)
  expect(ordem).toHaveLength(SPORTS.length)
  expect(ordem[0]).toBe(primeiro)
  await expect(botao(page, primeiro)).toContainText('1º lugar')
  await expect(botao(page, primeiro)).toContainText(/\d+%/)

  // "Seu esporte" só no ativo, que depois do quiz é o 1º lugar.
  expect(await esporteAtivo(usuario)).toBe(primeiro)
  await expect(page.getByText('Seu esporte', { exact: true })).toHaveCount(1)
  await expect(linha(page, primeiro).getByText('Seu esporte', { exact: true })).toBeVisible()
})

test('a marca segue o esporte ativo da conta, não o 1º lugar', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const primeiro = await primeiroLugarDaUltimaSubmissao(usuario)
  const outro = SPORTS.find(
    (esporte) => esporte.slug !== primeiro && esporte.requires.length === 0,
  )!
  expect((await patchDoPerfil(usuario, { active_sport_slug: outro.slug })).status).toBe(204)

  await page.goto('/esportes')

  await expect(linha(page, outro.slug).getByText('Seu esporte', { exact: true })).toBeVisible()
  await expect(page.getByText('Seu esporte', { exact: true })).toHaveCount(1)
})

test('quem não tem o mar na rotina vê os esportes de mar no fim, marcados "Fora"', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  // A terceira opção do "mar" é "Não, não seria realista pra mim".
  await responderOQuiz(page, 2)

  await page.goto('/esportes')

  const deMar = SPORTS.filter((esporte) => esporte.requires.includes('sea'))
    .map((esporte) => esporte.slug)
    .sort()
  const ordem = await ordemNaTela(page)
  expect(ordem).toHaveLength(SPORTS.length)
  expect(ordem.slice(-deMar.length)).toEqual(deMar)

  const surf = botao(page, 'surf')
  await expect(surf).toContainText('Fora')
  await expect(surf).not.toContainText(/\d+%/)

  await surf.click()
  await expect(linha(page, 'surf').getByText(/Ficou de fora do seu resultado/)).toBeVisible()
  await expect(linha(page, 'surf').getByText('Por que combina com você')).toHaveCount(0)
})

test('um esporte aberto por vez, expandindo no lugar, com o link de locais', async ({ page }) => {
  await page.goto('/esportes')

  const volei = botao(page, 'volei')
  const yoga = botao(page, 'yoga')

  await volei.click()
  await expect(volei).toHaveAttribute('aria-expanded', 'true')
  await expect(page).toHaveURL('/esportes?aberto=volei')

  const conteudo = linha(page, 'volei')
  await expect(conteudo.getByText(findSport('volei')!.fact)).toBeVisible()
  await expect(conteudo.getByRole('link', { name: 'Onde praticar Vôlei' })).toHaveAttribute(
    'href',
    '/locais/volei',
  )
  // Sem ação de tornar o esporte o seu (D12, D15).
  await expect(page.getByRole('button', { name: /tornar|escolher/i })).toHaveCount(0)

  await yoga.click()
  await expect(yoga).toHaveAttribute('aria-expanded', 'true')
  await expect(volei).toHaveAttribute('aria-expanded', 'false')
  await expect(conteudo.getByText(findSport('volei')!.fact)).toBeHidden()

  // Tocar no aberto fecha.
  await yoga.click()
  await expect(yoga).toHaveAttribute('aria-expanded', 'false')
  await expect(page).toHaveURL('/esportes')
})

test('abre pelo teclado, com o foco no conteúdo aberto', async ({ page }) => {
  await page.goto('/esportes')

  await botao(page, 'corrida').focus()
  await page.keyboard.press('Enter')

  await expect(botao(page, 'corrida')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#esporte-corrida-conteudo')).toBeFocused()
})

test('/esportes?aberto=<slug> chega com o esporte aberto e à vista', async ({ page }) => {
  await page.goto('/esportes?aberto=musculacao')

  await expect(botao(page, 'musculacao')).toHaveAttribute('aria-expanded', 'true')
  await expect(linha(page, 'musculacao')).toBeInViewport()
  await expect(page.getByRole('button', { expanded: true })).toHaveCount(1)
})

test('slug desconhecido em ?aberto= abre a lista fechada', async ({ page }) => {
  const resposta = await page.goto('/esportes?aberto=quadribol')

  expect(resposta?.status()).toBe(200)
  await expect(page.getByRole('button', { expanded: true })).toHaveCount(0)
})

/** Critério 29, conferido pela resposta HTTP: o redirecionamento é permanente. */
test('/esporte/<slug> redireciona de vez para a lista com o esporte aberto', async ({
  page,
  request,
}) => {
  const resposta = await request.get('/esporte/surf', { maxRedirects: 0 })

  expect(resposta.status()).toBe(308)
  expect(resposta.headers()['location']).toBe('/esportes?aberto=surf')

  await page.goto('/esporte/surf')
  await expect(page).toHaveURL('/esportes?aberto=surf')
  await expect(botao(page, 'surf')).toHaveAttribute('aria-expanded', 'true')
  await expect(page).toHaveTitle(/Surf/)
})

test('o convite de dupla não leva mais à página do esporte', async ({ page }) => {
  await page.goto('/dupla?t=volei-arena-saque-e-bloqueio')

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Primeira aula de Vôlei')
  await expect(page.getByRole('link', { name: /Ver como começar/ })).toHaveCount(0)
  await expect(page.locator('a[href^="/esporte/"]')).toHaveCount(0)
})
