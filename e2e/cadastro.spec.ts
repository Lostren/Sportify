import { expect, test } from './apoio/fixtures'
import { esperarMensagemPara, linkDoEmail, temMensagemPara } from './apoio/mailpit'
import { apagarUsuarioPorEmail, emailUnico, SENHA_PADRAO } from './apoio/supabase'

/**
 * O cadastro entra direto, sem e-mail nenhum.
 *
 * `enable_confirmations = false` nos dois ambientes desde 9 de setembro de 2026: o
 * `signUp` devolve sessão na hora. A decisão e o que ela custa estão em
 * `docs/status.md` §5 — em resumo, confirmação obrigatória sobre um serviço de e-mail
 * de 2 mensagens por hora fazia do teto de entrega o teto de cadastro do produto.
 *
 * O que este teste guarda é a **ausência** do passo: se a confirmação voltar a ligar em
 * só um dos dois ambientes, o cadastro para de cair no quiz e isto fica vermelho aqui,
 * em vez de ficar vermelho na frente de um usuário.
 */
test('cadastro cria a conta e entra, sem passo de e-mail', async ({ page }) => {
  const email = emailUnico('cadastro')

  await page.goto('/cadastro')

  await page.getByLabel('Nome').fill('Ana Souza')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)
  await page.getByLabel('Ano de nascimento').fill('1998')
  await page.getByLabel('Cidade').selectOption({ label: 'Vitória — ES' })
  await page.getByLabel('Seu CEP').fill('29055-350')

  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page).toHaveURL(/\/quiz$/)

  // A sessão vale em outra rota privada, não só na que o cadastro escolheu — e o
  // perfil existe, o que prova que o trigger rodou na mesma transação da conta.
  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: 'Ana Souza', level: 1 })).toBeVisible()

  // O CEP do formulário chegou a `profiles` pelo metadado do signup, e o bairro aparece
  // derivado dele — a migration 009 guarda o CEP, e não o bairro.
  await expect(page.getByText('Praia do Canto')).toBeVisible()

  // Nenhuma mensagem saiu. Com confirmação ligada, haveria uma esperando no Mailpit.
  expect(await temMensagemPara(email)).toBe(false)

  await apagarUsuarioPorEmail(email)
})

/**
 * O segundo caminho do endereço: quem não sabe o CEP escolhe o bairro.
 *
 * Existe porque quase ninguém sabe o próprio CEP de cor, e um campo de CEP sozinho faria o
 * cadastro parar aí. O que o teste guarda é o contrato inteiro: o `<select>` mostra os
 * bairros da cidade escolhida, e o que fica gravado é um CEP — o perfil mostra o bairro de
 * volta, derivado dele (migration 009).
 */
test('quem não sabe o CEP escolhe o bairro, e o perfil mostra o bairro', async ({ page }) => {
  const email = emailUnico('bairro')

  await page.goto('/cadastro')

  await page.getByLabel('Nome').fill('Lia Prado')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)
  await page.getByLabel('Ano de nascimento').fill('1995')
  await page.getByLabel('Cidade').selectOption({ label: 'Vitória — ES' })

  await page.getByRole('radio', { name: 'Não sei meu CEP' }).check()
  // Campo de texto com `<datalist>`, e não `<select>`: a lista de Vitória tem 90 bairros, e
  // digitar é o que faz a pessoa achar o dela.
  await page.getByLabel('Seu bairro').fill('Jardim Camburi')

  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page).toHaveURL(/\/quiz$/)

  await page.goto('/perfil')
  await expect(page.getByText('Jardim Camburi')).toBeVisible()

  await apagarUsuarioPorEmail(email)
})

/**
 * O CEP e a cidade são dois campos que dizem a mesma coisa, e podem discordar.
 *
 * Gravar assim deixaria o perfil dizendo "Praia do Canto, Cariacica", que não existe. A
 * recusa é do servidor: nenhum atributo HTML sabe de que cidade é um CEP.
 */
