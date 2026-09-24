import type { Page } from '@playwright/test'

import { entrar, expect, responderOQuiz, test } from './apoio/fixtures'
import {
  primeiroLugarDaUltimaSubmissao,
  ultimaSubmissaoId,
  type UsuarioDeTeste,
} from './apoio/supabase'

/**
 * A home (#71, critérios 6 a 20). A troca de esporte ativo, que também é da home, está em
 * `esporte-ativo.spec.ts`, junto das outras regras dele.
 *
 * O que não se mede aqui, e por quê: a contagem de grupos e o resultado que falham ao carregar
 * (critério 15) são leituras do servidor, que o navegador não intercepta. As regras deles — o
 * atalho sem número, o aviso no lugar dos blocos — estão nos componentes e na divisão de
 * `queries.ts`, e a falha da troca, que passa pelo navegador, está em `esporte-ativo.spec.ts`.
 */

async function abrirAHome(page: Page, usuario: UsuarioDeTeste): Promise<void> {
  await entrar(page, usuario)
  await responderOQuiz(page)
  await page.goto('/inicio')
  await esperarAHomeHidratar(page)
}

/**
 * A home anota a visita num cookie depois de hidratar (`<MarcarVisita>`). Esperar por ele é
 * saber que os botões já respondem ao toque — um clique antes disso cai no HTML do servidor e
 * se perde — e que a próxima visita vai contar como volta.
 */
async function esperarAHomeHidratar(page: Page): Promise<void> {
  await expect
    .poll(async () =>
      (await page.context().cookies()).some(({ name }) => name === 'sportify-home-visto'),
    )
    .toBe(true)
}

function blocoDoEsporte(page: Page) {
  return page.getByRole('region', { name: 'Seu esporte' })
}

async function nomeDoEsporteAtivo(page: Page): Promise<string> {
  return (await blocoDoEsporte(page).getByRole('heading', { level: 2 }).textContent()) ?? ''
}

