import { contaComResultado, expect, test } from './apoio/fixtures'
import { esperarMensagemPara, linkDoEmail, temMensagemPara } from './apoio/mailpit'
import { apagarUsuarioPorEmail, dadosDoPerfil, emailUnico, SENHA_PADRAO } from './apoio/supabase'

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
 *
 * Guarda também o tamanho do formulário: nome, e-mail e senha, e nada mais (D01 e D02 do
 * plano de UX). Ano de nascimento, cidade e CEP não aparecem, e a conta nasce com os três
 * vazios.
 */
test('cadastro cria a conta e entra, sem passo de e-mail', async ({ page }) => {
  const email = emailUnico('cadastro')

  await page.goto('/cadastro')

  for (const campo of ['Ano de nascimento', 'Cidade', 'Seu CEP', 'Seu bairro']) {
    await expect(page.getByLabel(campo), `${campo} não deveria estar no cadastro`).toHaveCount(0)
  }

  await page.getByLabel('Nome').fill('Ana Souza')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)

  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page).toHaveURL(/\/quiz$/)

  // A sessão vale em outra rota privada, não só na que o cadastro escolheu — e o
  // perfil existe, o que prova que o trigger rodou na mesma transação da conta.
  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: 'Ana Souza', level: 1 })).toBeVisible()

  expect(await dadosDoPerfil({ email, senha: SENHA_PADRAO })).toEqual({
    birthYear: null,
    cityId: null,
    postalCode: null,
  })

  // Nenhuma mensagem saiu. Com confirmação ligada, haveria uma esperando no Mailpit.
  expect(await temMensagemPara(email)).toBe(false)

  await apagarUsuarioPorEmail(email)
})

/**
 * Quem cai no cadastro vindo de uma tela que exige conta volta para ela depois de criar a
 * conta (critérios 10 e 11 da #64). Sem destino, o cadastro vai ao quiz: o teste acima.
 */
test('criar conta com destino guardado leva a ele', async ({ page }) => {
  const email = emailUnico('destino')

  await page.goto('/perfil/editar')
  await expect(page).toHaveURL('/cadastro?proximo=%2Fperfil%2Feditar')

  await page.getByLabel('Nome').fill('Bia Lima')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)
  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page).toHaveURL(/\/perfil\/editar$/)

  await apagarUsuarioPorEmail(email)
})

/** Critério 12 da #64, pelo cadastro: a página inicial de uma conta nova é o quiz. */
test('criar conta com destino para fora do site leva ao quiz', async ({ page }) => {
  const email = emailUnico('hostil')

  await page.goto(`/cadastro?proximo=${encodeURIComponent('https://evil.com')}`)

  await page.getByLabel('Nome').fill('Caio Reis')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(SENHA_PADRAO)
  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page).toHaveURL(/\/quiz$/)
  expect(new URL(page.url()).host).toBe('127.0.0.1:3000')

  await apagarUsuarioPorEmail(email)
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

  await page.getByRole('button', { name: 'Criar conta' }).click()

  const alerta = page.locator('form').getByRole('alert')
  await expect(alerta).toContainText('já tem conta')
  await expect(page).toHaveURL(/\/cadastro/)

  // O "Entrar" mora dentro da própria mensagem e leva o e-mail digitado (estado 3 do design):
  // a pessoa não procura o link no rodapé nem redigita o endereço.
  await alerta.getByRole('link', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(`/entrar?email=${encodeURIComponent(usuario.email)}`)
  await expect(page.getByLabel('E-mail')).toHaveValue(usuario.email)
})

/**
 * A recuperação de senha, de ponta a ponta, com e-mail de verdade.
 *
 * Era pendência registrada, e passou a ser o **único** caminho do produto que manda
 * e-mail. Isso o torna o dono de duas asserções que antes viviam no teste de
 * confirmação e que continuam valendo: que o `redirect_to` carrega o destino montado
 * pela Server Action, e que a allowlist do `config.toml` o aceita — fora dela, o
 * Supabase troca em silêncio pelo `site_url`, e o usuário aterrissa no lugar errado.
 *
 * Sem destino guardado, a troca termina na página inicial (critério 14 da #64). A conta tem
 * resultado para a página inicial não coincidir com o quiz.
 */
test('recuperação de senha fecha o ciclo pelo e-mail', async ({ page, usuario }) => {
  const inicial = await contaComResultado(page, usuario)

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

  await expect(page).toHaveURL(inicial)

  // A senha antiga tem que passar a ser recusada: sem isto o teste provaria só que a
  // tela não deu erro, não que a troca aconteceu.
  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Sair' }).click()

  // Esperar o estado anônimo aparecer, e não só clicar: o POST do logout ainda está em
  // voo, e navegar antes dele terminar leva `/entrar` a redirecionar de volta para
  // a página inicial — a tela de login nem chega a existir, e o teste falha achando que o
  // campo sumiu.
  await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()

  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.locator('form').getByRole('alert')).toContainText('incorretos')
})

