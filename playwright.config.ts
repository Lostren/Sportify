import { defineConfig, devices } from '@playwright/test'

const BASE_URL = 'http://127.0.0.1:3000'

/**
 * O host é `127.0.0.1`, nunca `localhost`. Os dois são a mesma máquina e hosts
 * diferentes para o navegador — cookie gravado num não é lido no outro —, e é
 * `127.0.0.1` que está no `site_url` e na allowlist do `config.toml`. Trocar aqui
 * faria o link de confirmação aterrissar fora da sessão.
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/apoio/setup-global.ts',

  // Um banco só, compartilhado. Paralelizar traria flake de ordem por um ganho de
  // segundos numa suíte deste tamanho.
  workers: 1,
  fullyParallel: false,

  // Um teste que só passa às vezes é pior que teste nenhum: no CI ele não tem
  // segunda chance, e um vermelho intermitente vira vermelho investigado.
  retries: 0,
  forbidOnly: !!process.env.CI,

  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },

  projects: [
    // A suíte funcional roda uma vez só, num viewport de desktop: o que ela mede —
    // Server Action, RLS, redirect — não muda com a largura da tela, e repeti-la em
    // duas larguras dobraria o tempo por nenhuma asserção nova.
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /a11y\.spec\.ts/ },

    // O que muda com a largura é a acessibilidade e o layout, e aí sim vale rodar
    // duas vezes. O celular vem primeiro porque é onde os problemas aparecem: 360 px
    // é a largura em que o texto quebra, o alvo de toque encolhe e a tabela vaza.
    {
      name: 'a11y-mobile',
      testMatch: /a11y\.spec\.ts/,
      use: { ...devices['Pixel 5'], viewport: { width: 360, height: 740 } },
    },
    {
      name: 'a11y-desktop',
      testMatch: /a11y\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    // Build de produção por padrão, não `next dev`: as 20 páginas de esporte só saem
    // como SSG no build, e o middleware roda diferente nos dois. Testar o que o
    // usuário recebe custa um build; `E2E_DEV=1` troca por `next dev` na iteração.
    command: process.env.E2E_DEV ? 'npm run dev' : 'npm run build && npm run start',
    url: BASE_URL,
    // Só em `E2E_DEV`, nunca por padrão. Reaproveitar o que estiver na porta 3000
    // parece economia e é a pior fonte de flake que existe aqui: um servidor órfão de
    // uma execução anterior serve um `.next` que o build seguinte já substituiu, e a
    // suíte reprova o produto por 500 que o produto não cometeu.
    reuseExistingServer: !!process.env.E2E_DEV,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
