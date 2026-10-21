import { expect, test } from './apoio/fixtures'

/**
 * O vídeo de fundo da landing: toca sozinho e sem som, pode ser pausado (WCAG 2.2.2), e fica
 * na imagem parada para quem pediu menos movimento — sem nem baixar o vídeo.
 */

const video = (page: import('@playwright/test').Page) => page.locator('video')

test('o vídeo de fundo toca sozinho, sem som, e o botão pausa e retoma', async ({ page }) => {
  await page.goto('/')

  await expect(video(page)).toHaveAttribute('poster', '/landing/fundo-poster.jpg')
  await expect
    .poll(() => video(page).evaluate((v: HTMLVideoElement) => !v.paused && v.muted))
    .toBe(true)

  await page.getByRole('button', { name: 'Pausar o vídeo de fundo' }).click()
  await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)

  await page.getByRole('button', { name: 'Tocar o vídeo de fundo' }).click()
  await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
})

test('com "reduzir movimento", a landing fica na imagem parada e não baixa o vídeo', async ({
  page,
}) => {
  const pedidos: string[] = []
  page.on('request', (pedido) => {
    if (/\/landing\/fundo\.(webm|mp4)$/.test(pedido.url())) pedidos.push(pedido.url())
  })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Criar conta' })).toBeVisible()

  await expect(video(page)).toHaveAttribute('poster', '/landing/fundo-poster.jpg')
  await expect(video(page).locator('source')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /vídeo de fundo/ })).toHaveCount(0)
  expect(pedidos).toEqual([])
})

test('as telas de formulário não têm vídeo', async ({ page }) => {
  for (const rota of ['/entrar', '/cadastro']) {
    await page.goto(rota)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(video(page)).toHaveCount(0)
  }
})
