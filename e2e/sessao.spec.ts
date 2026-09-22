import type { Cookie, Page } from '@playwright/test'

import { entrar, expect, test } from './apoio/fixtures'

/**
 * A renovação do token no middleware.
 *
 * Era a pendência mais antiga do projeto, e sobreviveu porque a receita óbvia é
 * impossível: esperar `jwt_expiry = 3600` passar dentro de um teste. Baixar o
 * `jwt_expiry` do `config.toml` também não serve — mudaria o ambiente da suíte inteira
 * para exercitar um caminho só, e um valor curto demais transformaria toda navegação
 * lenta em renovação, escondendo justamente o que se quer ver.
 *
 * O caminho usado aqui é outro: o `@supabase/ssr` decide se a sessão venceu pelo campo
 * `expires_at` **do cookie**, não relendo o JWT. Reescrever esse campo para o passado
 * produz exatamente o estado que uma hora de espera produziria, sem forjar token nenhum
 * — o `access_token` continua o mesmo, assinado e íntegro, e o `refresh_token` continua
 * válido. O que se mede é a decisão do nosso middleware, não a aritmética do GoTrue.
 */

const NOME_DO_COOKIE = /^sb-.*-auth-token$/

type Sessao = { access_token: string; expires_at: number; expires_in: number }

async function cookieDaSessao(page: Page): Promise<{ cookie: Cookie; sessao: Sessao }> {
  const cookie = (await page.context().cookies()).find((c) => NOME_DO_COOKIE.test(c.name))

  if (!cookie) throw new Error('[e2e] não achei o cookie de sessão — a entrada falhou?')

  const bruto = cookie.value.startsWith('base64-')
    ? Buffer.from(cookie.value.slice('base64-'.length), 'base64url').toString('utf8')
    : decodeURIComponent(cookie.value)

  return { cookie, sessao: JSON.parse(bruto) as Sessao }
}

async function tokenAtual(page: Page): Promise<string> {
  return (await cookieDaSessao(page)).sessao.access_token
}

/**
 * Marca a sessão como vencida sem tocar no token.
 *
 * Um minuto no passado, e não um segundo: o cliente usa uma margem de segurança antes
 * do vencimento, e um valor colado no presente deixaria o teste dependendo de qual lado
 * da margem o relógio caiu.
 */
async function vencerOToken(page: Page): Promise<void> {
  const { cookie, sessao } = await cookieDaSessao(page)

  const vencida: Sessao = {
    ...sessao,
    expires_at: Math.floor(Date.now() / 1000) - 60,
    expires_in: 0,
  }

  const valor = `base64-${Buffer.from(JSON.stringify(vencida), 'utf8').toString('base64url')}`

  await page.context().addCookies([{ ...cookie, value: valor }])
}

test('o token vencido é renovado na navegação, sem derrubar a sessão', async ({
  page,
  usuario,
}) => {
  await entrar(page, usuario)

  const antes = await tokenAtual(page)
  await vencerOToken(page)

  await page.goto('/perfil')

  // Não foi barrado: o middleware renovou antes de decidir.
  await expect(page).toHaveURL(/\/perfil$/)
  await expect(page.getByRole('heading', { name: usuario.nome, level: 1 })).toBeVisible()

  // E renovou de verdade. Sem esta linha o teste passaria com um token ainda válido,
  // provando só que a página abre.
  expect(await tokenAtual(page), 'o access_token precisa ter rotacionado').not.toBe(antes)
})

/**
 * O caso que `redirecionarPreservandoCookies` existe para cobrir, e que era invisível.
 *
 * Um `NextResponse.redirect` novo nasce sem os cookies que o `setAll` acabou de gravar.
 * Se a renovação cair justamente na request que redireciona, devolver o redirect puro
 * descarta o token novo — e a pessoa é deslogada por ter navegado na hora errada. O
 * sintoma seria logout aleatório, do tipo que ninguém reproduz.
 *
 * `/entrar` com sessão é a maneira mais direta de forçar as duas coisas na mesma
 * request: o middleware renova o token e redireciona para a página inicial, que para esta
 * conta, sem resultado, é o quiz.
 */
test('a renovação sobrevive à request que redireciona', async ({ page, usuario }) => {
  await entrar(page, usuario)

  const antes = await tokenAtual(page)
  await vencerOToken(page)

  await page.goto('/entrar')
  await expect(page).toHaveURL(/\/quiz$/)

  const depois = await tokenAtual(page)
  expect(depois, 'o token novo precisa ter sobrevivido ao redirect').not.toBe(antes)

  // A prova final é a navegação seguinte: se o cookie tivesse sido descartado, o
  // token velho voltaria e esta rota cairia no login.
  await page.goto('/perfil')
  await expect(page).toHaveURL(/\/perfil$/)
  expect(await tokenAtual(page)).toBe(depois)
})

/**
 * O outro lado: sessão que venceu de verdade, sem refresh token que a salve, não pode
 * abrir rota privada. Sem este teste, os dois acima passariam mesmo que o middleware
 * tivesse parado de checar qualquer coisa.
 */
test('sessão irrecuperável cai no login, e não abre a rota privada', async ({ page, usuario }) => {
  await entrar(page, usuario)

  const { cookie, sessao } = await cookieDaSessao(page)

  const quebrada = {
    ...sessao,
    expires_at: Math.floor(Date.now() / 1000) - 60,
    expires_in: 0,
    refresh_token: 'refresh-token-que-nao-existe',
  }

  await page.context().addCookies([
    {
      ...cookie,
      value: `base64-${Buffer.from(JSON.stringify(quebrada), 'utf8').toString('base64url')}`,
    },
  ])

  await page.goto('/perfil')

  await expect(page).toHaveURL('/cadastro?proximo=%2Fperfil')
})
