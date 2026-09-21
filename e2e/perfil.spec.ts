import { entrar, expect, test } from './apoio/fixtures'
import { CEP_DA_PRIMEIRA_CIDADE, patchDoPerfil } from './apoio/supabase'

/**
 * `/perfil/editar`.
 *
 * A rota era barrada pelo middleware desde a Fase 2 e não existia: trocar de cidade
 * exigia mexer no banco à mão. O caso negativo do fim é o que mais importa — a tela
 * mexe em quatro colunas, e é o privilégio, não a tela, que garante que sejam quatro.
 */

test('o formulário abre com o que está gravado', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await expect(page.getByLabel('Nome')).toHaveValue(usuario.nome)
  await expect(page.getByLabel('Ano de nascimento')).toHaveValue('1998')
  await expect(page.getByLabel('Cidade')).toHaveValue(/.+/)
  await expect(page.getByLabel('Seu CEP')).toHaveValue(CEP_DA_PRIMEIRA_CIDADE)
})

test('editar salva, e o perfil e o cabeçalho passam a mostrar o novo', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Nome').fill('Marina Costa')
  await page.getByLabel('Ano de nascimento').fill('1990')
  await page.getByLabel('Cidade').selectOption({ label: 'Vitória — ES' })
  // A cidade mudou, então o CEP tem de mudar junto: o servidor recusa um CEP de Cariacica
  // com Vitória escolhida.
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
 * O negativo que a tela não consegue provar. As migrations 005 e 009 concedem `update`
 * coluna a coluna: quem tiver o próprio token não alcança `created_at` nem `avatar_path`, e
 * a recusa vem do privilégio, antes de qualquer política ser avaliada.
 *
 * `neighborhood` continua fora, e isso é a decisão da 009 escrita como teste: o bairro é
 * derivado do CEP na leitura, e ninguém o grava.
 */
test('o token da própria pessoa não reescreve coluna fora das quatro', async ({ usuario }) => {
  const permitido = await patchDoPerfil(usuario, { display_name: 'Marina Costa' })
  expect(permitido.status).toBe(204)

  // `postal_code` entrou na lista com a tela que a preenche (migration 009), e por isso
  // passa — o grant cresce junto com a tela, e nunca antes dela.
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
 * Regressão de um defeito que estava no ar.
 *
 * Um `<select>` controlado não sobrevive ao reset de formulário do React 19: o reset
 * devolve a seleção a `option.defaultSelected`, que o React escreve na montagem e nunca
 * mais, e como a prop `value` não muda entre o envio e o erro, ele não reescreve o DOM.
 * O sintoma era mudo e perigoso — quem trocava de cidade e errava o CEP via a cidade
 * voltar sozinha para a anterior, pronta para ser salva sem ninguém notar.
 *
 * Foi encontrado construindo a tela de criar grupo, que tem três `<select>`, e o
 * conserto vive em `useSelectDoServidor`. Este teste é a rede das duas telas.
 */
test('erro de validação não desfaz a cidade escolhida', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/perfil/editar')

  await page.getByLabel('Cidade').selectOption({ label: 'Vitória — ES' })
  await expect(page.getByLabel('Cidade')).toHaveValue(/.+/)
  const escolhida = await page.getByLabel('Cidade').inputValue()

  // CEP que não é de nenhuma das quatro cidades: erro de campo, com `valores` de volta.
  await page.getByLabel('Seu CEP').fill('99999999')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByText('Esse CEP não é de')).toBeVisible()
  await expect(page.getByLabel('Cidade')).toHaveValue(escolhida)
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
