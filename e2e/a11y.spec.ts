import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { entrar, expect, responderOQuiz, test } from './apoio/fixtures'
import { ultimaSubmissaoId } from './apoio/supabase'

/**
 * Acessibilidade e responsivo, medidos.
 *
 * As telas foram escritas com foco visível, `<form>` nativo e semântica — mas isso é
 * intenção, não medida. Este arquivo é a medida: roda o axe-core contra o WCAG 2.1 A e
 * AA em cada tela, e o mesmo arquivo roda em dois viewports (360 px e desktop), porque
 * contraste e alvo de toque não mudam com a largura mas quebra de layout muda.
 *
 * O que o axe **não** cobre continua sendo trabalho de gente: ordem de foco que faz
 * sentido, texto alternativo que descreve a coisa certa, e se o anúncio do leitor de
 * tela é útil ou só correto. O que ele cobre é o que ninguém percebe olhando.
 */

/**
 * WCAG 2.1 A e AA, mais as regras de boa prática do próprio axe.
 *
 * `best-practice` entrou depois de uma sondagem: ela acusou exatamente um problema —
 * `/quiz` sem `h1` — e nenhum falso positivo. Uma regra que só encontra coisa de
 * verdade não é ruído, é rede. Se um dia passar a acusar o que não é problema, sai
 * daqui com a razão escrita, não em silêncio.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']

/**
 * O relatório cru do axe traz o DOM inteiro de cada nó, e um vermelho assim é ilegível.
 * Isto reduz cada violação a uma linha com a regra, quantos nós e o primeiro seletor —
 * o suficiente para achar, sem enterrar a saída.
 */
async function violacoes(page: Page): Promise<string[]> {
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze()

  return resultado.violations.map(
    (v) => `${v.id} (${v.nodes.length}×) — ${v.help} · ex.: ${v.nodes[0]?.target.join(' ')}`,
  )
}

/**
 * Rolagem horizontal é o sintoma de layout quebrado que mais escapa: no desktop nunca
 * aparece, e no celular vira a página inteira deslizando de lado.
 */
async function excessoHorizontal(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

async function conferir(page: Page, rota: string): Promise<void> {
  await page.goto(rota)
  // As telas que leem o banco mostram primeiro o esqueleto, marcado com `aria-busy`. O que se
  // mede é a tela pronta: o esqueleto é decorativo e não tem título.
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  expect(await violacoes(page), `violações de a11y em ${rota}`).toEqual([])
  expect(await excessoHorizontal(page), `rolagem horizontal em ${rota}`).toBeLessThanOrEqual(0)
}

for (const rota of [
  '/',
  '/entrar',
  '/cadastro',
  '/recuperar-senha',
  '/esportes',
  '/esportes?aberto=surf',
  '/dupla?t=volei-arena-saque-e-bloqueio',
  '/locais/musculacao?cep=29055-350',
]) {
  test(`${rota} passa no axe e não vaza na horizontal`, async ({ page }) => {
    await conferir(page, rota)
  })
}

test('as telas com sessão passam no axe', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await conferir(page, '/quiz')
  await conferir(page, '/resultados')

  await responderOQuiz(page)
  await conferir(page, '/resultado')
  await conferir(page, `/resultado/${await ultimaSubmissaoId(usuario)}?de=inicio`)
  await conferir(page, '/inicio')
  await conferir(page, '/resultados')
  await conferir(page, '/esportes')
  await conferir(page, '/perfil')
  await conferir(page, '/perfil/editar')
  await conferir(page, '/comunidade')
  await conferir(page, '/comunidade/novo')
})

/**
 * A página do grupo tem o que nenhuma outra tela com sessão tem: uma lista de pessoas
 * e dois botões que são `<form>` de uma linha. Vale conferir com um grupo de verdade —
 * a tela vazia esconde justamente a lista.
 */
test('a página de um grupo passa no axe', async ({ page, usuario }) => {
  await entrar(page, usuario)

  await page.goto('/comunidade/novo')
  await page.getByLabel('Nome do grupo').fill('Corrida da orla, sábado 7h')
  await page.getByLabel('Esporte').selectOption({ label: 'Corrida' })
  await page.getByLabel('Cidade').selectOption({ label: 'Vitória — ES' })
  await page.getByRole('checkbox', { name: 'Ter' }).check()
  await page.getByLabel('Horário').fill('06:00')
  await page.getByLabel('Como é o treino').fill('5 km em ritmo leve, do quiosque 5.')
  await page.getByLabel('Link do grupo').fill('https://chat.whatsapp.com/AbC123xyz')
  await page.getByRole('button', { name: 'Criar grupo' }).click()
  await page.waitForURL(/\/comunidade\/[0-9a-f-]{36}$/)

  await conferir(page, page.url())
  // A edição tem o campo de dias, que é um grupo de caixas com rótulo próprio — o
  // arranjo que o axe reprova quando o `role="group"` fica sem nome acessível.
  await conferir(page, `${page.url()}/editar`)
})

