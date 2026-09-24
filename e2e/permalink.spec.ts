import type { Locator } from '@playwright/test'

import { entrar, expect, preencherEntrada, responderOQuiz, test } from './apoio/fixtures'
import {
  apagarUsuario,
  criarUsuarioConfirmado,
  primeiraCidade,
  ultimaSubmissaoId,
} from './apoio/supabase'

/**
 * `/resultado/[id]` — o permalink de um resultado.
 *
 * Metade destes testes é sobre o que a rota **recusa**. Uma URL que carrega o id de uma
 * linha do banco é exatamente o lugar onde autorização quebrada não aparece: a página
 * renderiza bonito, e só quem trocar o uuid descobre que ela mostra o resultado dos
 * outros.
 */

const AVISO_DE_ANTIGO = 'Este não é o seu resultado mais recente'

/** Toca na faixa à vista de um card lateral, perto da borda de fora dele. */
async function tocarNaBorda(card: Locator, lado: 'esquerda' | 'direita') {
  const caixa = await card.boundingBox()
  if (!caixa) throw new Error('o card não está na tela')
  const x = lado === 'esquerda' ? 12 : caixa.width - 12
  await card.click({ position: { x, y: caixa.height / 2 } })
}

test('o resultado mais recente abre pelo permalink, sem aviso de antigo', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const id = await ultimaSubmissaoId(usuario)
  const resposta = await page.goto(`/resultado/${id}`)

  expect(resposta?.status()).toBe(200)
  await expect(page.getByText('Seu resultado', { exact: true })).toBeVisible()
  await expect(page.getByText(AVISO_DE_ANTIGO)).toHaveCount(0)
})

test('um resultado antigo se anuncia como antigo e leva ao mais recente', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)

  await responderOQuiz(page, 0)
  const antiga = await ultimaSubmissaoId(usuario)

  await responderOQuiz(page, 1)

  await page.goto(`/resultado/${antiga}`)

  await expect(page.getByText(AVISO_DE_ANTIGO)).toBeVisible()
  await expect(page.getByText(/^Resultado de \d+ de /)).toBeVisible()

  await page.getByRole('link', { name: 'Ver o resultado mais recente' }).click()
  await expect(page).toHaveURL(/\/resultado$/)
})

/**
 * Critério 24 da #71: a saída do resultado diz para onde volta. Na primeira vez é
 * "Continuar"; reaberto pela home ou por Seus resultados, é o caminho de volta, pelo `?de=`
 * que as duas telas põem no link.
 */
test('reaberto, o resultado volta para a tela de origem', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  await expect(page.getByRole('link', { name: 'Continuar' })).toHaveAttribute('href', '/inicio')

  const id = await ultimaSubmissaoId(usuario)

  await page.goto(`/resultado/${id}?de=inicio`)
  await expect(page.getByText(/^Resultado de /)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Voltar para a home' })).toHaveAttribute(
    'href',
    '/inicio',
  )
  await expect(page.getByRole('link', { name: 'Continuar' })).toHaveCount(0)

  await page.goto(`/resultado/${id}?de=resultados`)
  await expect(page.getByRole('link', { name: 'Voltar para Seus resultados' })).toHaveAttribute(
    'href',
    '/resultados',
  )
})

/**
 * Critério 21: arrastar nunca é o único jeito de trocar de card. Aqui, o teclado e o toque
 * simples — setas trocam, tocar num lateral o traz ao centro, Enter abre, Esc fecha.
 */