/**
 * Quem esquece a senha no meio de um desvio termina a troca onde ia (critério 14 da #64).
 * O destino atravessa cinco telas e um e-mail: cadastro, entrar, recuperar senha, o link e
 * a nova senha.
 */
test('recuperação de senha com destino guardado termina nele', async ({ page, usuario }) => {
  await page.goto('/perfil')
  await expect(page).toHaveURL('/cadastro?proximo=%2Fperfil')

  await page.getByRole('link', { name: 'Entrar' }).click()
  await page.getByRole('link', { name: 'Esqueci minha senha' }).click()
  await expect(page).toHaveURL('/recuperar-senha?proximo=%2Fperfil')

  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByRole('button', { name: 'Enviar link' }).click()
  await expect(page.getByRole('status')).toContainText('a caminho')

  const link = await linkDoEmail((await esperarMensagemPara(usuario.email)).ID)
  const destino = new URL(new URL(link).searchParams.get('redirect_to') ?? '')
  expect(destino.searchParams.get('proximo')).toBe('/nova-senha?proximo=%2Fperfil')

  await page.goto(link)
  await expect(page).toHaveURL('/nova-senha?proximo=%2Fperfil')

  const nova = 'senha-nova-igualmente-comprida'
  await page.getByLabel('Nova senha', { exact: true }).fill(nova)
  await page.getByLabel('Repita a nova senha').fill(nova)
  await page.getByRole('button', { name: 'Salvar senha' }).click()

  await expect(page).toHaveURL(/\/perfil$/)
})

/**
 * Um link de recuperação que não vale mais, aberto por quem ainda tem sessão, leva à página
 * inicial, e nunca ao quiz em branco (critério 15 da #64).
 *
 * O link vencido é um link de verdade, já usado: o GoTrue responde a ele como a um vencido,
 * e não há outro jeito de vencer um link dentro do teste sem esperar o `otp_expiry`. Usá-lo
 * uma vez é também o que deixa a sessão ativa.
 *
 * Compara só o caminho: o GoTrue devolve esse erro no fragmento (`#error=…`), que o servidor
 * nunca vê e o navegador carrega por todos os redirects até o destino final.
 */
test('link de recuperação vencido com sessão leva à página inicial', async ({ page, usuario }) => {
  const inicial = await contaComResultado(page, usuario)

  await page.goto('/recuperar-senha')
  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByRole('button', { name: 'Enviar link' }).click()
  await expect(page.getByRole('status')).toContainText('a caminho')

  const link = await linkDoEmail((await esperarMensagemPara(usuario.email)).ID)

  await page.goto(link)
  await expect(page).toHaveURL(/\/nova-senha$/)

  await page.goto(link)
  await expect(page).toHaveURL((url) => url.pathname === inicial)
  await expect(page.getByRole('heading', { level: 1, name: /^Olá/ })).toBeVisible()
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

  await page.getByRole('button', { name: 'Criar conta' }).click()

  // Dentro do `<form>`: o anunciador de rota do Next é um `<div role="alert">` vazio
  // que vive no documento inteiro, e sem escopo o `getByRole('alert')` acha os dois.
  await expect(page.locator('form').getByRole('alert')).toContainText(
    'Confira os campos destacados.',
  )
  await expect(page.getByText('Use pelo menos 2 caracteres.')).toBeVisible()
  await expect(page.getByText('E-mail inválido.')).toBeVisible()
  await expect(page.getByText('Use pelo menos 8 caracteres.')).toBeVisible()

  // Os valores voltam nos campos, inclusive a senha, que antes voltava em branco (estado 2 do
  // brief do cadastro). A senha não vem do servidor: a tela a guarda no envio.
  await expect(page.getByLabel('Nome')).toHaveValue('A')
  await expect(page.getByLabel('Senha', { exact: true })).toHaveValue('curta')
})

/** "Esqueci minha senha" leva o e-mail já digitado, e a recuperação abre com ele (brief W3-S03). */
test('esqueci minha senha leva o e-mail digitado', async ({ page }) => {
  const email = emailUnico('esqueci')

  await page.goto('/entrar?proximo=%2Fperfil')
  await page.getByLabel('E-mail').fill(email)
  await page.getByRole('link', { name: 'Esqueci minha senha' }).click()

  await expect(page).toHaveURL(
    `/recuperar-senha?proximo=%2Fperfil&email=${encodeURIComponent(email)}`,
  )
  await expect(page.getByLabel('E-mail')).toHaveValue(email)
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
