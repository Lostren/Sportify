import { expect, test } from './apoio/fixtures'
import { esperarMensagemPara, linkDoEmail } from './apoio/mailpit'
import { apagarUsuarioPorEmail, emailUnico, SENHA_PADRAO } from './apoio/supabase'

/**
 * O caminho que fecha o buraco de "verificado à mão" da §4 do status.md.
 *
 * É o único teste que paga o round-trip de e-mail inteiro, e paga de propósito: é o
 * ramo que **só** existe em produção. Com `enable_confirmations = false` — como estava
 * até a Fase 5 — o `signUp` devolvia sessão e o cadastro caía direto no quiz, um fluxo
 * que nunca vai acontecer para um usuário de verdade.
 */
test('cadastro pede confirmação, e o link do e-mail é o que cria a sessão', async ({ page }) => {
  const email = emailUnico('cadastro')

  await page.goto('/cadastro')

  await page.getByLabel('Nome').fill('Ana Souza')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)
  await page.getByLabel('Ano de nascimento').fill('1998')
  await page.getByLabel('Cidade').selectOption({ index: 1 })

  await page.getByRole('button', { name: 'Criar conta' }).click()

  // Não redireciona para /quiz: a conta ainda não tem sessão nenhuma.
  await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible()
  await expect(page).toHaveURL(/\/cadastro/)

  // Antes de confirmar, a área logada continua fechada.
  await page.goto('/quiz')
  await expect(page).toHaveURL(/\/entrar/)

  const mensagem = await esperarMensagemPara(email)
  const link = await linkDoEmail(mensagem.ID)

  // O `redirect_to` é o que a Server Action montou. Se a allowlist do config.toml
  // não o contivesse, o Supabase o teria trocado em silêncio pelo `site_url` — e o
  // teste pegaria isso aqui, não em produção.
  //
  // Lido pelo parser de URL, não por `decodeURIComponent`: o valor viaja duplamente
  // codificado (o `proximo` já vem escapado dentro do `redirect_to`), e decodificar
  // "uma vez" à mão acerta ou erra por acaso.
  const destino = new URL(new URL(link).searchParams.get('redirect_to') ?? '')

  expect(destino.origin).toBe('http://127.0.0.1:3000')
  expect(destino.pathname).toBe('/auth/callback')
  expect(destino.searchParams.get('proximo')).toBe('/quiz')

  await page.goto(link)
  await expect(page).toHaveURL(/\/quiz$/)

  // A sessão vale em outra rota privada, não só na que o callback escolheu.
  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: 'Ana Souza', level: 1 })).toBeVisible()

  await apagarUsuarioPorEmail(email)
})

/**
 * As restrições de HTML (`required`, `type=email`, `min`) barram isto antes do envio,
 * e é bom que barrem. Mas elas moram no navegador: quem postar no endpoint direto
 * passa por cima. `noValidate` desliga a primeira camada justamente para provar que a
 * segunda — o Zod dentro da Server Action — existe e responde.
 */
test('entrada inválida é recusada pelo servidor, não só pelo navegador', async ({ page }) => {
  await page.goto('/cadastro')

  await page.evaluate(() => {
    document.querySelector('form')?.setAttribute('novalidate', '')
  })

  await page.getByLabel('Nome').fill('A')
  await page.getByLabel('E-mail').fill('nao-e-email')
  await page.getByLabel('Senha', { exact: true }).fill('curta')
  await page.getByLabel('Ano de nascimento').fill('1850')

  await page.getByRole('button', { name: 'Criar conta' }).click()

  // Dentro do `<form>`: o anunciador de rota do Next é um `<div role="alert">` vazio
  // que vive no documento inteiro, e sem escopo o `getByRole('alert')` acha os dois.
  await expect(page.locator('form').getByRole('alert')).toContainText(
    'Confira os campos destacados.',
  )
  await expect(page.getByText('Use pelo menos 2 caracteres.')).toBeVisible()
  await expect(page.getByText('E-mail inválido.')).toBeVisible()
  await expect(page.getByText('Use pelo menos 8 caracteres.')).toBeVisible()
  await expect(page.getByText('Ano entre 1900 e 2020.')).toBeVisible()
  await expect(page.getByText('Escolha uma cidade da lista.')).toBeVisible()
})

/**
 * Separar "senha errada" de "e-mail não existe" transforma a tela de login num oráculo
 * que responde, em lote, quem tem conta aqui.
 */
test('login não revela se o e-mail tem conta', async ({ page, usuario }) => {
  const frases: string[] = []

  for (const tentativa of [
    { email: usuario.email, senha: 'senha-errada-mas-comprida' },
    { email: emailUnico('nao-existe'), senha: SENHA_PADRAO },
  ]) {
    await page.goto('/entrar')
    await page.getByLabel('E-mail').fill(tentativa.email)
    await page.getByLabel('Senha', { exact: true }).fill(tentativa.senha)
    await page.getByRole('button', { name: 'Entrar' }).click()

    const alerta = page.locator('form').getByRole('alert')
    await expect(alerta).toBeVisible()
    frases.push((await alerta.textContent()) ?? '')
  }

  expect(frases[0]).toBe(frases[1])
  expect(frases[0]).toContain('E-mail ou senha incorretos.')
})
