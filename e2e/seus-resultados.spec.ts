import { entrar, expect, responderOQuiz, test } from './apoio/fixtures'
import { patchDoPerfil, primeiroLugarDaUltimaSubmissao, ultimaSubmissaoId } from './apoio/supabase'

/**
 * `/resultados` — Seus resultados (#71, W2-N03, critérios 30 a 32).
 *
 * A falha de leitura não tem caso aqui: a consulta acontece no servidor, e o Playwright só
 * intercepta o que sai do navegador.
 */

/** "Resultado de 3 de setembro", com ou sem o ano: o dia de hoje decide qual. */
const NOME_DO_CARD =
  /^Resultado de \d{1,2} de [a-zç]+( de \d{4})?, mais recente\. 1º lugar: .+, \d+%$/

test('sem resultado, convida para o quiz — e não mostra lista vazia', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/resultados')

  await expect(page.getByRole('heading', { name: 'Seus resultados', level: 1 })).toBeVisible()
  await expect(
    page.getByText('Você ainda não respondeu o quiz. São dez perguntas e três minutos.'),
  ).toBeVisible()
  await expect(page.getByRole('list')).toHaveCount(0)

  await page.getByRole('link', { name: 'Fazer o quiz' }).click()
  await expect(page).toHaveURL(/\/quiz$/)
})

/**
 * Critério 31: com um resultado só, a tela é um convite com curiosidade, e não um vazio. A
 * linha "Cada vez que você refaz…" só faz sentido com mais de um.
 */
test('com um resultado, mostra o item e o convite a refazer daqui a um tempo', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page)
  const id = await ultimaSubmissaoId(usuario)

  await page.goto('/resultados')

  const lista = page.getByRole('list', { name: 'Resultados, do mais recente para o mais antigo' })
  await expect(lista.getByRole('listitem')).toHaveCount(1)
  await expect(lista.getByText('Mais recente')).toBeVisible()

  await expect(page.getByText('Seu gosto por esporte muda com o tempo.')).toBeVisible()
  await expect(page.getByText('Cada vez que você refaz o quiz')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Refazer o quiz' })).toHaveAttribute('href', '/quiz')

  // O card inteiro é um link só, com a data e o 1º lugar no nome, e abre aquele resultado
  // dizendo de onde a pessoa veio.
  const card = lista.getByRole('link')
  await expect(card).toHaveCount(1)
  await expect(card).toHaveAccessibleName(NOME_DO_CARD)

  await card.click()
  await expect(page).toHaveURL(`/resultado/${id}?de=resultados`)
})

test('com vários, lista do mais recente para o mais antigo', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page, 0)
  const antigo = await ultimaSubmissaoId(usuario)
  await responderOQuiz(page, 1)
  const recente = await ultimaSubmissaoId(usuario)

  await page.goto('/resultados')

  await expect(
    page.getByText('Cada vez que você refaz o quiz, um resultado novo entra aqui. Nenhum some.'),
  ).toBeVisible()

  const cards = page
    .getByRole('list', { name: 'Resultados, do mais recente para o mais antigo' })
    .getByRole('link')
  await expect(cards).toHaveCount(2)
  await expect(cards.nth(0)).toHaveAttribute('href', `/resultado/${recente}?de=resultados`)
  await expect(cards.nth(0)).toHaveAccessibleName(NOME_DO_CARD)
  await expect(cards.nth(1)).toHaveAttribute('href', `/resultado/${antigo}?de=resultados`)
  // Só o primeiro é o mais recente.
  await expect(page.getByText('Mais recente')).toHaveCount(1)

  // Sem a curiosidade de quem tem um só, e com a lista inteira abaixo do limite.
  await expect(page.getByText('Seu gosto por esporte muda com o tempo.')).toHaveCount(0)
  await expect(page.getByText('Mostrando os 20 mais recentes.')).toHaveCount(0)
})

/**
 * D16: quando o esporte da home não é o 1º lugar do resultado mais recente, refazer o quiz o
 * troca — e a tela avisa antes, junto do botão.
 */
test('com o esporte ativo trocado, avisa o que refazer muda', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  await page.goto('/resultados')
  await expect(page.getByText('Ao refazer, o esporte da sua home')).toHaveCount(0)

  const primeiro = await primeiroLugarDaUltimaSubmissao(usuario)
  const [outro, nome] = primeiro === 'yoga' ? ['surf', 'Surf'] : ['yoga', 'Yoga']
  expect((await patchDoPerfil(usuario, { active_sport_slug: outro })).status).toBe(204)

  await page.reload()
  await expect(
    page.getByText(
      `Ao refazer, o esporte da sua home volta a ser o novo 1º lugar. Hoje ele é ${nome}.`,
    ),
  ).toBeVisible()
})

/** Critério 32: um resultado é sempre "resultado" — nunca "tentativa" nem "histórico". */
test('a tela não chama resultado de tentativa nem de histórico', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)
  await page.goto('/resultados')

  await expect(page.getByRole('heading', { name: 'Seus resultados', level: 1 })).toBeVisible()
  await expect(page.getByText(/tentativa|histórico/i)).toHaveCount(0)
})