/** Critério 7: os seis blocos, sempre nesta ordem. */
test('a home tem a moldura, a saudação e os blocos na ordem do design', async ({
  page,
  usuario,
}) => {
  await abrirAHome(page, usuario)

  await expect(page.getByRole('link', { name: /^Sportify/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Perfil' })).toHaveAttribute('href', '/perfil')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Olá, ${usuario.nome}.`)

  const nome = await nomeDoEsporteAtivo(page)
  const titulos = await page.getByRole('heading', { level: 2 }).allTextContents()
  expect(titulos.slice(0, 3)).toEqual([nome, 'Onde praticar', 'Comunidade'])
  expect(titulos[3]).toMatch(/^Resultado de \d{1,2} de \p{L}+$/u)
  expect(titulos[4]).toBe('Outros esportes')
})

/** Critérios 8 e 11: o esporte ativo com a porcentagem e a linha da primeira visita e da volta. */
test('o bloco do esporte mostra o 1º lugar, e a saudação distingue a primeira visita da volta', async ({
  page,
  usuario,
}) => {
  await abrirAHome(page, usuario)

  const nome = await nomeDoEsporteAtivo(page)
  await expect(blocoDoEsporte(page).getByText(/^\d+%$/)).toBeVisible()
  await expect(blocoDoEsporte(page).getByRole('button', { name: 'Trocar esporte' })).toBeVisible()
  // O 1º lugar não diz a posição: ela só aparece quando o ativo é escolha da pessoa.
  await expect(blocoDoEsporte(page).getByText(/º no seu resultado$/)).toHaveCount(0)
  await expect(
    page.getByText(`Seu esporte, pelo quiz, é ${nome}. Veja por onde começar.`),
  ).toBeVisible()

  await page.reload()
  await expect(page.getByText(`Seu esporte continua sendo ${nome}.`)).toBeVisible()
})

/** Critério 9: o top 3 primeiro, o ativo marcado, e Esc fecha sem trocar. */
test('a lista "Trocar esporte" começa pelo ativo, anda pelo teclado e fecha com Esc', async ({
  page,
  usuario,
}) => {
  await abrirAHome(page, usuario)
  const nome = await nomeDoEsporteAtivo(page)

  await page.getByRole('button', { name: 'Trocar esporte' }).click()
  const lista = page.getByRole('dialog', { name: 'Trocar esporte' })

  await expect(lista.getByText('Seu top 3')).toBeVisible()
  const ativo = lista.getByRole('button', { name: new RegExp(`^1º no seu resultado, ${nome}, `) })
  await expect(ativo).toBeFocused()
  await expect(ativo).toHaveAttribute('aria-current', 'true')

  for (let passo = 0; passo < 3; passo += 1) await page.keyboard.press('ArrowDown')
  await expect(lista.getByRole('button', { name: /^4º no seu resultado/ })).toBeFocused()
  await expect(lista.getByText('Os outros, na ordem do seu resultado')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(lista).toBeHidden()
  expect(await nomeDoEsporteAtivo(page)).toBe(nome)
})

/** Critérios 12 a 14: os destinos dos atalhos, todos do esporte ativo. */
test('os atalhos levam aos lugares do esporte ativo e o pódio reabre o resultado', async ({
  page,
  usuario,
}) => {
  await abrirAHome(page, usuario)
  const slug = await primeiroLugarDaUltimaSubmissao(usuario)
  const id = await ultimaSubmissaoId(usuario)

  const praticar = page.getByRole('region', { name: 'Onde praticar' })
  await expect(praticar.getByRole('link', { name: /^Ver todos/ })).toHaveAttribute(
    'href',
    `/locais/${slug}`,
  )
  // A home não pede localização ao abrir: o pedido é o toque no quadro.
  await expect(praticar.getByRole('button', { name: /mais perto de você$/ })).toBeVisible()

  await expect(page.getByRole('link', { name: /^Conhecer / })).toHaveAttribute(
    'href',
    `/esportes?aberto=${slug}`,
  )

  const comunidade = page.getByRole('region', { name: 'Comunidade' })
  for (const link of await comunidade.getByRole('link').all()) {
    await expect(link).toHaveAttribute('href', `/comunidade?esporte=${slug}`)
  }

  const podio = page.getByRole('list', { name: 'Pódio do resultado' }).getByRole('link')
  await expect(podio).toHaveCount(3)
  await expect(podio.first()).toHaveAttribute('href', `/resultado/${id}?de=inicio&esporte=${slug}`)
  await expect(page.getByRole('link', { name: 'Seus resultados' })).toHaveAttribute(
    'href',
    '/resultados',
  )
  await expect(page.getByRole('link', { name: 'Refazer o quiz' })).toHaveAttribute('href', '/quiz')
  await expect(page.getByRole('link', { name: /^Ver os \d+ esportes$/ })).toHaveAttribute(
    'href',
    '/esportes',
  )
})

/** Critérios 16 a 20: o atalho do Buddy Ticket, a folha e todos os jeitos de fechá-la. */
test.describe('Buddy Ticket', () => {
  function atalho(page: Page) {
    return page.getByRole('button', { name: /^Buddy Ticket/ })
  }

  function folha(page: Page) {
    return page.getByRole('dialog', { name: /^Primeira aula de .+ grátis para vocês dois$/ })
  }

  test('o atalho abre a folha com os passos, o local e o convite pelo WhatsApp', async ({
    page,
    usuario,
  }) => {
    await abrirAHome(page, usuario)
    const nome = await nomeDoEsporteAtivo(page)

    await expect(atalho(page)).toContainText('Você + 1')
    await expect(atalho(page)).toContainText('1ª aula grátis')
    await atalho(page).click()

    const dialogo = folha(page)
    await expect(dialogo).toBeVisible()
    await expect(dialogo.getByRole('heading', { level: 2 })).toContainText(
      `Primeira aula de ${nome}`,
    )
    await expect(dialogo.getByText('Ir sozinho é o que mais trava.')).toBeVisible()
    for (const passo of ['Chame alguém', 'Marquem com o local', 'Vão juntos']) {
      await expect(dialogo.getByRole('list', { name: 'Como funciona' })).toContainText(passo)
    }
    await expect(
      dialogo.getByText('Quem você chamar não precisa ter conta no Sportify.'),
    ).toBeVisible()

    const chamar = dialogo.getByRole('link', { name: /^Chamar dupla/ })
    await expect(chamar).toHaveAttribute('target', '_blank')
    const href = (await chamar.getAttribute('href')) ?? ''
    expect(href.startsWith('https://wa.me/?text=')).toBe(true)
    expect(decodeURIComponent(href)).toContain(
      `Bora fazer uma aula experimental de ${nome} comigo?`,
    )
    expect(decodeURIComponent(href)).toContain('http://127.0.0.1:3000/dupla?t=')
  })

  test('fecha com Esc, com o ✕ e tocando fora, e o foco volta ao atalho', async ({
    page,
    usuario,
  }) => {
    await abrirAHome(page, usuario)

    await atalho(page).click()
    await expect(folha(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(folha(page)).toBeHidden()
    await expect(atalho(page)).toBeFocused()

    await atalho(page).click()
    await folha(page).getByRole('button', { name: 'Fechar' }).click()
    await expect(folha(page)).toBeHidden()
    await expect(atalho(page)).toBeFocused()

    await atalho(page).click()
    await expect(folha(page)).toBeVisible()
    // O fundo escuro é o próprio `<dialog>`, fora do conteúdo: o canto de cima da tela.
    await page.mouse.click(10, 10)
    await expect(folha(page)).toBeHidden()
    await expect(atalho(page)).toBeFocused()
  })

  test('o voltar do navegador fecha a folha sem sair da home', async ({ page, usuario }) => {
    await abrirAHome(page, usuario)

    await atalho(page).click()
    await expect(folha(page)).toBeVisible()
    await page.goBack()

    await expect(folha(page)).toBeHidden()
    await expect(page).toHaveURL('/inicio')
  })

  test('arrastar a folha para baixo fecha', async ({ page, usuario }) => {
    await abrirAHome(page, usuario)

    await atalho(page).click()
    await expect(folha(page)).toBeVisible()

    // O arrasto é de dedo: no toque, o navegador entrega o `pointerup` à alça onde o dedo
    // começou, e é lá que a folha o escuta. Com mouse ele iria ao elemento embaixo do cursor,
    // então os dois eventos vão direto à alça, com as posições de um arrasto de 200 px.
    const alca = folha(page).locator('.cursor-grab')
    const caixa = await alca.boundingBox()
    if (!caixa) throw new Error('a alça da folha não tem caixa')

    await alca.dispatchEvent('pointerdown', { clientY: caixa.y, pointerType: 'touch' })
    await alca.dispatchEvent('pointerup', { clientY: caixa.y + 200, pointerType: 'touch' })

    await expect(folha(page)).toBeHidden()
  })

  test('o Buddy Ticket saiu do resultado', async ({ page, usuario }) => {
    await entrar(page, usuario)
    await responderOQuiz(page)

    await expect(page.getByRole('link', { name: /^Chamar dupla/ })).toHaveCount(0)
    // A linha do que vem a seguir cita o Buddy Ticket pelo nome; o que não pode haver é o selo.
    await expect(page.getByText('Buddy Ticket', { exact: true })).toHaveCount(0)
  })
})
