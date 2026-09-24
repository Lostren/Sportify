import type { Page } from '@playwright/test'

import { entrar, expect, responderOQuiz, test } from './apoio/fixtures'
import {
  esporteAtivo,
  patchDoPerfil,
  primeiroLugarDaUltimaSubmissao,
  slugsDoBanco,
} from './apoio/supabase'

/**
 * O esporte ativo da conta (issue #64, critérios 21 a 23; #71, critério 9).
 *
 * A regra é medida no banco, pelo mesmo caminho que o app usa: a sessão da própria pessoa,
 * com as mesmas políticas e o mesmo grant de coluna. Nos testes de regra, a troca explícita é
 * um PATCH cru no PostgREST, como a action da home faz por baixo; nos da home, a troca é pela
 * tela, e o banco confere que ela gravou.
 */

/** O bloco do esporte ativo da home, no topo sobre a foto. */
function blocoDoEsporte(page: Page) {
  return page.getByRole('region', { name: 'Seu esporte' })
}

/**
 * Abre a home e espera ela hidratar: a home anota a visita num cookie depois disso, e um
 * clique antes cairia no HTML do servidor e se perderia.
 */
async function abrirAHome(page: Page): Promise<void> {
  await page.context().clearCookies({ name: 'sportify-home-visto' })
  await page.goto('/inicio')
  await expect
    .poll(async () =>
      (await page.context().cookies()).some(({ name }) => name === 'sportify-home-visto'),
    )
    .toBe(true)
}

test('sem resultado nem escolha, a conta não tem esporte ativo', async ({ usuario }) => {
  expect(await esporteAtivo(usuario)).toBeNull()
})

/** Critério 21: sem escolha gravada, o esporte ativo é o 1º lugar do resultado mais recente. */
test('com um resultado, o esporte ativo é o 1º lugar dele', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  expect(await esporteAtivo(usuario)).toBe(await primeiroLugarDaUltimaSubmissao(usuario))
})

/**
 * Critério 22: um resultado novo devolve o esporte ativo ao 1º lugar dele, mesmo depois de a
 * pessoa ter escolhido outro. As duas tentativas têm as mesmas respostas, então o 1º lugar
 * é conhecido antes do segundo envio, e a escolha é um esporte diferente dele — sem isso, o
 * teste passaria com um trigger que não fizesse nada.
 */
test('um resultado novo devolve o esporte ativo ao 1º lugar, mesmo com outro escolhido', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page, 0)

  const primeiro = await primeiroLugarDaUltimaSubmissao(usuario)
  const outro = (await slugsDoBanco()).find((slug) => slug !== primeiro)!

  expect((await patchDoPerfil(usuario, { active_sport_slug: outro })).status).toBe(204)
  expect(await esporteAtivo(usuario)).toBe(outro)

  await responderOQuiz(page, 0)

  expect(await primeiroLugarDaUltimaSubmissao(usuario)).toBe(primeiro)
  expect(await esporteAtivo(usuario)).toBe(primeiro)
})

/**
 * D15 do plano de UX: filtrar a comunidade por um esporte é olhar, não escolher. O filtro é
 * só leitura hoje, e este teste é o que impede alguém de "aproveitar" o filtro para gravar
 * o esporte ativo.
 */
