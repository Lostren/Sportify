import { entrar, expect, test } from './apoio/fixtures'
import { CEP_DA_PRIMEIRA_CIDADE, dadosDoPerfil, patchDoPerfil } from './apoio/supabase'

/**
 * `/perfil/editar`.
 *
 * A rota era barrada pelo middleware desde a Fase 2 e não existia: trocar de cidade
 * exigia mexer no banco à mão. Hoje ela pede nome, ano de nascimento opcional e CEP
 * opcional; a cidade não é perguntada, sai do CEP (D05 do plano de UX). O caso negativo do fim é o que mais importa — a tela
 * mexe em quatro colunas, e é o privilégio, não a tela, que garante que sejam quatro.
 */

test('o formulário abre com o que está gravado', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await expect(page.getByLabel('Nome')).toHaveValue(usuario.nome)
  await expect(page.getByLabel('Ano de nascimento')).toHaveValue('1998')
  await expect(page.getByLabel('Seu CEP')).toHaveValue(CEP_DA_PRIMEIRA_CIDADE)

  // O CEP é o único dado de endereço: nem campo de cidade, nem o caminho pelo bairro.
  await expect(page.getByLabel('Cidade')).toHaveCount(0)
  await expect(page.getByLabel('Seu bairro')).toHaveCount(0)
  await expect(page.getByText('Não sei meu CEP')).toHaveCount(0)
})

test('editar salva, e o perfil e o cabeçalho passam a mostrar o novo', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Nome').fill('Marina Costa')
  await page.getByLabel('Ano de nascimento').fill('1990')
  // A conta de teste nasce em Cariacica. Um CEP de Vitória muda a cidade junto, sem campo
  // de cidade nenhum: ela sai do CEP.
  await page.getByLabel('Seu CEP').fill('29055-350')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByText('Perfil salvo.')).toBeVisible()

  await page.getByRole('link', { name: 'Voltar ao perfil' }).click()

  await expect(page.getByRole('heading', { name: 'Marina Costa', level: 1 })).toBeVisible()
  await expect(page.getByText('Vitória/ES')).toBeVisible()
  await expect(page.getByText('Praia do Canto')).toBeVisible()
  await expect(page.getByText('nascido em 1990')).toBeVisible()

  // O cabeçalho é renderizado no servidor: sem o `revalidatePath` do layout, ele
  // continuaria cumprimentando pelo nome antigo.
  await expect(page.getByRole('link', { name: 'Marina Costa' })).toBeVisible()
})

test('ano e CEP em branco são aceitos, e a conta fica sem cidade', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Ano de nascimento').fill('')
  await page.getByLabel('Seu CEP').fill('')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByText('Perfil salvo.')).toBeVisible()

  // Sem CEP a conta não fica com a cidade antiga: a cidade só existe como a cidade do CEP.
  expect(await dadosDoPerfil(usuario)).toEqual({
    birthYear: null,
    cityId: null,
    postalCode: null,
  })

  await page.goto('/perfil')
  await expect(page.getByText('nascido em')).toHaveCount(0)
})

test('o perfil leva à edição', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil')

  await page.getByRole('link', { name: 'Editar perfil' }).click()
  await expect(page).toHaveURL(/\/perfil\/editar$/)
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

  const formulario = page.locator('form')
  await expect(formulario.getByText('Confira os campos destacados.')).toBeVisible()
  await expect(formulario.getByText('Use pelo menos 2 caracteres.')).toBeVisible()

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
 * apagaria também o nome e o ano.
 */
test('CEP de fora é recusado, e os campos voltam preenchidos', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Ano de nascimento').fill('1991')
  await page.getByLabel('Seu CEP').fill('01310-100')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByText('Esse CEP não é de')).toBeVisible()
  await expect(page.getByLabel('Seu CEP')).toHaveValue('01310-100')
  await expect(page.getByLabel('Ano de nascimento')).toHaveValue('1991')

  // Nada foi gravado: o CEP e o ano antigos continuam lá.
  expect(await dadosDoPerfil(usuario)).toMatchObject({
    birthYear: 1998,
    postalCode: CEP_DA_PRIMEIRA_CIDADE,
  })
})

/**
 * `/perfil` — a seção "Seus grupos".
 *
 * O perfil não conhecia a comunidade: `meusGrupos()` existia desde a migration 010 e
 * só era consumida por `/comunidade`. O que estes casos medem é o papel chegando à
 * tela, e é a única superfície do produto onde ele aparece — a lista da comunidade
 * busca `meuPapel` e o descarta, e a lista de membros fala de terceiros ("Admin" ao
 * lado de um nome), nunca de quem está lendo.
 */

test('sem grupo, o perfil convida em vez de mostrar lista vazia', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil')

  await expect(page.getByRole('heading', { name: 'Seus grupos' })).toBeVisible()
  await expect(page.getByText('Você ainda não entrou em nenhum grupo')).toBeVisible()
  // O botão muda de frase conforme o estado, e é o que dá saída para quem está em zero.
  await expect(page.getByRole('link', { name: 'Descobrir grupos' })).toBeVisible()
})

test('quem cria o grupo vê "Você administra" no próprio perfil', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await page.goto('/comunidade/novo')
  await page.getByLabel('Nome do grupo').fill('Vôlei da Curva da Jurema')
  await page.getByLabel('Esporte').selectOption({ label: 'Vôlei' })
  await page.getByLabel('Cidade').selectOption({ label: 'Vitória — ES' })
  await page.getByRole('button', { name: 'Criar grupo' }).click()
  await page.waitForURL(/\/comunidade\/[0-9a-f-]{36}$/)

  await page.goto('/perfil')

  const cartao = page.getByRole('listitem').filter({ hasText: 'Vôlei da Curva da Jurema' })
  await expect(cartao).toBeVisible()
  // O papel sai do trigger `groups_creator_admin`, nunca de insert do cliente — a
  // policy de `group_members` recusa `role` que não seja 'membro' vindo de fora.
  await expect(cartao).toContainText('Você administra')

  await expect(page.getByRole('link', { name: 'Ver a comunidade' })).toBeVisible()
  // A seção nova não empurrou o histórico para fora da página.
  await expect(page.getByRole('heading', { name: 'Seus resultados' })).toBeVisible()
})
