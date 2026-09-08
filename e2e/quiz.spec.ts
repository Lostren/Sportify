import { entrar, expect, responderOQuiz, test } from './apoio/fixtures'
import { contarSubmissoes } from './apoio/supabase'

/**
 * O caminho crítico do produto, de ponta a ponta: entrar, responder, ver o resultado,
 * avaliá-lo e reencontrá-lo no histórico.
 *
 * As asserções são sobre a ligação — tela, Server Action, banco, e de volta —, não
 * sobre qual esporte ganhou. A correção do algoritmo é assunto das 59.049 combinações
 * de `match.test.ts`, que rodam em milissegundos e não precisam de navegador.
 */
test('responder o quiz grava a submissão e leva ao resultado', async ({ page, usuario }) => {
  await entrar(page, usuario)

  expect(await contarSubmissoes(usuario)).toBe(0)

  await responderOQuiz(page)

  // A linha existe no banco: a Server Action gravou, não só navegou.
  expect(await contarSubmissoes(usuario)).toBe(1)

  const destaques = page.locator('article')
  await expect(destaques).toHaveCount(3)

  // A porcentagem é a distância real, e nenhum esporte chega a 100% — se um dia
  // chegar, ou o cálculo mudou ou a tela virou enfeite.
  const porcentagens = await destaques.locator('span.text-accent').allTextContents()
  expect(porcentagens).toHaveLength(3)

  const numeros = porcentagens.map((texto) => Number(texto.replace('%', '')))
  for (const numero of numeros) {
    expect(numero).toBeGreaterThan(0)
    expect(numero).toBeLessThan(100)
  }

  // O pódio vem ordenado; um resultado fora de ordem seria pior que nenhum.
  expect(numeros).toEqual([...numeros].sort((a, b) => b - a))

  // Nenhum link do pódio cai em 404 — as páginas de esporte saem do build como SSG.
  const primeiro = destaques.first().getByRole('link').first()
  const href = await primeiro.getAttribute('href')
  expect(href).toMatch(/^\/esporte\//)

  const resposta = await page.request.get(href!)
  expect(resposta.status()).toBe(200)
})

test('a avaliação é gravada e reaparece no histórico', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  await page.getByRole('button', { name: 'Mais ou menos' }).click()

  await expect(page.getByText('Anotado.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mais ou menos' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.goto('/perfil')
  await expect(page.getByText('Mais ou menos')).toBeVisible()
})

/**
 * `quiz_submissions` é histórico imutável: refazer cria linha nova. A garantia mora na
 * RLS e num trigger (migration 003), e o que este teste cobre é o outro lado — que a
 * tela realmente oferece refazer e que a tentativa antiga continua visível, com a
 * avaliação que já tinha.
 */
test('refazer o quiz não apaga a tentativa anterior', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await responderOQuiz(page, 0)
  await page.getByRole('button', { name: 'Faz sentido' }).click()
  await expect(page.getByText('Anotado.')).toBeVisible()

  await responderOQuiz(page, 1)

  expect(await contarSubmissoes(usuario)).toBe(2)

  await page.goto('/perfil')

  const tentativas = page.getByRole('listitem').filter({ has: page.getByRole('list') })
  await expect(tentativas).toHaveCount(2)

  // Só a mais recente aponta para /resultado: não existe permalink por submissão, e um
  // link que abrisse o resultado errado seria pior que link nenhum.
  await expect(page.getByRole('link', { name: 'Ver o resultado completo' })).toHaveCount(1)
  await expect(page.getByText('resultado atual')).toHaveCount(1)

  // A avaliação da primeira tentativa sobreviveu ao segundo envio.
  await expect(page.getByText('Fez sentido')).toBeVisible()
})

test('quem nunca respondeu recebe convite, não lista vazia', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await page.goto('/perfil')

  await expect(page.getByText('Você ainda não respondeu o quiz.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Fazer o quiz' })).toBeVisible()

  // Sem submissão, /resultado não é erro nem tela vazia: manda responder.
  await page.goto('/resultado')
  await expect(page).toHaveURL(/\/quiz$/)
})
