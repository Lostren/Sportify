import { contaComResultado, entrar, expect, preencherEntrada, test } from './apoio/fixtures'

/** A página inicial de quem tem resultado: a home (#71), que `contaComResultado` também devolve. */
const HOME = '/inicio'

/**
 * O middleware é a primeira linha, antes do render. Estas rotas eram verificadas à mão
 * a cada mudança; aqui elas passam a falhar sozinhas.
 *
 * Sem sessão, a tela que exige conta leva ao cadastro, com o destino guardado, e o
 * cadastro mostra um "Entrar" que leva o mesmo destino (critério 10 da #64).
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
    // quantificador — o teste passaria a aceitar `/cadastr` seguido de qualquer coisa.
    await expect(page).toHaveURL(`/cadastro?proximo=${encodeURIComponent(rota)}`)
    expect(resposta?.status()).toBe(200)

    await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Entrar' })).toHaveAttribute(
      'href',
      `/entrar?proximo=${encodeURIComponent(rota)}`,
    )
  })
}

/**
 * A lista de esportes substituiu as páginas de cada esporte (#71, D26) e continua pública e
 * indexável; o redirecionamento das páginas antigas é conferido em `esportes.spec.ts`.
 */
test('a lista de esportes é pública e indexável', async ({ page }) => {
  const resposta = await page.goto('/esportes')

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
})

/**
 * `proximo` volta do formulário de login controlado pelo usuário. Sem saneamento, uma
 * URL absoluta ali transforma a tela de entrada em redirecionador aberto — o link
 * parece do Sportify, o usuário loga, e sai em outro domínio.
 *
 * O destino descartado não vira destino fixo: a pessoa vai para a página inicial, e a
 * conta aqui tem resultado justamente para a página inicial não coincidir com o quiz
 * (critério 12 da #64).
 */
for (const hostil of ['//evil.com', 'https://evil.com', '/\\evil.com']) {
  test(`proximo hostil (${hostil}) é descartado e leva à página inicial`, async ({
    page,
    usuario,
  }) => {
    await contaComResultado(page, usuario)

    await page.goto(`/entrar?proximo=${encodeURIComponent(hostil)}`)
    await preencherEntrada(page, usuario)

    await expect(page).toHaveURL(HOME)
    expect(new URL(page.url()).host).toBe('127.0.0.1:3000')
  })
}

test('proximo interno é honrado', async ({ page, usuario }) => {
  await page.goto('/entrar?proximo=%2Fperfil')
  await preencherEntrada(page, usuario)

  await expect(page).toHaveURL(/\/perfil$/)
})

/**
 * Destino guardado vence a página inicial (critério 11 da #64). A conta tem resultado:
 * sem ele, a página inicial seria o próprio quiz, e o teste não distinguiria as duas.
 */
test('entrar com destino guardado vai para ele, e não para a página inicial', async ({
  page,
  usuario,
}) => {
  await contaComResultado(page, usuario)

  await page.goto('/comunidade')
  await expect(page).toHaveURL('/cadastro?proximo=%2Fcomunidade')

  await page.getByRole('link', { name: 'Entrar' }).click()
  await expect(page).toHaveURL('/entrar?proximo=%2Fcomunidade')
  await preencherEntrada(page, usuario)

  await expect(page).toHaveURL(/\/comunidade$/)
})

/**
 * A página inicial é a home, para quem tem resultado, ou o quiz, para quem não tem (critério 6
 * da #64, com o ramo "tem resultado" mudado pelo critério 6 da #71). Os dois ramos, porque um
 * só passaria com um destino fixo.
 */
test('entrar sem destino, sem resultado, leva ao quiz', async ({ page, usuario }) => {
  await page.goto('/entrar')
  await preencherEntrada(page, usuario)

  await expect(page).toHaveURL(/\/quiz$/)
})

test('entrar sem destino, com resultado, leva à home', async ({ page, usuario }) => {
  await contaComResultado(page, usuario)

  await page.goto('/entrar')
  await preencherEntrada(page, usuario)

  await expect(page).toHaveURL(HOME)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Olá, ${usuario.nome}.`)
})

/** A home é privada, e o endereço do logo: sem sessão, a porta de entrada é a landing. */
test('sem sessão, a home leva à landing', async ({ page }) => {
  await page.goto(HOME)

  await expect(page).toHaveURL('/')
})

test('com sessão e sem resultado, a home leva ao quiz', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto(HOME)

  await expect(page).toHaveURL(/\/quiz$/)
})

test('com sessão e sem resultado, a landing leva ao quiz', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/')

  await expect(page).toHaveURL(/\/quiz$/)
})

/**
 * Critério 7 da #64: nenhuma das telas de entrada aparece para quem tem sessão. A landing é
 * uma delas: quem já tem conta e abre o app pelo endereço dele cai na home, e não numa tela
 * cujo único botão é "Fazer o quiz".
 */
test('quem já tem sessão não vê as telas de entrada, e vai para a página inicial', async ({
  page,
  usuario,
}) => {
  await contaComResultado(page, usuario)
  await entrar(page, usuario)

  for (const rota of ['/', '/entrar', '/cadastro', '/recuperar-senha']) {
    await page.goto(rota)
    await expect(page, `${rota} com sessão`).toHaveURL(HOME)
  }
})

/**
 * Critério 9 da #64. O logo é o mesmo nas três molduras — com sessão (`/perfil`), pública
 * (`/esportes`) e de entrada (`/nova-senha`, a única
 * dessa moldura que se abre com sessão) —, e quem o resolve é o middleware.
 */
test('com sessão, o logo leva à página inicial em todas as molduras', async ({ page, usuario }) => {
  await contaComResultado(page, usuario)
  await entrar(page, usuario)

  for (const rota of ['/perfil', '/esportes', '/nova-senha']) {
    await page.goto(rota)
    await page.getByRole('link', { name: /^Sportify/ }).click()
    await expect(page, `logo em ${rota}`).toHaveURL(HOME)
  }
})

test('sem sessão, o logo leva à landing', async ({ page }) => {
  await page.goto('/esportes')
  await page.getByRole('link', { name: /^Sportify/ }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name: 'Criar conta' })).toBeVisible()
})

/**
 * Sair é POST, nunca link: um logout alcançável por GET dispara em qualquer `<img>` de
 * página de terceiro, e também em prefetch e crawler.
 */
test('sair encerra a sessão e volta ao estado anônimo', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Sair' }).click()

  await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()

  await page.goto('/perfil')
  await expect(page).toHaveURL('/cadastro?proximo=%2Fperfil')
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