test('os três cards trocam pelo teclado e pelo toque, e o do centro abre', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const cards = page.getByRole('list', { name: 'Seus três esportes' }).getByRole('button')
  await expect(cards.nth(0)).toHaveAttribute('aria-current', 'true')

  await cards.nth(0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(cards.nth(1)).toHaveAttribute('aria-current', 'true')
  await expect(cards.nth(1)).toBeFocused()

  // Tocar num lateral só o traz ao centro, sem abrir. O lateral está atrás do card do
  // centro, e só a borda dele fica à vista: é nela que o dedo toca. Com o 2º no centro, o 3º
  // está à direita.
  await tocarNaBorda(cards.nth(2), 'direita')
  await expect(cards.nth(2)).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Com o 3º no centro, o 1º passou para a direita. Enter no card do centro abre.
  await tocarNaBorda(cards.nth(0), 'direita')
  await expect(cards.nth(0)).toHaveAttribute('aria-current', 'true')
  await cards.nth(0).focus()
  await page.keyboard.press('Enter')

  const aberto = page.getByRole('dialog')
  await expect(aberto).toBeVisible()
  await expect(aberto.getByRole('heading', { name: 'Por que combina com você' })).toBeVisible()

  // Dentro do card aberto dá para passar ao próximo sem fechar.
  await aberto.getByRole('button', { name: /^2º lugar/ }).click()
  await expect(aberto.getByRole('button', { name: /^2º lugar/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(cards.nth(1)).toHaveAttribute('aria-current', 'true')
})

/**
 * O fim do card aberto leva à home sem precisar fechá-lo antes. E o voltar da home cai no
 * resultado de uma vez só: o card tinha posto uma entrada no histórico ao abrir, e o link a
 * substitui em vez de empilhar outra.
 */
test('do card aberto dá para ir à home, e o voltar devolve ao resultado', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page)
  const resultado = page.url()

  await page.getByRole('list', { name: 'Seus três esportes' }).getByRole('button').nth(0).click()
  const aberto = page.getByRole('dialog')
  await expect(aberto).toBeVisible()

  await aberto.getByRole('link', { name: 'Ir para a home' }).click()
  await expect(page).toHaveURL('/inicio')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.goBack()
  await expect(page).toHaveURL(resultado)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('o ?esporte= do link põe aquele esporte no centro', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const cards = page.getByRole('list', { name: 'Seus três esportes' }).getByRole('button')
  const segundo = await cards.nth(1).getAttribute('data-esporte')
  expect(segundo).toBeTruthy()

  const id = await ultimaSubmissaoId(usuario)

  await page.goto(`/resultado/${id}?de=inicio&esporte=${segundo}`)
  await expect(cards.nth(1)).toHaveAttribute('aria-current', 'true')

  // Um esporte fora dos três não é erro: o 1º fica no centro, como sempre.
  await page.goto(`/resultado/${id}?de=inicio&esporte=quadribol`)
  await expect(cards.nth(0)).toHaveAttribute('aria-current', 'true')
})

test('avaliar pelo permalink grava, e a avaliação volta marcada', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const id = await ultimaSubmissaoId(usuario)
  await page.goto(`/resultado/${id}`)

  await page.getByRole('button', { name: 'Mais ou menos' }).click()
  await expect(page.getByText('Anotado')).toBeVisible()

  // Reaberto, a avaliação mostra a resposta dada antes, marcada (brief do S08, estado 3).
  await page.goto(`/resultado/${id}?de=resultados`)
  await expect(page.getByRole('button', { name: 'Mais ou menos' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

/**
 * O negativo que mais importa. A RLS já torna a linha invisível; o 404 é o que impede
 * a rota de virar oráculo de "essa submissão existe" para quem tiver uma lista de uuids.
 */
test('o resultado de outra pessoa é 404', async ({ page, browser, usuario }) => {
  const cidade = await primeiraCidade()
  const bruno = await criarUsuarioConfirmado('Bruno Lima', cidade.id)

  const contexto = await browser.newContext()
  const pagina = await contexto.newPage()
  await entrar(pagina, bruno)
  await responderOQuiz(pagina, 1)
  const alheia = await ultimaSubmissaoId(bruno)
  await contexto.close()

  await entrar(page, usuario)
  const resposta = await page.goto(`/resultado/${alheia}`)

  expect(resposta?.status()).toBe(404)
  await expect(page.getByText('Não encontramos esse resultado.')).toBeVisible()
  await expect(page.getByText('Bruno')).toHaveCount(0)

  await apagarUsuario(bruno.id)
})

test('id inexistente é 404', async ({ page, usuario }) => {
  await entrar(page, usuario)

  const resposta = await page.goto('/resultado/00000000-0000-4000-8000-000000000000')

  expect(resposta?.status()).toBe(404)
  await expect(page.getByRole('link', { name: 'Ver Seus resultados' })).toHaveAttribute(
    'href',
    '/resultados',
  )
})

/**
 * Sem o Zod antes da consulta, o Postgres recusaria `id = 'quadribol'` com `invalid
 * input syntax for type uuid` — e o 404 sairia como 500.
 */
test('id malformado é 404, não erro do servidor', async ({ page, usuario }) => {
  await entrar(page, usuario)

  const resposta = await page.goto('/resultado/quadribol')

  expect(resposta?.status()).toBe(404)
})

test('o permalink exige sessão', async ({ page }) => {
  const rota = '/resultado/00000000-0000-4000-8000-000000000000'
  await page.goto(rota)

  await expect(page).toHaveURL(`/cadastro?proximo=${encodeURIComponent(rota)}`)
})

/**
 * Quem perde a sessão olhando o próprio resultado e tenta avaliá-lo volta ao mesmo
 * resultado depois de entrar (critério 13 da #64), e não à página inicial, que aqui seria
 * outro resultado: o mais recente.
 */
test('avaliar sem sessão e entrar devolve ao mesmo resultado', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await responderOQuiz(page, 0)
  const antiga = await ultimaSubmissaoId(usuario)
  await responderOQuiz(page, 1)

  const rota = `/resultado/${antiga}`
  await page.goto(rota)
  await page.context().clearCookies()

  await page.getByRole('button', { name: /Faz sentido/ }).click()

  await expect(page).toHaveURL(`/entrar?proximo=${encodeURIComponent(rota)}`)
  await preencherEntrada(page, usuario)

  await expect(page).toHaveURL(rota)
  await expect(page.getByText(AVISO_DE_ANTIGO)).toBeVisible()
})
