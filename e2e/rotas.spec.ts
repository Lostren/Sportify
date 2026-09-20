import { entrar, expect, test } from './apoio/fixtures'

/**
 * O middleware é a primeira linha, antes do render. Estas rotas eram verificadas à mão
 * a cada mudança; aqui elas passam a falhar sozinhas.
 */
for (const rota of [
  '/quiz',
  '/resultado',
  '/perfil',
  '/perfil/editar',
  '/comunidade',
  '/comunidade/novo',
  '/nova-senha',
]) {
  test(`${rota} exige sessão`, async ({ page }) => {
    const resposta = await page.goto(rota)

    // String, não RegExp: o destino é exato, e `?` dentro de um padrão vira
    // quantificador — o teste passaria a aceitar `/entra` seguido de qualquer coisa.
    await expect(page).toHaveURL(`/entrar?proximo=${encodeURIComponent(rota)}`)
    expect(resposta?.status()).toBe(200)
  })
}

test('as páginas de esporte são públicas e indexáveis', async ({ page }) => {
  const resposta = await page.goto('/esporte/surf')

  expect(resposta?.status()).toBe(200)
  await expect(page).toHaveTitle(/Surf/)
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
})

test('slug inventado é 404, não página vazia', async ({ page }) => {
  const resposta = await page.goto('/esporte/quadribol')

  expect(resposta?.status()).toBe(404)
})

/**
 * `proximo` volta do formulário de login controlado pelo usuário. Sem saneamento, uma
 * URL absoluta ali transforma a tela de entrada em redirecionador aberto — o link
 * parece do Sportify, o usuário loga, e sai em outro domínio.
 */
test('proximo hostil não vira redirect aberto', async ({ page, usuario }) => {
  await page.goto('/entrar?proximo=//evil.com')

  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await page.waitForURL('**/quiz')
  expect(new URL(page.url()).host).toBe('127.0.0.1:3000')
})

test('proximo interno é honrado', async ({ page, usuario }) => {
  await page.goto('/entrar?proximo=%2Fperfil')

  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page).toHaveURL(/\/perfil$/)
})

test('quem já tem sessão não vê a tela de entrada', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await page.goto('/entrar')
  await expect(page).toHaveURL(/\/quiz$/)
})

/**
 * Sair é POST, nunca link: um logout alcançável por GET dispara em qualquer `<img>` de
 * página de terceiro, e também em prefetch e crawler.
 */
test('sair encerra a sessão e volta ao estado anônimo', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await page.goto('/')
  await expect(page.getByText(`Olá, ${usuario.nome}`)).toBeVisible()

  await page.getByRole('button', { name: 'Sair' }).click()

  await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()

  await page.goto('/perfil')
  await expect(page).toHaveURL(/\/entrar/)
})

/**
 * Texto forjado na query não pode virar cartaz na tela: `avisoDeLink` só traduz
 * códigos conhecidos, então quem manda o link não escolhe a mensagem.
 */
test('erro forjado na query não vira mensagem', async ({ page }) => {
  await page.goto('/entrar?erro=Sua+conta+foi+bloqueada+ligue+para+este+numero')

  await expect(page.getByText('bloqueada')).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveCount(0)
})
