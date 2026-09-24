import type { Browser, Page } from '@playwright/test'

import { entrar, expect, test } from './apoio/fixtures'
import {
  apagarUsuario,
  criarUsuarioConfirmado,
  primeiraCidade,
  type UsuarioDeTeste,
} from './apoio/supabase'

/**
 * A comunidade (migrations 010 e 011).
 *
 * O que estes casos medem, e que nenhum teste de unidade alcança, é **a fronteira da
 * RLS chegando à tela**: quem não entrou no grupo vê a contagem e não vê nome nenhum,
 * e no instante em que entra passa a ver. Isso mora em três lugares ao mesmo tempo —
 * a view `group_stats`, a view `public_profiles` e a policy de `group_members` — e só
 * um teste que usa duas contas de verdade prova que os três concordam.
 */

const CIDADE = 'Vitória — ES'

/**
 * O `<form>` do grupo, achado pelo campo que só ele tem. `page.locator('form')` sozinho
 * dependeria de a tela ter um formulário só — e um teste que escolhe "o primeiro form"
 * passa a depender da ordem do layout.
 */
function formularioDoGrupo(page: Page) {
  return page.locator('form').filter({ has: page.getByLabel('Nome do grupo') })
}

/**
 * A segunda pessoa, num contexto de navegador próprio.
 *
 * Sair e entrar de novo na mesma aba seria mais curto e é corrida: o logout é uma
 * Server Action, e a navegação seguinte sai antes de o cookie morrer — a tela de entrar
 * enxerga sessão viva e devolve para `/quiz`. Dois contextos são também o que se quer
 * medir: duas pessoas ao mesmo tempo, cada uma com a sua RLS.
 */
async function comOutraPessoa(
  browser: Browser,
  nome: string,
  roteiro: (pagina: Page, pessoa: UsuarioDeTeste) => Promise<void>,
): Promise<void> {
  const cidade = await primeiraCidade()
  const pessoa = await criarUsuarioConfirmado(nome, cidade.id)
  const contexto = await browser.newContext()

  try {
    const pagina = await contexto.newPage()
    await entrar(pagina, pessoa)
    await roteiro(pagina, pessoa)
  } finally {
    await contexto.close()
    await apagarUsuario(pessoa.id)
  }
}

/** O caminho feliz inteiro, do formulário até a página do grupo. */
async function criarGrupo(
  page: import('@playwright/test').Page,
  nome: string,
  esporte = 'Corrida',
): Promise<string> {
  await page.goto('/comunidade/novo')

  await page.getByLabel('Nome do grupo').fill(nome)
  await page.getByLabel('Esporte').selectOption({ label: esporte })
  await page.getByLabel('Cidade').selectOption({ label: CIDADE })
  await page.getByRole('button', { name: 'Criar grupo' }).click()

  await page.waitForURL(/\/comunidade\/[0-9a-f-]{36}$/)
  return page.url()
}

test('criar um grupo faz de quem criou o admin, pelo trigger', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await criarGrupo(page, 'Corrida da orla, sábado 7h')

  await expect(page.getByRole('heading', { name: 'Corrida da orla, sábado 7h' })).toBeVisible()

  // O papel não vem de insert do cliente — a policy de `group_members` exige
  // `role = 'membro'` em tudo que vem de fora. Quem escreve 'admin' é o trigger
  // `groups_creator_admin`, e é isso que este selo prova.
  const membro = page.getByRole('listitem').filter({ hasText: usuario.nome })
  await expect(membro).toContainText('Admin')

  await expect(page.getByText('1 pessoa')).toBeVisible()
})

