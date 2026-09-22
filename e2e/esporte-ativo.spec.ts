import { entrar, expect, responderOQuiz, test } from './apoio/fixtures'
import {
  esporteAtivo,
  patchDoPerfil,
  primeiroLugarDaUltimaSubmissao,
  slugsDoBanco,
} from './apoio/supabase'

/**
 * O esporte ativo da conta (issue #64, critérios 21 a 23).
 *
 * Ainda não há tela que o mostre nem que o troque — o controle vem com a home. Por isso o
 * que se mede aqui é o banco, pelo mesmo caminho que o app vai usar: a sessão da própria
 * pessoa, com as mesmas políticas e o mesmo grant de coluna. A troca explícita é um PATCH
 * cru no PostgREST, como o controle da home vai fazer por baixo.
 */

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
