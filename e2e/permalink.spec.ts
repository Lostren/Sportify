import { entrar, expect, preencherEntrada, responderOQuiz, test } from './apoio/fixtures'
import {
  apagarUsuario,
  criarUsuarioConfirmado,
  primeiraCidade,
  ultimaSubmissaoId,
} from './apoio/supabase'

/**
 * `/resultado/[id]` — o permalink de uma tentativa.
 *
 * Metade destes testes é sobre o que a rota **recusa**. Uma URL que carrega o id de uma
 * linha do banco é exatamente o lugar onde autorização quebrada não aparece: a página
 * renderiza bonito, e só quem trocar o uuid descobre que ela mostra o resultado dos
 * outros.
 */

test('a tentativa atual abre pelo permalink, sem aviso de antiga', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const id = await ultimaSubmissaoId(usuario)
  const resposta = await page.goto(`/resultado/${id}`)

  expect(resposta?.status()).toBe(200)
  await expect(page.getByText('Seu resultado', { exact: true })).toBeVisible()
  await expect(page.getByText('não é a sua tentativa mais recente')).toHaveCount(0)
})

test('uma tentativa antiga se anuncia como antiga e leva à atual', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await responderOQuiz(page, 0)
  const antiga = await ultimaSubmissaoId(usuario)

  await responderOQuiz(page, 1)

  await page.goto(`/resultado/${antiga}`)

  await expect(page.getByText('não é a sua tentativa mais recente')).toBeVisible()

  await page.getByRole('link', { name: 'Ver o resultado atual' }).click()
  await expect(page).toHaveURL(/\/resultado$/)
})

/**
 * O caso que justifica a rota inteira: antes disso o histórico mostrava o pódio de cada
 * tentativa e só a mais recente abria.
 */
test('o histórico abre qualquer tentativa, não só a última', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await responderOQuiz(page, 0)
  const antiga = await ultimaSubmissaoId(usuario)

  await responderOQuiz(page, 1)

  await page.goto('/perfil')

  await expect(page.getByRole('link', { name: 'Ver o resultado completo' })).toHaveCount(1)

  await page.getByRole('link', { name: 'Ver esta tentativa' }).click()
  await expect(page).toHaveURL(`/resultado/${antiga}`)
})

test('avaliar pelo permalink grava, e o histórico mostra', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const id = await ultimaSubmissaoId(usuario)
  await page.goto(`/resultado/${id}`)

  await page.getByRole('button', { name: 'Mais ou menos' }).click()
  await expect(page.getByText('Anotado')).toBeVisible()

  await page.goto('/perfil')
  await expect(page.getByText('Mais ou menos')).toBeVisible()
})

/**
 * O negativo que mais importa. A RLS já torna a linha invisível; o 404 é o que impede
 * a rota de virar oráculo de "essa submissão existe" para quem tiver uma lista de uuids.
 */
test('a tentativa de outra pessoa é 404', async ({ page, browser, usuario }) => {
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
  await expect(page.getByText('Bruno')).toHaveCount(0)

  await apagarUsuario(bruno.id)
})

test('id inexistente é 404', async ({ page, usuario }) => {
  await entrar(page, usuario)

  const resposta = await page.goto('/resultado/00000000-0000-4000-8000-000000000000')

  expect(resposta?.status()).toBe(404)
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
 * outra tentativa: a mais recente.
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
  await expect(page.getByText('não é a sua tentativa mais recente')).toBeVisible()
})
