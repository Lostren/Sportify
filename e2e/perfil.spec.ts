import { entrar, expect, preencherEntrada, test } from './apoio/fixtures'
import { CEP_DA_PRIMEIRA_CIDADE, dadosDoPerfil, patchDoPerfil } from './apoio/supabase'

/**
 * `/perfil` e `/perfil/editar` (#71, W3-S10, critério 35).
 *
 * O perfil guarda só os dados da conta: nome, e-mail só para leitura e o CEP opcional; a
 * cidade não é perguntada, sai do CEP (D05 do plano de UX). Grupos e resultados saíram daqui
 * (D21), e Sair passou a morar aqui. O caso negativo do meio é o que mais importa — a tela
 * mexe em três colunas, e é o privilégio, não a tela, que garante que sejam só elas.
 */

test('o perfil mostra só os dados da conta, o link de Seus resultados e Sair', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/perfil')

  await expect(page.getByRole('heading', { name: usuario.nome, level: 1 })).toBeVisible()
  await expect(page.getByText(usuario.email)).toBeVisible()
  await expect(page.getByText('29140-010')).toBeVisible()

  // A moldura marca o Perfil como a tela atual.
  await expect(page.getByRole('link', { name: 'Perfil', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )

  // O que saiu do perfil não volta: grupos, histórico de resultados, ano de nascimento.
  await expect(page.getByRole('heading', { name: 'Seus grupos' })).toHaveCount(0)
  await expect(page.getByText('nascido em')).toHaveCount(0)

  await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible()

  // Sempre visível, mesmo sem resultado nenhum (D27).
  await page.getByRole('link', { name: 'Seus resultados' }).click()
  await expect(page).toHaveURL(/\/resultados$/)
})

test('o formulário abre com o que está gravado, e o e-mail travado', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await expect(page.getByLabel('Nome')).toHaveValue(usuario.nome)
  await expect(page.getByLabel('Seu CEP')).toHaveValue(CEP_DA_PRIMEIRA_CIDADE)

  // Visível e não editável: trocar e-mail não é desta tela (D32).
  await expect(page.getByLabel('E-mail')).toHaveValue(usuario.email)
  await expect(page.getByLabel('E-mail')).not.toBeEditable()

  // O CEP é o único dado de endereço: nem cidade, nem bairro, nem o ano de nascimento.
  await expect(page.getByLabel('Ano de nascimento')).toHaveCount(0)
  await expect(page.getByLabel('Cidade')).toHaveCount(0)
  await expect(page.getByLabel('Seu bairro')).toHaveCount(0)
  await expect(page.getByText('Não sei meu CEP')).toHaveCount(0)
})

test('editar salva, e o perfil passa a mostrar o novo', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Nome').fill('Marina Costa')
  // A conta de teste nasce em Cariacica. Um CEP de Vitória muda a cidade junto, sem campo
  // de cidade nenhum: ela sai do CEP.
  await page.getByLabel('Seu CEP').fill('29055-350')
  await page.getByRole('button', { name: 'Salvar' }).click()

  // Anunciado sem interromper: é `status`, e não `alert`.
  await expect(page.locator('form').getByRole('status')).toContainText('Perfil salvo.')
  await expect(page.getByLabel('Nome')).toHaveValue('Marina Costa')

  // O ano de nascimento saiu da tela, e por isso a edição não o toca: sumir do formulário não
  // pode apagar o que a pessoa gravou antes.
  expect(await dadosDoPerfil(usuario)).toMatchObject({ birthYear: 1998, postalCode: '29055350' })

  await page.getByRole('link', { name: 'Voltar ao perfil' }).click()

  await expect(page.getByRole('heading', { name: 'Marina Costa', level: 1 })).toBeVisible()
  await expect(page.getByText('29055-350')).toBeVisible()
  await expect(page.getByText('Praia do Canto · Vitória')).toBeVisible()
})

test('CEP em branco é aceito, e a conta fica sem cidade', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Seu CEP').fill('')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByText('Perfil salvo.')).toBeVisible()

  // Sem CEP a conta não fica com a cidade antiga: a cidade só existe como a cidade do CEP.
  expect(await dadosDoPerfil(usuario)).toEqual({
    birthYear: 1998,
    cityId: null,
    postalCode: null,
  })

  await page.goto('/perfil')
  await expect(page.getByText('Nenhum CEP informado.')).toBeVisible()
})

test('o perfil leva à edição, e Cancelar volta', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil')

  await page.getByRole('link', { name: 'Editar perfil' }).click()
  await expect(page).toHaveURL(/\/perfil\/editar$/)
  await expect(page.getByRole('heading', { name: 'Editar perfil', level: 1 })).toBeVisible()

  await page.getByRole('link', { name: 'Cancelar' }).click()
  await expect(page).toHaveURL(/\/perfil$/)
})

/**
 * Um nome de um caractere só não chega ao servidor: o `minLength={2}` do campo faz o
 * navegador recusar o envio, e o teste mediria a validação do Chromium, não a nossa.
 *
 * Espaço em volta atravessa essa checagem — `'  M  '` tem cinco caracteres para o
 * navegador e um depois do `trim()` do Zod. É o caso que prova que a recusa é do
 * servidor, e a única razão de o esquema existir além do atributo HTML.
 */
