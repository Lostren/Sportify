import { test as base, type Page } from '@playwright/test'

import {
  apagarUsuario,
  criarUsuarioConfirmado,
  primeiraCidade,
  ultimaSubmissaoId,
  type UsuarioDeTeste,
} from './supabase'

type Fixtures = {
  /** Uma conta confirmada, própria deste teste, apagada no fim. */
  usuario: UsuarioDeTeste
}

export const test = base.extend<Fixtures>({
  // O segundo parâmetro se chama `use` na documentação do Playwright. Aqui ele é
  // `usar` de propósito: `use` é um hook do React 19, e a regra `rules-of-hooks` não
  // tem como saber que esta função não é componente — ela falharia o lint por um
  // nome, não por um problema.
  usuario: async ({}, usar) => {
    const cidade = await primeiraCidade()
    const usuario = await criarUsuarioConfirmado('Ana Souza', cidade.id)

    await usar(usuario)

    // Apagar a conta leva junto perfil e histórico, por cascade. É o mesmo caminho
    // que o §4 do status.md verificou à mão.
    await apagarUsuario(usuario.id)
  },
})

export { expect } from '@playwright/test'

/**
 * Entra pela tela, não por token injetado: o objetivo é exercitar a Server Action.
 *
 * Espera só sair de `/entrar`, e não chegar a um destino certo: o destino é a página
 * inicial, que depende de a conta ter resultado. Os testes que medem o destino o conferem
 * eles mesmos, em `rotas.spec.ts`.
 */
export async function entrar(page: Page, usuario: UsuarioDeTeste): Promise<void> {
  await page.goto('/entrar')
  await preencherEntrada(page, usuario)
  await page.waitForURL((url) => url.pathname !== '/entrar')
}

/** Preenche e envia a tela de entrar em que a página já está, sem esperar o destino. */
export async function preencherEntrada(page: Page, usuario: UsuarioDeTeste): Promise<void> {
  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

/**
 * Deixa a conta com um resultado gravado, e a página sem sessão. Devolve o permalink do
 * resultado, que é a página inicial dessa conta.
 *
 * Tira a sessão apagando os cookies, e não pelo botão "Sair": o que se quer é o estado de
 * quem chega sem sessão, e o logout por POST ainda estaria em voo na navegação seguinte.
 */
export async function contaComResultado(page: Page, usuario: UsuarioDeTeste): Promise<string> {
  await entrar(page, usuario)
  await responderOQuiz(page)
  const id = await ultimaSubmissaoId(usuario)
  await page.context().clearCookies()
  return `/resultado/${id}`
}

/**
 * Responde as dez perguntas pela interface.
 *
 * `escolha` é a posição da opção em cada pergunta. O que se testa aqui é a ligação
 * entre tela, Server Action e banco — que o resultado seja *este* esporte e não outro
 * é assunto dos 59.049 casos de `match.test.ts`, que rodam em milissegundos.
 */
export async function responderOQuiz(page: Page, escolha = 0): Promise<void> {
  await page.goto('/quiz')

  const total = await page.locator('fieldset[data-passo]').count()

  for (let passo = 0; passo < total; passo += 1) {
    const atual = page.locator('fieldset[data-passo]:not([hidden])')
    const opcoes = atual.getByRole('radio')
    const quantas = await opcoes.count()

    await opcoes.nth(Math.min(escolha, quantas - 1)).check()

    if (passo < total - 1) {
      await page.getByRole('button', { name: 'Avançar' }).click()
    }
  }

  await page.getByRole('button', { name: 'Ver meu resultado' }).click()
  await page.waitForURL('**/resultado')
}