/**
 * O estado de erro é onde vive metade do trabalho de acessibilidade de um formulário —
 * `aria-invalid`, `aria-describedby` e o `role="alert"` que anuncia o que deu errado —
 * e é o estado que nenhuma varredura de página feliz visita.
 */
test('o formulário com erro passa no axe', async ({ page }) => {
  await page.goto('/entrar')

  await page.getByLabel('E-mail').fill('nao-existe@exemplo.test')
  await page.getByLabel('Senha', { exact: true }).fill('senha-errada-mas-comprida')
  await page.getByRole('button', { name: 'Entrar' }).click()

  // Preso ao `<form>`: o anunciador de rota do Next é um `<div role="alert">` vazio,
  // e `getByRole('alert')` sem escopo acha os dois e lê o errado.
  await expect(page.locator('form').getByRole('alert')).toContainText('incorretos')

  expect(await violacoes(page), 'violações de a11y no formulário com erro').toEqual([])
})

/**
 * O que o axe não alcança.
 *
 * Ele lê o DOM parado: encontra contraste, nome acessível e markup inválido, e não tem
 * como saber se a ordem do Tab faz sentido nem se o foco aparece na tela. Os dois são
 * promessa escrita do `rebuild-plan` §6 — e promessa não medida é intenção.
 */

type Foco = {
  tag: string
  id: string
  nome: string
  contorno: string
  sombra: string
  /** Se o elemento focado está dentro de um passo do quiz que a tela esconde. */
  escondido: boolean
}

async function focoAtual(page: Page): Promise<Foco | null> {
  return page.evaluate(() => {
    const alvo = document.activeElement
    if (!alvo || alvo === document.body) return null

    const estilo = getComputedStyle(alvo)

    return {
      tag: alvo.tagName.toLowerCase(),
      id: alvo.id,
      nome: (alvo.getAttribute('aria-label') ?? alvo.textContent ?? '').trim().slice(0, 40),
      contorno: estilo.outlineStyle,
      sombra: estilo.boxShadow,
      escondido: alvo.closest('[hidden]') !== null,
    }
  })
}

async function percorrerPorTab(page: Page, passos: number): Promise<Foco[]> {
  const visitados: Foco[] = []

  for (let i = 0; i < passos; i += 1) {
    await page.keyboard.press('Tab')
    const foco = await focoAtual(page)
    if (foco) visitados.push(foco)
  }

  return visitados
}

test('a entrada é operável por teclado, e o foco aparece', async ({ page }) => {
  await page.goto('/entrar')

  const visitados = await percorrerPorTab(page, 8)
  const ids = visitados.map((foco) => foco.id).filter(Boolean)

  expect(ids, 'os dois campos precisam estar na ordem do Tab').toEqual(
    expect.arrayContaining(['email', 'password']),
  )
  expect(ids.indexOf('email'), 'e-mail vem antes da senha').toBeLessThan(ids.indexOf('password'))

  // Foco que não se vê é foco que não existe: quem navega por teclado perde o lugar.
  for (const foco of visitados) {
    const visivel = foco.contorno !== 'none' || foco.sombra !== 'none'
    expect(visivel, `sem indicador de foco em <${foco.tag}> "${foco.nome}"`).toBe(true)
  }
})

/**
 * O quiz mostra uma pergunta por vez escondendo as outras com o atributo `hidden`. Se
 * ele saísse em favor de uma classe de CSS, a tela continuaria idêntica e o Tab passaria
 * a atravessar as nove perguntas invisíveis — regressão que só quem navega por teclado
 * sentiria, e que nenhuma captura de tela mostraria.
 *
 * A contagem de rádios **não** serve como medida: um grupo de rádio coloca um só botão
 * na ordem do Tab, e as setas é que andam dentro dele. Foi o que este teste afirmou
 * primeiro, e estava errado sobre o navegador, não sobre o app.
 */
test('o Tab não alcança as perguntas escondidas do quiz', async ({ page, usuario }) => {
  await entrar(page, usuario)
  await page.goto('/quiz')

  const escondidas = await page.locator('fieldset[data-passo][hidden]').count()
  expect(escondidas, 'a tela precisa ter perguntas escondidas para o teste dizer algo').toBe(9)

  const visitados = await percorrerPorTab(page, 14)

  const vazando = visitados.filter((foco) => foco.escondido)
  expect(vazando, 'nada dentro de um passo escondido pode receber foco').toEqual([])

  // E o caminho feliz continua alcançável: sem isto, uma tela que não focasse nada
  // passaria neste teste por não ter o que vazar.
  expect(
    visitados.some((foco) => foco.tag === 'input'),
    'a pergunta visível precisa ser alcançável pelo teclado',
  ).toBe(true)
})