test('quem não é membro vê a contagem e não vê nome nenhum', async ({ page, usuario, browser }) => {
  await entrar(page, usuario)
  const url = await criarGrupo(page, 'Natação da manhã', 'Natação')

  await comOutraPessoa(browser, 'Bia Souza', async (dela) => {
    await dela.goto(url)

    // A view `group_stats` é `security_invoker = off` justamente para esta linha
    // existir antes de a pessoa entrar (data-model §5). O `·` ancora o cabeçalho: a
    // contagem aparece duas vezes na tela de quem está de fora, e é justamente essa
    // duplicata que prova a fronteira — o número no alto, o convite no lugar da lista.
    await expect(dela.getByText('· 1 pessoa')).toBeVisible()
    await expect(dela.getByRole('button', { name: 'Entrar no grupo' })).toBeVisible()

    // E a lista de nomes não: a policy de `group_members` é `is_member(group_id)`.
    await expect(dela.getByText('Entre para ver quem são.')).toBeVisible()
    await expect(dela.getByText(usuario.nome)).toHaveCount(0)

    // Entrar troca as duas coisas na mesma ação.
    await dela.getByRole('button', { name: 'Entrar no grupo' }).click()

    await expect(dela.getByText('· 2 pessoas')).toBeVisible()
    await expect(dela.getByRole('listitem').filter({ hasText: usuario.nome })).toBeVisible()
    await expect(dela.getByRole('button', { name: 'Sair do grupo' })).toBeVisible()

    // Sair devolve o estado anterior, e o nome some no mesmo instante: a visibilidade
    // não é um valor gravado, é `shares_group_with()` respondendo de novo.
    await dela.getByRole('button', { name: 'Sair do grupo' }).click()

    await expect(dela.getByText('· 1 pessoa')).toBeVisible()
    await expect(dela.getByText(usuario.nome)).toHaveCount(0)
  })
})

test('entrar duas vezes não duplica nem quebra', async ({ page, usuario, browser }) => {
  await entrar(page, usuario)
  const url = await criarGrupo(page, 'Vôlei de praia, domingo', 'Vôlei')

  await comOutraPessoa(browser, 'Caio Souza', async (dele) => {
    await dele.goto(url)
    await dele.getByRole('button', { name: 'Entrar no grupo' }).click()
    await expect(dele.getByText('· 2 pessoas')).toBeVisible()

    // O protótipo contornava a entrada duplicada com um `update({})` vazio, que
    // retornava sucesso sem afetar linha e inflava a contagem. Aqui a chave primária
    // composta recusa com 23505, e a action trata isso como "já está no grupo" — a
    // contagem não se move, e a tela não mostra erro.
    await dele.goto(url)
    await expect(dele.getByText('· 2 pessoas')).toBeVisible()
    await expect(dele.getByRole('button', { name: 'Sair do grupo' })).toBeVisible()

    // A prova do outro lado, e ela mora aqui dentro de propósito: o helper apaga a
    // conta ao sair, e `group_members.user_id` referencia `profiles` com
    // `on delete cascade` — depois do `finally` a pessoa já não está no grupo, e a
    // contagem volta a 1 por um motivo que não tem nada a ver com este teste.
    await page.goto(url)
    await expect(page.getByText('· 2 pessoas')).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(2)
  })
})

/**
 * O caso que encontrou um defeito de verdade.
 *
 * Num `<select>`, `defaultValue` vira `defaultSelected` na opção no momento da
 * montagem, e o reset de formulário do React 19 restaura **essa** marca — não o valor
 * do render novo. O sintoma era mudo: quem escolhia "Surf", errava outro campo e via o
 * esporte voltar sozinho para o valor inicial, sem aviso. Por isso os três `<select>`
 * da tela são controlados, e por isso este teste existe.
 */
test('erro de validação não apaga o que a pessoa escolheu', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/comunidade/novo')

  // Nome curto demais: o `check` do banco recusaria, mas quem recusa com mensagem
  // legível é o Zod da action.
  await page.getByLabel('Nome do grupo').fill('ab')
  await page.getByLabel('Esporte').selectOption({ label: 'Surf' })
  await page.getByLabel('Cidade').selectOption({ label: CIDADE })
  await page.getByLabel('Nível').selectOption({ label: 'Nível avançado' })

  // `noValidate` não existe na tela: o `minLength` do navegador barraria o envio antes
  // da action. Submeter pelo teclado no campo já preenchido não ajuda — o jeito de
  // exercitar o servidor é remover a validação nativa, que é enfeite, não a barreira.
  await formularioDoGrupo(page).evaluate((form: HTMLFormElement) => (form.noValidate = true))
  await page.getByRole('button', { name: 'Criar grupo' }).click()

  await expect(formularioDoGrupo(page).getByRole('alert')).toContainText('campos destacados')

  await expect(page.getByLabel('Nome do grupo')).toHaveValue('ab')
  await expect(page.getByLabel('Esporte')).toHaveValue('surf')
  await expect(page.getByLabel('Nível')).toHaveValue('avancado')
})

