import { test as base, type Page } from '@playwright/test'

import {
  apagarUsuario,
  criarUsuarioConfirmado,
  primeiraCidade,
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

/** Entra pela tela, não por token injetado: o objetivo é exercitar a Server Action. */
export async function entrar(page: Page, usuario: UsuarioDeTeste): Promise<void> {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await page.waitForURL('**/quiz')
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
