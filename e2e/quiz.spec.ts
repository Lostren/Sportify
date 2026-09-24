import type { Page } from '@playwright/test'

import {
  botaoContinuar,
  entrar,
  expect,
  marcarRespostas,
  preencherEntrada,
  progressoDoQuiz,
  respondidaNaTela,
  respostasGuardadas,
  responderOQuiz,
  test,
} from './apoio/fixtures'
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

  // Os três primeiros, como cards sobrepostos, com o 1º no centro (critério 21 da #71).
  const cards = page.getByRole('list', { name: 'Seus três esportes' }).getByRole('button')
  await expect(cards).toHaveCount(3)
  await expect(cards.first()).toHaveAttribute('aria-current', 'true')

  // A porcentagem é a distância real, e nenhum esporte chega a 100% — se um dia
  // chegar, ou o cálculo mudou ou a tela virou enfeite. Ela está no nome de cada card,
  // que é o que o leitor de tela lê: "1º lugar, Surf, 72%".
  const rotulos = await cards.evaluateAll((botoes) =>
    botoes.map((botao) => botao.getAttribute('aria-label') ?? ''),
  )
  const numeros = rotulos.map((rotulo) => Number(/, (\d+)%/.exec(rotulo)?.[1]))
  expect(numeros).toHaveLength(3)

  for (const numero of numeros) {
    expect(numero).toBeGreaterThan(0)
    expect(numero).toBeLessThan(100)
  }

  // O pódio vem ordenado; um resultado fora de ordem seria pior que nenhum.
  expect(numeros).toEqual([...numeros].sort((a, b) => b - a))

  // A única saída é "Continuar", para a home (critério 24).
  await expect(page.getByRole('link', { name: 'Continuar' })).toHaveAttribute('href', '/inicio')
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

/** Marca a opção `opcao` da pergunta visível e avança. */
async function responderEAvancar(page: Page, opcao: number): Promise<void> {
  await page.locator('fieldset[data-passo]:not([hidden])').getByRole('radio').nth(opcao).check()
  await botaoContinuar(page).click()
}

/**
 * As respostas em andamento vivem no navegador e sobrevivem a recarregar e a reabrir o quiz
 * (critérios 16 e 17 da #64). A segunda opção, e não a primeira, para que uma resposta
 * guardada não se confunda com um rádio marcado por padrão.
 */
test('cada resposta fica guardada, e o quiz retoma de onde parou', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/quiz')

  await page.locator('fieldset[data-passo]:not([hidden])').getByRole('radio').nth(1).check()

  // Guardada no momento em que foi dada, antes de avançar.
  await expect.poll(async () => Object.values((await respostasGuardadas(page)) ?? {})).toEqual([1])

  await botaoContinuar(page).click()
  await responderEAvancar(page, 1)
  await responderEAvancar(page, 1)

  await page.reload()

  await expect(progressoDoQuiz(page)).toHaveAttribute('aria-valuetext', 'Pergunta 4 de 10')
  await expect(botaoContinuar(page)).toBeDisabled()
  await expect(
    page.getByText('Suas respostas estão guardadas neste aparelho. Você parou na pergunta 4.'),
  ).toBeVisible()

  for (const pergunta of [3, 2, 1]) {
    await page.getByRole('button', { name: 'Voltar' }).click()
    await expect(progressoDoQuiz(page)).toHaveAttribute(
      'aria-valuetext',
      `Pergunta ${pergunta} de 10`,
    )
    await expect(respondidaNaTela(page)).toHaveCount(1)
    await expect(
      page.locator('fieldset[data-passo]:not([hidden])').getByRole('radio').nth(1),
    ).toBeChecked()
  }

  // Reabrir o quiz numa aba nova do mesmo navegador também retoma.
  const outra = await page.context().newPage()
  await outra.goto('/quiz')
  await expect(progressoDoQuiz(outra)).toHaveAttribute('aria-valuetext', 'Pergunta 4 de 10')
})

/**
 * "Recomeçar do zero" esquece as respostas no navegador também: se só limpasse a tela, a
 * próxima visita retomaria justamente o que a pessoa pediu para esquecer.
 */