test('"Seus grupos" vem depois da lista do filtro, e o filtro é a URL', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  await criarGrupo(page, 'Ciclismo na Pedra da Cebola', 'Ciclismo')

  await page.goto('/comunidade')
  await expect(page.getByRole('heading', { level: 2, name: 'Seus grupos' })).toBeVisible()

  // A ordem é do design (W2-C01): "Grupos de <esporte>" primeiro, "Seus grupos" depois.
  const titulos = await page.getByRole('heading', { level: 2 }).allTextContents()
  expect(titulos).toContain('Grupos de todos os esportes')
  expect(titulos.indexOf('Grupos de todos os esportes')).toBeLessThan(
    titulos.indexOf('Seus grupos'),
  )

  // O grupo não aparece duas vezes: quem já está nele não precisa "descobri-lo".
  await expect(page.getByText('Ciclismo na Pedra da Cebola')).toHaveCount(1)

  // Filtro que o esquema não reconhece é ignorado, não é erro: a query string é
  // entrada de qualquer pessoa, e a resposta certa para `?nivel=xyz` é a lista.
  const resposta = await page.goto('/comunidade?esporte=surf&nivel=xyz-invalido')
  expect(resposta?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Grupos de Surf' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Esporte: Surf' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nível: nenhum selecionado' })).toBeVisible()
})

/**
 * O filtro do design: três pílulas numa barra de vidro, cada uma abrindo a própria lista,
 * e nenhum botão "Buscar" — escolher já aplica. O que se mede aqui é o teclado e o foco,
 * que é onde um listbox feito à mão costuma falhar.
 */