test('nome que só o navegador considera válido é recusado no servidor', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Nome').fill('  M  ')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.locator('form').getByRole('alert')).toContainText(
    'Confira os campos destacados.',
  )
  await expect(page.getByText('Use pelo menos 2 caracteres.')).toBeVisible()
  await expect(page.getByLabel('Nome')).toHaveAttribute('aria-invalid', 'true')

  // O que a pessoa digitou volta no campo: o React 19 limpa o formulário depois da
  // action, e sem o `valores` de volta ela redigitaria tudo por causa de um erro.
  await expect(page.getByLabel('Nome')).toHaveValue('  M  ')

  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: usuario.nome, level: 1 })).toBeVisible()
})

/**
 * O negativo que a tela não consegue provar. As migrations 005, 009 e 013 concedem `update`
 * coluna a coluna: quem tiver o próprio token não alcança `created_at` nem `avatar_path`, e
 * a recusa vem do privilégio, antes de qualquer política ser avaliada. O esporte ativo, da
 * 013, tem teste próprio em `esporte-ativo.spec.ts`.
 *
 * `neighborhood` continua fora, e isso é a decisão da 009 escrita como teste: o bairro é
 * derivado do CEP na leitura, e ninguém o grava.
 */
test('o token da própria pessoa não reescreve coluna fora das concedidas', async ({ usuario }) => {
  const permitido = await patchDoPerfil(usuario, { display_name: 'Marina Costa' })
  expect(permitido.status).toBe(204)

  // `postal_code` entrou na lista com a tela que a preenche (migration 009), e por isso
  // passa — o grant cresce junto com a tela. A única exceção, o esporte ativo, está
  // justificada na migration 013.
  const comCep = await patchDoPerfil(usuario, { postal_code: '29055350' })
  expect(comCep.status).toBe(204)

  for (const coluna of ['created_at', 'avatar_path', 'neighborhood']) {
    const recusado = await patchDoPerfil(usuario, { [coluna]: '2000-01-01T00:00:00Z' })

    // 403, e não o 401 que `anon` recebe: o token é válido e a sessão existe — o que
    // falta é privilégio, e o PostgREST distingue as duas coisas.
    expect(recusado.status, `${coluna} deveria ser recusada`).toBe(403)
    expect(recusado.texto).toContain('42501')
  }
})

/**
 * CEP de fora das quatro cidades é recusado no campo, e o que a pessoa digitou volta.
 *
 * O React 19 limpa o formulário depois da action: sem os `valores` de volta, um erro no CEP
 * apagaria também o nome.
 */
test('CEP de fora é recusado, e os campos voltam preenchidos', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Nome').fill('Marina Costa')
  await page.getByLabel('Seu CEP').fill('01310-100')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByText('Esse CEP não é de')).toBeVisible()
  await expect(page.getByLabel('Seu CEP')).toHaveValue('01310-100')
  await expect(page.getByLabel('Nome')).toHaveValue('Marina Costa')

  // Nada foi gravado: o CEP antigo continua lá.
  expect(await dadosDoPerfil(usuario)).toMatchObject({ postalCode: CEP_DA_PRIMEIRA_CIDADE })
})

/**
 * D31: a sessão que expira com a edição aberta não custa o que a pessoa digitou. A action
 * responde com a mensagem e "Entrar", e entrar traz de volta a esta tela com os campos como
 * estavam.
 *
 * A sessão cai apagando os cookies com a tela aberta: o middleware deixa passar o POST da
 * action, e é a própria action que percebe que não há mais sessão.
 */
test('sessão expirada ao salvar: entrar de novo volta à edição com o que foi digitado', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Nome').fill('Marina Costa')
  await page.getByLabel('Seu CEP').fill('29055-350')
  await page.context().clearCookies()
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.locator('form').getByRole('alert')).toContainText(
    'Sua sessão expirou. Entre de novo e você volta para esta tela com o que digitou.',
  )

  await page.getByRole('link', { name: 'Entrar' }).click()
  await page.waitForURL((url) => url.pathname === '/entrar')
  await preencherEntrada(page, usuario)
  await page.waitForURL((url) => url.pathname === '/perfil/editar')

  await expect(page.getByLabel('Nome')).toHaveValue('Marina Costa')
  await expect(page.getByLabel('Seu CEP')).toHaveValue('29055-350')

  // Voltou com o que foi digitado, e nada foi gravado sem a sessão.
  expect(await dadosDoPerfil(usuario)).toMatchObject({ postalCode: CEP_DA_PRIMEIRA_CIDADE })
})

/**
 * Sair é POST, nunca link, e mora só no perfil desde que a moldura nova passou a ter só o
 * logo e "Perfil" (D41).
 */
test('Sair, no perfil, encerra a sessão', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil')

  await page.getByRole('button', { name: 'Sair' }).click()
  await page.waitForURL('/')

  await page.goto('/perfil')
  await expect(page).toHaveURL('/cadastro?proximo=%2Fperfil')
})