test('filtrar a comunidade por esporte não muda o esporte ativo', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)

  const ativo = await esporteAtivo(usuario)
  const outro = (await slugsDoBanco()).find((slug) => slug !== ativo)!

  await page.goto(`/comunidade?esporte=${outro}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  expect(await esporteAtivo(usuario)).toBe(ativo)
})

/** Critério 23: qualquer esporte do catálogo pode ser gravado; um de fora é recusado. */
test('qualquer esporte do catálogo pode ser o ativo, e um de fora é recusado', async ({
  usuario,
}) => {
  const catalogo = await slugsDoBanco()

  for (const slug of catalogo) {
    const resposta = await patchDoPerfil(usuario, { active_sport_slug: slug })
    expect(resposta.status, `${slug} deveria ser aceito`).toBe(204)
    expect(await esporteAtivo(usuario)).toBe(slug)
  }

  const ultimo = catalogo.at(-1)

  // 409 com 23503: quem recusa é a chave estrangeira para `sports`, e não uma checagem que
  // alguém pudesse esquecer de repetir em outra action.
  const recusado = await patchDoPerfil(usuario, { active_sport_slug: 'quadribol' })
  expect(recusado.status).toBe(409)
  expect(recusado.texto).toContain('23503')

  expect(await esporteAtivo(usuario)).toBe(ultimo)
})

/**
 * #71, critério 9: escolher na lista "Trocar esporte" grava o esporte ativo na conta, troca o
 * bloco do esporte e o leitor de tela ouve o novo. Pelo teclado, que é o caminho que o toque
 * também usa por baixo (o item do centro é o que o Enter escolhe).
 */
test('trocar o esporte pela home grava o ativo na conta e o mantém na próxima visita', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page)
  const primeiro = await primeiroLugarDaUltimaSubmissao(usuario)

  await abrirAHome(page)
  const antes = await blocoDoEsporte(page).getByRole('heading', { level: 2 }).textContent()

  await page.getByRole('button', { name: 'Trocar esporte' }).click()
  const lista = page.getByRole('dialog', { name: 'Trocar esporte' })
  await expect(lista).toBeVisible()
  await expect(lista.getByRole('button', { name: /^1º no seu resultado/ })).toBeFocused()

  await page.keyboard.press('ArrowDown')
  const segundo = lista.getByRole('button', {
    name: /^2º no seu resultado, (.+?), \d+%\. Escolher$/,
  })
  await expect(segundo).toBeFocused()
  const nomeDoSegundo = /^2º no seu resultado, (.+?), /.exec(
    (await segundo.getAttribute('aria-label')) ?? '',
  )?.[1]
  await page.keyboard.press('Enter')

  await expect(lista).toBeHidden()
  await expect(blocoDoEsporte(page).getByRole('heading', { level: 2 })).toHaveText(nomeDoSegundo!)
  await expect(blocoDoEsporte(page).getByText('2º no seu resultado')).toBeVisible()
  await expect(
    page.getByText(`Esporte ativo: ${nomeDoSegundo}, 2º no seu resultado.`),
  ).toBeAttached()
  await expect(page.getByText(`Você está explorando ${nomeDoSegundo}.`)).toBeVisible()
  // A lista fechou pelo histórico, como o voltar: o foco volta a quem a abriu.
  await expect(page.getByRole('button', { name: 'Trocar esporte' })).toBeFocused()

  const ativo = await esporteAtivo(usuario)
  expect(ativo).not.toBe(primeiro)
  expect(ativo).not.toBeNull()

  await page.reload()
  await expect(blocoDoEsporte(page).getByRole('heading', { level: 2 })).toHaveText(nomeDoSegundo!)
  expect(antes).not.toBe(nomeDoSegundo)
})

/** #71, critério 15: a troca que não grava deixa o esporte anterior ativo, na tela e na conta. */
test('se a troca não salvar, o esporte anterior continua ativo', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await responderOQuiz(page)
  const primeiro = await primeiroLugarDaUltimaSubmissao(usuario)

  await abrirAHome(page)
  const titulo = blocoDoEsporte(page).getByRole('heading', { level: 2 })
  const antes = await titulo.textContent()

  // A Server Action é um POST na própria URL da tela, com o cabeçalho `next-action`. Derrubá-lo
  // é a falha de rede que a pessoa teria no meio da troca.
  await page.route('**/inicio', (rota) =>
    rota.request().method() === 'POST' && rota.request().headers()['next-action']
      ? rota.abort()
      : rota.fallback(),
  )

  await page.getByRole('button', { name: 'Trocar esporte' }).click()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')

  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Não conseguimos trocar agora. Tente de novo.',
  )
  await expect(titulo).toHaveText(antes!)
  expect(await esporteAtivo(usuario)).toBe(primeiro)
})

/** #71, critério 11 e D16: refazer o quiz devolve a home ao novo 1º lugar, e a linha diz isso. */
test('depois de refazer o quiz, a home volta ao 1º lugar e diz que o resultado é novo', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await responderOQuiz(page, 0)
  const primeiro = await primeiroLugarDaUltimaSubmissao(usuario)
  const outro = (await slugsDoBanco()).find((slug) => slug !== primeiro)!
  await patchDoPerfil(usuario, { active_sport_slug: outro })

  await abrirAHome(page)
  await expect(page.getByText(/^Você está explorando /)).toBeVisible()

  await responderOQuiz(page, 0)
  await abrirAHome(page)

  const nome = await blocoDoEsporte(page).getByRole('heading', { level: 2 }).textContent()
  await expect(
    page.getByText(`Seu esporte agora é ${nome}, o 1º do seu novo resultado.`),
  ).toBeVisible()
  expect(await esporteAtivo(usuario)).toBe(primeiro)
})