test('cada filtro abre a sua lista e aplica na hora, sem "Buscar"', async ({
  page,
  usuario,
  browser,
}) => {
  // O grupo é de outra pessoa: os da própria conta ficam em "Seus grupos", e não na lista
  // do filtro.
  await comOutraPessoa(browser, 'Bia Souza', async (dela) => {
    await criarGrupo(dela, 'Corrida do Parque Moscoso', 'Corrida')
  })

  await entrar(page, usuario)
  await page.goto('/comunidade')
  await expect(page.getByRole('button', { name: 'Buscar' })).toHaveCount(0)

  const esporte = page.getByRole('button', { name: 'Esporte: nenhum selecionado' })
  await esporte.click()

  const lista = page.getByRole('listbox', { name: 'Esporte' })
  await expect(lista).toBeVisible()
  await expect(lista.getByRole('option', { name: 'Todos', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  // Esc fecha e devolve o foco para a pílula que abriu.
  await page.keyboard.press('Escape')
  await expect(lista).toHaveCount(0)
  await expect(esporte).toBeFocused()

  // Pelo teclado, a lista abre com o foco na opção marcada.
  await page.keyboard.press('Enter')
  await expect(lista.getByRole('option', { name: 'Todos', exact: true })).toBeFocused()

  // Tocar fora também fecha: a camada transparente cobre a tela inteira.
  await page.mouse.click(8, 700)
  await expect(lista).toHaveCount(0)

  // Uma lista por vez: abrir a cidade não deixa a do esporte aberta.
  await page.getByRole('button', { name: 'Cidade: nenhum selecionado' }).click()
  await expect(page.getByRole('listbox', { name: 'Cidade' })).toBeVisible()
  await expect(page.getByRole('listbox')).toHaveCount(1)
  await page.keyboard.press('Escape')

  await esporte.click()
  await lista.getByRole('option', { name: 'Corrida', exact: true }).click()

  await expect(page).toHaveURL(/\/comunidade\?esporte=corrida$/)
  await expect(page.getByRole('heading', { name: 'Grupos de Corrida' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Corrida do Parque Moscoso' }).first()).toBeVisible()

  // Com valor, a pílula mostra só o valor; o nome acessível ainda diz qual filtro é.
  await expect(page.getByRole('button', { name: 'Esporte: Corrida' })).toBeVisible()

  // A mudança é anunciada numa região viva, para quem não vê a lista trocar.
  await expect(page.getByText(/^Mostrando grupos de Corrida\./)).toBeAttached()

  // O filtro é a URL: o voltar do navegador desfaz a escolha.
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Grupos de todos os esportes' })).toBeVisible()
})

/**
 * O vazio do esporte é convite, não beco (D14): criar o primeiro, já com o esporte
 * escolhido, ou ver os outros esportes. Skimboard porque nenhum outro caso da suíte cria
 * grupo dele, e o banco é recriado a cada execução (`setup-global.ts`).
 */
test('esporte sem grupo convida a criar o primeiro, já com o esporte escolhido', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)
  // Um grupo de outro esporte: sem nenhum grupo no banco, a tela seria o lançamento.
  await criarGrupo(page, 'Corrida da Curva da Jurema', 'Corrida')

  await page.goto('/comunidade?esporte=skimboard')

  await expect(
    page.getByRole('heading', { name: 'Nenhum grupo de Skimboard ainda.' }),
  ).toBeVisible()
  // Uma ação de criar só: o contornado some neste estado.
  await expect(page.getByRole('link', { name: 'Criar um grupo', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Ver grupos de outros esportes' })).toHaveAttribute(
    'href',
    '/comunidade',
  )

  await page.getByRole('link', { name: 'Criar o primeiro grupo de Skimboard' }).click()
  await expect(page).toHaveURL('/comunidade/novo?esporte=skimboard')
  await expect(page.getByLabel('Esporte')).toHaveValue('skimboard')
})

test('id que não é uuid vira 404, não erro do servidor', async ({ page, usuario }) => {
  await entrar(page, usuario)

  // Sem a guarda de uuid, o Postgres estoura com `invalid input syntax for type uuid`
  // e a rota responde 500 no lugar do 404.
  const resposta = await page.goto('/comunidade/quadribol')
  expect(resposta?.status()).toBe(404)
})

/**
 * O que a comunidade ganhou depois que a lista de nomes se mostrou insuficiente: dizer
 * quando o grupo treina e como falar com ele. Chat continua sendo v4, e por decisão —
 * o grupo informal da região já conversa no WhatsApp, e o produto ganha mais levando
 * até lá do que competindo com isso.
 */
test('o grupo diz quando treina, e a frase é legível', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/comunidade/novo')

  await page.getByLabel('Nome do grupo').fill('Corrida da orla')
  await page.getByLabel('Esporte').selectOption({ label: 'Corrida' })
  await page.getByLabel('Cidade').selectOption({ label: CIDADE })
  await page.getByRole('checkbox', { name: 'Ter' }).check()
  await page.getByRole('checkbox', { name: 'Qui' }).check()
  await page.getByLabel('Horário').fill('06:00')
  await page.getByLabel('Como é o treino').fill('5 km em ritmo leve, do quiosque 5.')
  await page.getByRole('button', { name: 'Criar grupo' }).click()

  await page.waitForURL(/\/comunidade\/[0-9a-f-]{36}$/)

  // Os dias saem no plural e a hora como se fala — "06:00" não é português.
  await expect(page.getByText('Terças e quintas, 6h')).toBeVisible()
  await expect(page.getByText('5 km em ritmo leve')).toBeVisible()

  // E o horário vai junto para a listagem, que é onde ele decide a escolha — lá, na linha
  // curta do card, com o ponto no lugar da vírgula.
  await page.goto('/comunidade')
  await expect(page.getByText('Terças e quintas · 6h')).toBeVisible()
})

/**
 * ⚠️ O site é público e o grupo é aberto: qualquer conta cria um grupo e vira admin
 * dele por trigger. URL livre no campo de contato seria um campo de phishing hospedado
 * por nós — daí a allowlist, na action e como `check` no banco.
 */
test('o link de contato só aceita os domínios da allowlist', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/comunidade/novo')

  await page.getByLabel('Nome do grupo').fill('Grupo com link hostil')
  await page.getByLabel('Esporte').selectOption({ label: 'Corrida' })
  await page.getByLabel('Cidade').selectOption({ label: CIDADE })
  await page.getByLabel('Link do grupo').fill('https://evil.example.com/pix')
  await formularioDoGrupo(page).evaluate((form: HTMLFormElement) => (form.noValidate = true))
  await page.getByRole('button', { name: 'Criar grupo' }).click()

  await expect(page.getByText('Use um link de convite do WhatsApp')).toBeVisible()
  await expect(page).toHaveURL(/\/comunidade\/novo/)

  // O do WhatsApp passa, e o link aparece para quem está no grupo.
  await page.getByLabel('Link do grupo').fill('https://chat.whatsapp.com/AbC123xyz')
  await page.getByRole('button', { name: 'Criar grupo' }).click()

  await page.waitForURL(/\/comunidade\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('link', { name: /Falar com o grupo/ })).toHaveAttribute(
    'href',
    'https://chat.whatsapp.com/AbC123xyz',
  )
})

test('o link do grupo não aparece para quem não entrou', async ({ page, usuario, browser }) => {
  await entrar(page, usuario)
  await page.goto('/comunidade/novo')

  await page.getByLabel('Nome do grupo').fill('Yoga na orla')
  await page.getByLabel('Esporte').selectOption({ label: 'Yoga' })
  await page.getByLabel('Cidade').selectOption({ label: CIDADE })
  await page.getByLabel('Link do grupo').fill('https://chat.whatsapp.com/SegredoDoGrupo')
  await page.getByRole('button', { name: 'Criar grupo' }).click()
  await page.waitForURL(/\/comunidade\/[0-9a-f-]{36}$/)
  const url = page.url()

  await comOutraPessoa(browser, 'Bia Souza', async (dela) => {
    await dela.goto(url)

    await expect(dela.getByRole('link', { name: /Falar com o grupo/ })).toHaveCount(0)
    await expect(dela.getByRole('button', { name: 'Entrar no grupo' })).toBeVisible()

    await dela.getByRole('button', { name: 'Entrar no grupo' }).click()
    await expect(dela.getByRole('link', { name: /Falar com o grupo/ })).toBeVisible()
  })
})

test('só admin edita, e o esporte não muda depois de criado', async ({
  page,
  usuario,
  browser,
}) => {
  await entrar(page, usuario)
  const url = await criarGrupo(page, 'Ciclismo na Terceira Ponte', 'Ciclismo')

  await page.getByRole('link', { name: 'Editar grupo' }).click()
  await expect(page).toHaveURL(/\/editar$/)

  // O esporte e a cidade não viajam no formulário de edição: mudá-los transformaria o
  // grupo em outro sem avisar quem já entrou.
  await expect(page.getByLabel('Esporte')).toHaveCount(0)
  await expect(page.getByLabel('Cidade')).toHaveCount(0)

  await page.getByLabel('Nome do grupo').fill('Ciclismo: volta na Terceira Ponte')
  await page.getByRole('checkbox', { name: 'Dom' }).check()
  await page.getByLabel('Horário').fill('07:30')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await page.waitForURL(/\/comunidade\/[0-9a-f-]{36}$/)
  await expect(
    page.getByRole('heading', { name: 'Ciclismo: volta na Terceira Ponte' }),
  ).toBeVisible()
  await expect(page.getByText('Domingos, 7h30')).toBeVisible()

  // Quem não é admin não vê o botão nem alcança a rota.
  await comOutraPessoa(browser, 'Caio Souza', async (dele) => {
    await dele.goto(url)
    await expect(dele.getByRole('link', { name: 'Editar grupo' })).toHaveCount(0)

    await dele.goto(`${url}/editar`)
    await expect(dele).toHaveURL(url)
  })
})

test('dia sem hora é recusado com a mensagem no campo certo', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/comunidade/novo')

  await page.getByLabel('Nome do grupo').fill('Grupo sem hora')
  await page.getByLabel('Esporte').selectOption({ label: 'Corrida' })
  await page.getByLabel('Cidade').selectOption({ label: CIDADE })
  await page.getByRole('checkbox', { name: 'Sáb' }).check()
  await page.getByRole('button', { name: 'Criar grupo' }).click()

  // Meio horário é pior que nenhum, porque parece informação. O banco tem a mesma regra
  // (`groups_encontro_completo`); aqui ela vira mensagem no campo que faltou.
  await expect(page.getByText('Diga a que horas vocês se encontram.')).toBeVisible()

  // E o dia marcado sobrevive ao erro — caixa de seleção tem o mesmo problema de reset
  // que o `<select>`, e é por isso que ela é controlada.
  await expect(page.getByRole('checkbox', { name: 'Sáb' })).toBeChecked()
})