test('recomeçar do zero apaga as respostas guardadas e volta à primeira pergunta', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/quiz')

  await responderEAvancar(page, 1)
  await responderEAvancar(page, 1)
  await page.reload()

  await expect(progressoDoQuiz(page)).toHaveAttribute('aria-valuetext', 'Pergunta 3 de 10')
  await page.getByRole('button', { name: 'Recomeçar do zero' }).click()

  await expect(progressoDoQuiz(page)).toHaveAttribute('aria-valuetext', 'Pergunta 1 de 10')
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Recomeçar do zero' })).toHaveCount(0)
  await expect.poll(() => respostasGuardadas(page)).toBeNull()

  await page.reload()
  await expect(progressoDoQuiz(page)).toHaveAttribute('aria-valuetext', 'Pergunta 1 de 10')
})

/** Critério 18 da #64: enviado o quiz, o próximo começa em branco. */
test('depois do envio, as respostas guardadas somem e o próximo quiz começa em branco', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)

  // `responderOQuiz` já espera o navegador ficar sem respostas guardadas.
  await responderOQuiz(page, 1)

  await page.goto('/quiz')
  await expect(progressoDoQuiz(page)).toHaveAttribute('aria-valuetext', 'Pergunta 1 de 10')
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)

  // Quem já tem resultado está refazendo, e o aviso diz que nada se perde (D28). Some na
  // primeira resposta.
  const refazendo = page.getByText('Refazer não apaga seus resultados anteriores.')
  await expect(refazendo).toBeVisible()
  await page.locator('fieldset[data-passo]:not([hidden])').getByRole('radio').first().check()
  await expect(refazendo).toHaveCount(0)
})

/**
 * A sessão cai com as dez respostas marcadas (critérios 19 e 20 da #64). A mensagem diz que
 * as respostas estão guardadas, oferece o link para entrar, e depois de entrar a pessoa volta
 * ao quiz pronta para enviar — sem responder de novo.
 */
test('sessão caída no envio: as respostas ficam, e dá para entrar e enviar', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/quiz')
  await marcarRespostas(page, 1)

  await page.context().clearCookies()
  await page.getByRole('button', { name: 'Ver meu resultado' }).click()

  const aviso = page.locator('form').getByRole('alert')
  await expect(aviso).toContainText('suas respostas estão guardadas')
  expect(await contarSubmissoes(usuario)).toBe(0)

  // Enquanto o aviso está na tela, a ação é "Entrar": enviar de novo só repetiria o aviso.
  await expect(page.getByRole('button', { name: 'Ver meu resultado' })).toBeDisabled()

  await aviso.getByRole('link', { name: 'Entrar' }).click()
  await expect(page).toHaveURL('/entrar?proximo=%2Fquiz')
  await preencherEntrada(page, usuario)

  await expect(page).toHaveURL(/\/quiz$/)
  await expect(progressoDoQuiz(page)).toHaveAttribute('aria-valuetext', 'Pergunta 10 de 10')

  await page.getByRole('button', { name: 'Ver meu resultado' }).click()
  await page.waitForURL('**/resultado')

  expect(await contarSubmissoes(usuario)).toBe(1)
  await expect.poll(() => respostasGuardadas(page)).toBeNull()
})

/**
 * O envio sem internet não derruba a tela (D30): a mensagem diz que as respostas estão
 * guardadas, as dez continuam marcadas, e o mesmo botão tenta de novo quando a rede volta.
 */
test('sem conexão no envio: as respostas ficam, e dá para tentar de novo', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/quiz')
  await marcarRespostas(page, 1)

  await page.context().setOffline(true)
  await page.getByRole('button', { name: 'Ver meu resultado' }).click()

  const aviso = page.locator('form').getByRole('alert')
  await expect(aviso).toContainText('Sem conexão. Suas respostas estão guardadas')
  await expect(respondidaNaTela(page)).toHaveCount(1)
  expect(await contarSubmissoes(usuario)).toBe(0)

  await page.context().setOffline(false)
  await page.getByRole('button', { name: 'Ver meu resultado' }).click()
  await page.waitForURL('**/resultado')

  expect(await contarSubmissoes(usuario)).toBe(1)
})