test('CEP de outra cidade é recusado, com os dois nomes na mensagem', async ({ page }) => {
  await page.goto('/cadastro')

  await page.getByLabel('Nome').fill('Rui Alves')
  await page.getByLabel('E-mail').fill(emailUnico('discordante'))
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)
  await page.getByLabel('Ano de nascimento').fill('1990')
  await page.getByLabel('Cidade').selectOption({ label: 'Cariacica — ES' })
  await page.getByLabel('Seu CEP').fill('29055-350')

  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page).toHaveURL(/\/cadastro/)
  await expect(page.locator('form')).toContainText('Esse CEP é de Vitória')

  // O que a pessoa digitou volta nos campos, inclusive o CEP recusado.
  await expect(page.getByLabel('Seu CEP')).toHaveValue('29055-350')
})

/**
 * O preço da confirmação desligada, medido em vez de suposto.
 *
 * Com confirmação **ligada**, o Supabase responde a e-mail já cadastrado exatamente
 * como a um cadastro novo — sem sessão, sem erro — de propósito: é o que impede
 * descobrir quem tem conta aqui testando endereços. Desligada, ele responde
 * `user_already_exists`, e a tela de cadastro vira o oráculo que a tela de entrada
 * recusa ser.
 *
 * A troca é deliberada e está registrada em `docs/status.md` §2. Este teste existe para
 * ela não mudar sozinha: se um dia a mensagem virar genérica, alguém decidiu isso.
 */
test('cadastro com e-mail já usado avisa, e não cria conta nova', async ({ page, usuario }) => {
  await page.goto('/cadastro')

  await page.getByLabel('Nome').fill('Outra Pessoa')
  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)
  await page.getByLabel('Ano de nascimento').fill('2000')
  await page.getByLabel('Cidade').selectOption({ label: 'Vitória — ES' })
  await page.getByLabel('Seu CEP').fill('29055-350')

  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page.locator('form').getByRole('alert')).toContainText('já tem conta')
  await expect(page).toHaveURL(/\/cadastro/)
})

/**
 * A recuperação de senha, de ponta a ponta, com e-mail de verdade.
 *
 * Era pendência registrada, e passou a ser o **único** caminho do produto que manda
 * e-mail. Isso o torna o dono de duas asserções que antes viviam no teste de
 * confirmação e que continuam valendo: que o `redirect_to` carrega o destino montado
 * pela Server Action, e que a allowlist do `config.toml` o aceita — fora dela, o
 * Supabase troca em silêncio pelo `site_url`, e o usuário aterrissa no lugar errado.
 */
test('recuperação de senha fecha o ciclo pelo e-mail', async ({ page, usuario }) => {
  await page.goto('/recuperar-senha')
  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByRole('button', { name: 'Enviar link' }).click()

  await expect(page.getByRole('status')).toContainText('a caminho')

  const mensagem = await esperarMensagemPara(usuario.email)
  const link = await linkDoEmail(mensagem.ID)

  // Lido pelo parser de URL, não por `decodeURIComponent`: o valor viaja duplamente
  // codificado, e decodificar "uma vez" à mão acerta ou erra por acaso.
  const destino = new URL(new URL(link).searchParams.get('redirect_to') ?? '')

  expect(destino.origin).toBe('http://127.0.0.1:3000')
  expect(destino.pathname).toBe('/auth/callback')
  expect(destino.searchParams.get('proximo')).toBe('/nova-senha')

  await page.goto(link)
  await expect(page).toHaveURL(/\/nova-senha$/)

  const nova = 'senha-nova-igualmente-comprida'
  await page.getByLabel('Nova senha', { exact: true }).fill(nova)
  await page.getByLabel('Repita a nova senha').fill(nova)
  await page.getByRole('button', { name: 'Salvar senha' }).click()

  await expect(page).toHaveURL(/\/quiz$/)

  // A senha antiga tem que passar a ser recusada: sem isto o teste provaria só que a
  // tela não deu erro, não que a troca aconteceu.
  await page.goto('/')
  await page.getByRole('button', { name: 'Sair' }).click()

  // Esperar o estado anônimo aparecer, e não só clicar: o POST do logout ainda está em
  // voo, e navegar antes dele terminar leva `/entrar` a redirecionar de volta para
  // `/quiz` — a tela de login nem chega a existir, e o teste falha achando que o campo
  // sumiu.
  await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()

  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.locator('form').getByRole('alert')).toContainText('incorretos')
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
